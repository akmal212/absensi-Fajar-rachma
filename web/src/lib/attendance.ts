import "server-only";
import { db, newId } from "./db";
import { getAbsensiHari, toAbsensi, type Absensi } from "./repo/absensi";
import type { Pegawai } from "./repo/pegawai";
import type { Settings } from "./repo/settings";
import { toMinutes } from "./time";

export type PunchInput = {
  pegawai: Pegawai;
  settings: Settings;
  date: string; // YYYY-MM-DD (WIB)
  time: string; // HH:mm:ss (WIB)
  method: "Web" | "Fingerprint" | "Manual";
  /** web: tombol eksplisit; device: otomatis */
  mode: "web" | "device";
  /** web: tombol yang ditekan. "masuk" tidak boleh berubah jadi pulang (mis. terkirim dari 2 HP). */
  intent?: "masuk" | "pulang";
  geo?: { lat: number; lng: number; distance: number };
  photo?: string;
  review?: boolean;
  note?: string;
};

export type PunchResult =
  | { action: "masuk" | "pulang"; status: string; record: Absensi }
  | { action: "duplikat" | "sudah"; record: Absensi | null; message: string };

const DEDUPE_MIN = 5;
const diffMin = (a: string, b: string) => Math.abs(toMinutes(a) - toMinutes(b));

export function statusMasuk(time: string, s: Settings) {
  return toMinutes(time) > toMinutes(s.jam_masuk) + s.toleransi_telat_menit ? "Telat" : "Tepat";
}
export function statusPulang(time: string, s: Settings) {
  return toMinutes(time) < toMinutes(s.jam_pulang) ? "Pulang Cepat" : "Normal";
}
/** Menit keterlambatan (0 jika tepat). */
export function menitTelat(jamMasuk: string, s: Settings) {
  if (!jamMasuk) return 0;
  return Math.max(0, toMinutes(jamMasuk) - toMinutes(s.jam_masuk));
}

/** Aturan check-in/check-out yang sama untuk web dan perangkat fingerprint. */
export async function punch(i: PunchInput): Promise<PunchResult> {
  const { pegawai: p, settings: s } = i;
  // Jalur tulis selalu membaca data terbaru (cache bisa basi dan nomor baris bisa bergeser).
  const today = await getAbsensiHari(p.id, i.date, { fresh: true });

  if (i.intent === "masuk" && today) return { action: "sudah", record: today, message: "Check in hari ini sudah tercatat." };
  if (i.intent === "pulang" && !today) return { action: "sudah", record: null, message: "Belum ada check in hari ini. Muat ulang halaman." };

  if (!today) {
    const status = i.review ? "Perlu Review" : statusMasuk(i.time, s);
    const rec = {
      id: newId("A"),
      tanggal: i.date,
      pegawai_id: p.id,
      nama: p.nama,
      jam_masuk: i.time,
      status_masuk: status,
      metode_masuk: i.method,
      lat_masuk: i.geo?.lat ?? "",
      lng_masuk: i.geo?.lng ?? "",
      jarak_masuk_m: i.geo?.distance ?? "",
      foto_masuk: i.photo ?? "",
      keterangan: i.note ?? "",
    };
    await db.append("Absensi", rec);
    // Tahan duplikat (dobel ketuk / dua instance): hanya baris paling atas yang berlaku.
    // Baris kelebihan TIDAK dihapus (menghapus menggeser nomor baris dan bisa mengenai baris lain saat serempak),
    // melainkan dikosongkan id-nya dan diberi catatan, sama seperti "Hapus" oleh admin. Tiap permintaan hanya membatalkan barisnya sendiri.
    const sehari = (await db.all("Absensi", { fresh: true }))
      .filter((r) => r.id && r.pegawai_id === p.id && r.tanggal === i.date)
      .sort((a, b) => a._row - b._row);
    const pertama = sehari[0];
    if (pertama && pertama.id !== rec.id) {
      await db.updateWhere("Absensi", (r) => r.id === rec.id, { id: "", keterangan: `DUPLIKAT dibatalkan otomatis (${rec.id})` });
      return { action: "masuk", status: pertama.status_masuk || status, record: toAbsensi(pertama) };
    }
    return { action: "masuk", status, record: toAbsensi(pertama ?? ({ ...rec, _row: 0 } as never)) };
  }

  if (i.mode === "device") {
    // Scan berulang dalam beberapa menit / event offline lama diabaikan.
    if (diffMin(i.time, today.jam_masuk) < DEDUPE_MIN || toMinutes(i.time) < toMinutes(today.jam_masuk))
      return { action: "duplikat", record: today, message: "Sudah absen masuk" };
    if (today.jam_pulang && toMinutes(i.time) <= toMinutes(today.jam_pulang) + DEDUPE_MIN)
      return { action: "duplikat", record: today, message: "Sudah absen pulang" };
  } else if (today.jam_pulang) {
    return { action: "sudah", record: today, message: "Kamu sudah absen pulang hari ini" };
  }

  const status = i.review ? "Perlu Review" : statusPulang(i.time, s);
  const patch = {
    jam_pulang: i.time,
    status_pulang: status,
    metode_pulang: i.method,
    lat_pulang: i.geo?.lat ?? "",
    lng_pulang: i.geo?.lng ?? "",
    jarak_pulang_m: i.geo?.distance ?? "",
    foto_pulang: i.photo ?? "",
    ...(i.note ? { keterangan: [today.keterangan, i.note].filter(Boolean).join("; ") } : {}),
  };
  const ok = await db.updateWhere("Absensi", (r) => r.id === today.id, patch);
  if (!ok) return { action: "sudah", record: today, message: "Data absensi berubah, muat ulang halaman." };
  return { action: "pulang", status, record: { ...today, ...(patch as Partial<Absensi>) } };
}
