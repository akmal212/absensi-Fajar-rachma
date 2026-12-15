import { rangeBeforeToday, runMonthlyArchive } from "@/lib/archive";
import { buffered } from "@/lib/db";
import { sinkronLibur } from "@/lib/libur-sync";
import { runSync } from "@/lib/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Arsip bulanan + sinkron libur nasional. Dipanggil cron-job.org tiap tanggal 1 (tanpa Vercel Cron). Header wajib: `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const r = await runMonthlyArchive(rangeBeforeToday());
  // Sekalian ambil libur nasional terbaru (satu cron untuk dua tugas, hemat kuota Hobby). Gagal di sini tidak mengganggu arsip.
  const libur = await sinkronLibur({ nama: "Sistem (sinkron libur)", id: "SYSTEM" }).catch((e) => ({ ok: false as const, error: e instanceof Error ? e.message : "gagal" }));
  // Penghapusan arsip terjadi di buffer Neon; dorong ke Sheets sekarang.
  const sinkron = buffered() ? await runSync({ reason: "arsip" }).catch((e) => ({ error: e instanceof Error ? e.message : "gagal" })) : null;
  return Response.json({ ...r, libur, sinkron }, { status: r.ok ? 200 : 500 });
}
