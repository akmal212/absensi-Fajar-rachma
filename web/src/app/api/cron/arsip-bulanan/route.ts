import { rangeBeforeToday, runMonthlyArchive } from "@/lib/archive";
import { sinkronLibur } from "@/lib/libur-sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Arsip bulanan + sinkron libur nasional. Dipanggil Vercel Cron tiap tanggal 1 (lihat vercel.json). Vercel mengirim `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const r = await runMonthlyArchive(rangeBeforeToday());
  // Sekalian ambil libur nasional terbaru (satu cron untuk dua tugas, hemat kuota Hobby). Gagal di sini tidak mengganggu arsip.
  const libur = await sinkronLibur({ nama: "Sistem (sinkron libur)", id: "SYSTEM" }).catch((e) => ({ ok: false as const, error: e instanceof Error ? e.message : "gagal" }));
  return Response.json({ ...r, libur }, { status: r.ok ? 200 : 500 });
}
