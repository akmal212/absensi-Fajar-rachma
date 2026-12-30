import { z } from "zod";
import { ipDari, lewatBatas } from "@/lib/batas";
import { db } from "@/lib/db";
import { handle, HttpError } from "@/lib/session";

const Body = z.object({ serial: z.string().trim().min(4).max(40), code: z.string().regex(/^\d{6}$/) });

/**
 * ESP32 polling (tiap ±3 detik). Setelah admin mengklaim kode, respons berisi
 * device_id + token SEKALI SAJA; setelah dibaca, token dihapus dari sheet.
 */
export const POST = handle(async (req: Request) => {
  if (lewatBatas(`alat:${ipDari(req)}`, 120, 60_000)) throw new HttpError(429, "Terlalu sering. Coba lagi beberapa saat lagi.");
  const { serial, code } = Body.parse(await req.json().catch(() => ({})));
  const row = (await db.all("Pairing", { fresh: true })).find((r) => r.kode === code && r.serial === serial);
  if (!row) return Response.json({ status: "unknown" }, { status: 404 });

  if (row.status === "Diklaim" && row.token_sekali) {
    const out = { status: "paired", device_id: row.device_id, token: row.token_sekali };
    await db.update("Pairing", row._row, { status: "Selesai", token_sekali: "" });
    return Response.json(out);
  }
  if (row.status === "Selesai") return Response.json({ status: "done" });
  if (Date.parse(row.kadaluarsa) < Date.now()) return Response.json({ status: "expired" });
  return Response.json({ status: "waiting" });
});
