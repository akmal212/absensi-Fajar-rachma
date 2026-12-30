import { z } from "zod";
import { ipDari, lewatBatas } from "@/lib/batas";
import { punch } from "@/lib/attendance";
import { db } from "@/lib/db";
import { listPegawai } from "@/lib/repo/pegawai";
import { deviceFromRequest } from "@/lib/repo/perangkat";
import { getSettings, listUnit, settingsFor } from "@/lib/repo/settings";
import { handle, HttpError } from "@/lib/session";
import { nowParts } from "@/lib/time";

/** ts: "YYYY-MM-DD HH:mm:ss" (WIB, dari RTC) atau epoch detik. */
const Ev = z.object({ finger_id: z.coerce.number().int().min(0).max(1000), ts: z.union([z.string(), z.number()]) });
const Body = z.object({ events: z.array(Ev).min(1).max(200) });

function parseTs(ts: string | number, tz: string) {
  if (typeof ts === "number" || /^\d{9,11}$/.test(String(ts))) {
    const n = nowParts(new Date(Number(ts) * 1000), tz);
    return { date: n.date, time: n.time, ms: Number(ts) * 1000 };
  }
  const m = String(ts).match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/);
  if (!m) return null;
  return { date: m[1], time: m[2], ms: Date.parse(`${m[1]}T${m[2]}+07:00`) };
}

/**
 * Batch scan sidik jari dari ESP32 (termasuk log offline LittleFS).
 * Idempoten: event yang sama (device+finger+waktu) tidak diproses dua kali,
 * sehingga aman dikirim ulang jika respons sebelumnya terputus.
 */
export const POST = handle(async (req: Request) => {
  if (lewatBatas(`alat:${ipDari(req)}`, 120, 60_000)) throw new HttpError(429, "Terlalu sering. Coba lagi beberapa saat lagi.");
  const d = await deviceFromRequest(req);
  if (!d) throw new HttpError(401, "Perangkat tidak dikenal / dinonaktifkan");
  const { events } = Body.parse(await req.json().catch(() => ({})));
  const s = await getSettings();
  const units = await listUnit(s);
  const [pegawai, logs] = await Promise.all([listPegawai(), db.all("LogDevice", { fresh: true })]);
  const seen = new Set(logs.filter((l) => l.device_id === d.device_id && l.hasil === "diterapkan").map((l) => `${l.finger_id}|${l.waktu_scan}`));
  const now = Date.now();
  const recv = nowParts(new Date(), s.zona_waktu);

  const parsed = events
    .map((e) => ({ e, t: parseTs(e.ts, s.zona_waktu) }))
    .sort((a, b) => (a.t?.ms ?? 0) - (b.t?.ms ?? 0));

  const results: { finger_id: number; ts: string | number; hasil: string; nama?: string; aksi?: string; status?: string }[] = [];
  const logRows: Record<string, string | number>[] = [];

  for (const { e, t } of parsed) {
    const base = { finger_id: e.finger_id, ts: e.ts };
    const log = (hasil: string, pegawai_id = "") =>
      logRows.push({ waktu_terima: `${recv.date} ${recv.time}`, device_id: d.device_id, finger_id: e.finger_id, waktu_scan: t ? `${t.date} ${t.time}` : String(e.ts), pegawai_id, hasil });

    if (!t || t.ms > now + 5 * 60_000 || t.ms < now - 60 * 86_400_000) {
      log("waktu tidak valid");
      results.push({ ...base, hasil: "waktu_tidak_valid" });
      continue;
    }
    const key = `${e.finger_id}|${t.date} ${t.time}`;
    if (seen.has(key)) {
      results.push({ ...base, hasil: "duplikat" });
      continue;
    }
    const p = pegawai.find((x) => x.aktif && x.finger_id !== "" && Number(x.finger_id) === e.finger_id && (!x.device_id || x.device_id === d.device_id));
    if (!p) {
      log("tidak dikenal");
      results.push({ ...base, hasil: "tidak_dikenal" });
      continue;
    }
    const r = await punch({ pegawai: p, settings: settingsFor(s, units, p.unit), date: t.date, time: t.time, method: "Fingerprint", mode: "device" });
    seen.add(key);
    if ("status" in r) {
      log("diterapkan", p.id);
      results.push({ ...base, hasil: "diterapkan", nama: p.nama, aksi: r.action, status: r.status });
    } else {
      log("duplikat", p.id);
      results.push({ ...base, hasil: "duplikat", nama: p.nama });
    }
  }
  if (logRows.length) await db.append("LogDevice", ...logRows);
  await db.update("Perangkat", d._row, { terakhir_online: new Date().toISOString() });
  return Response.json({ results });
});
