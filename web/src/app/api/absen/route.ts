import { z } from "zod";
import { punch } from "@/lib/attendance";
import { lewatBatas } from "@/lib/batas";
import { driveLink, fileFromForm, saveFile } from "@/lib/files";
import { checkGeofence } from "@/lib/geo";
import { getAbsensiHari } from "@/lib/repo/absensi";
import { getSettings, listUnit, settingsFor } from "@/lib/repo/settings";
import { apiUser, handle, HttpError } from "@/lib/session";
import { nowParts } from "@/lib/time";

const Body = z.object({
  mode: z.enum(["masuk", "pulang"]),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  accuracy: z.coerce.number().min(0).max(100000),
  // Opsional, supaya HP yang masih memuat halaman versi lama tetap bisa absen.
  keterangan: z.string().max(500).default("").transform((s) => s.replace(/\s+/g, " ").trim().slice(0, 150)),
});

/** Absen hari ini milik yang login; dipakai HP untuk memastikan kiriman yang balasannya hilang. */
export const GET = handle(async () => {
  const me = await apiUser();
  if (lewatBatas(`cek-absen:${me.id}`, 30, 60_000)) throw new HttpError(429, "Terlalu sering. Tunggu sebentar.");
  const sg = await getSettings();
  const n = nowParts(new Date(), settingsFor(sg, await listUnit(sg), me.unit).zona_waktu);
  const a = await getAbsensiHari(me.id, n.date, { fresh: true });
  return Response.json(
    {
      masuk: a?.jam_masuk ? { time: a.jam_masuk, status: a.status_masuk } : null,
      pulang: a?.jam_pulang ? { time: a.jam_pulang, status: a.status_pulang } : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});

export const POST = handle(async (req: Request) => {
  // Waktu absen = saat request DITERIMA, sebelum ada panggilan Sheets/Drive. Retry atau antrean tidak boleh membuat orang tercatat telat.
  const t0 = new Date();
  const me = await apiUser();
  if (lewatBatas(`absen:${me.id}`, 10, 60_000)) throw new HttpError(429, "Terlalu sering mengirim. Tunggu 1 menit lalu coba lagi.");
  const form = await req.formData();
  const b = Body.parse(Object.fromEntries(form));
  const sg = await getSettings();
  const s = settingsFor(sg, await listUnit(sg), me.unit);
  const n = nowParts(t0, s.zona_waktu);

  const today = await getAbsensiHari(me.id, n.date, { fresh: true });
  const expected = !today ? "masuk" : !today.jam_pulang ? "pulang" : null;
  if (!expected) throw new HttpError(409, "Kamu sudah absen masuk dan pulang hari ini.");
  if (expected !== b.mode) throw new HttpError(409, "Status absen berubah, muat ulang halaman.");

  // Validasi ulang lokasi di server (jangan percaya hasil di HP).
  const g = checkGeofence(b, { lat: s.lat, lng: s.lng, radius: s.radius_meter, maxAccuracy: s.batas_akurasi_gps });
  if (!g.accuracyOk) throw new HttpError(422, `Akurasi GPS terlalu rendah (±${Math.round(b.accuracy)} m).`);
  if (!g.inside && s.di_luar_radius === "tolak") throw new HttpError(422, `Kamu di luar area sekolah (${g.distance} m).`);

  // Browser mengompres ke <= 25 KB. Batas server lebih longgar supaya HP yang masih memuat versi lama tetap bisa absen.
  const foto = await fileFromForm(form, "foto", 150);
  if (!foto || !foto.mime.startsWith("image/")) throw new HttpError(400, "Foto wajib diisi.");
  const fileId = await saveFile({
    ...foto,
    name: `${n.date}_${me.id_login}_${b.mode}.${foto.mime === "image/webp" ? "webp" : foto.mime === "image/png" ? "png" : "jpg"}`,
    folder: ["Foto Absensi", n.period],
  });

  const r = await punch({
    pegawai: me,
    settings: s,
    date: n.date,
    time: n.time,
    method: "Web",
    mode: "web",
    intent: b.mode,
    geo: { lat: +b.lat.toFixed(6), lng: +b.lng.toFixed(6), distance: g.distance },
    photo: driveLink(fileId),
    review: !g.inside,
    note:
      [!g.inside && `Di luar radius ${g.distance} m`, b.keterangan && `${b.mode === "masuk" ? "Masuk" : "Pulang"}: ${b.keterangan}`].filter(Boolean).join("; ") || undefined,
  });
  if (!("status" in r)) throw new HttpError(409, r.message);

  const message =
    r.action === "masuk"
      ? r.status === "Telat"
        ? "Tercatat terlambat. Tetap semangat!"
        : r.status === "Perlu Review"
          ? "Tercatat, menunggu review admin."
          : "Tepat waktu. Selamat bekerja!"
      : r.status === "Pulang Cepat"
        ? "Tercatat pulang lebih awal."
        : "Terima kasih, hati-hati di jalan!";
  return Response.json({ action: r.action, status: r.status, time: n.time, message });
});
