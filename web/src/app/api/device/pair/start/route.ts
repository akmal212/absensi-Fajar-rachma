import { z } from "zod";
import { ipDari, lewatBatas } from "@/lib/batas";
import { db } from "@/lib/db";
import { pairCode } from "@/lib/repo/perangkat";
import { handle, HttpError } from "@/lib/session";
import { nowParts } from "@/lib/time";

const Body = z.object({ serial: z.string().trim().min(4).max(40).regex(/^[\w:.-]+$/) });
const TTL_MS = 10 * 60_000;

/**
 * ESP32 yang belum terhubung memanggil ini (tombol pairing di keypad).
 * Respons: kode 6 digit yang ditampilkan di LCD dan dimasukkan admin di web.
 */
export const POST = handle(async (req: Request) => {
  if (lewatBatas(`pairing:${ipDari(req)}`, 10, 10 * 60_000)) throw new HttpError(429, "Terlalu sering. Coba lagi beberapa saat lagi.");
  const { serial } = Body.parse(await req.json().catch(() => ({})));
  const rows = await db.all("Pairing", { fresh: true });
  const now = Date.now();

  // Kode aktif untuk serial yang sama dipakai ulang (hindari spam baris).
  const live = rows.find((r) => r.serial === serial && r.status === "Menunggu" && Date.parse(r.kadaluarsa) > now);
  if (live) return Response.json({ code: live.kode, expires_in: Math.round((Date.parse(live.kadaluarsa) - now) / 1000) });

  // Batasi: maksimal 6 permintaan per serial per 10 menit.
  if (rows.filter((r) => r.serial === serial && now - Date.parse(r.dibuat) < TTL_MS).length >= 6) throw new HttpError(429, "Terlalu sering. Coba lagi beberapa menit lagi.");

  const used = new Set(rows.filter((r) => r.status === "Menunggu" && Date.parse(r.kadaluarsa) > now).map((r) => r.kode));
  let code = pairCode();
  for (let i = 0; i < 20 && used.has(code); i++) code = pairCode();

  await db.append("Pairing", {
    kode: code,
    serial,
    dibuat: new Date(now).toISOString(),
    kadaluarsa: new Date(now + TTL_MS).toISOString(),
    status: "Menunggu",
  });
  void nowParts;
  return Response.json({ code, expires_in: TTL_MS / 1000 });
});
