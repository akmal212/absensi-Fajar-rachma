import "server-only";
import { timingSafeEqual } from "crypto";

/**
 * Cek header `Authorization: Bearer <secret>` untuk route cron.
 * Mengembalikan null bila lolos, atau Response 401/500 siap kirim.
 * Penyebab gagal dicatat di log server (tanpa membocorkan nilai secret).
 */
export function cekCron(req: Request, secret: string | undefined, nama: string): Response | null {
  if (!secret) {
    console.warn(`[cron] ${nama} belum diset di environment server (isi lalu redeploy).`);
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const h = req.headers.get("authorization");
  if (!h) {
    console.warn(`[cron] header Authorization tidak ada (butuh "Bearer <${nama}>").`);
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const a = Buffer.from(h);
  const b = Buffer.from(`Bearer ${secret}`);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    console.warn(`[cron] Authorization tidak cocok dengan ${nama} (cek awalan "Bearer ", spasi, dan nilai).`);
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
