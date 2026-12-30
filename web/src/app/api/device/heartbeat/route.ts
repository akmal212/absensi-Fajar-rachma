import { z } from "zod";
import { ipDari, lewatBatas } from "@/lib/batas";
import { db } from "@/lib/db";
import { updatePegawai } from "@/lib/repo/pegawai";
import { commands, deviceFromRequest } from "@/lib/repo/perangkat";
import { getSettings } from "@/lib/repo/settings";
import { handle, HttpError } from "@/lib/session";
import { nowParts } from "@/lib/time";

const Body = z.object({ firmware: z.string().max(30).optional(), done: z.array(z.object({ id: z.string(), ok: z.boolean().default(true), finger_id: z.number().int().optional() })).optional() });

/**
 * Dipanggil berkala oleh ESP32 (mis. tiap 60 dtk). Mengembalikan waktu server (WIB)
 * untuk sinkron RTC, dan antrean perintah (mis. enroll sidik jari).
 */
export const POST = handle(async (req: Request) => {
  if (lewatBatas(`alat:${ipDari(req)}`, 120, 60_000)) throw new HttpError(429, "Terlalu sering. Coba lagi beberapa saat lagi.");
  const d = await deviceFromRequest(req);
  if (!d) throw new HttpError(401, "Perangkat tidak dikenal / dinonaktifkan");
  const body = Body.parse(await req.json().catch(() => ({})));
  const s = await getSettings();
  const n = nowParts(new Date(), s.zona_waktu);

  let queue = commands(d);
  // Perangkat melaporkan perintah selesai → hapus dari antrean.
  for (const x of body.done ?? []) {
    const c = queue.find((q) => q.id === x.id);
    // Enroll sukses → simpan finger_id ke data pegawai.
    if (c?.cmd === "enroll" && x.ok && c.pegawai_id && x.finger_id !== undefined)
      await updatePegawai(c.pegawai_id, { finger_id: String(x.finger_id), device_id: d.device_id });
  }
  if (body.done?.length) queue = queue.filter((c) => !body.done!.some((x) => x.id === c.id));

  // Hemat kuota Sheets: tulis hanya bila ada perubahan (perintah, firmware, laporan selesai) atau sudah >4 menit sejak tulis terakhir.
  const perintahBaru = queue.length ? JSON.stringify(queue) : "";
  const lama = Date.now() - Date.parse(d.terakhir_online || "");
  const berubah = (body.done?.length ?? 0) > 0 || perintahBaru !== (d.perintah || "") || (!!body.firmware && body.firmware !== d.firmware);
  if (berubah || !(lama < 4 * 60_000)) {
    await db.update("Perangkat", d._row, {
      terakhir_online: new Date().toISOString(),
      ...(body.firmware ? { firmware: body.firmware } : {}),
      perintah: perintahBaru,
    });
  }
  return Response.json({ server_time: `${n.date} ${n.time}`, epoch: Math.floor(Date.now() / 1000), tz: "WIB", commands: queue });
});
