import { rangeBeforeToday, runMonthlyArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Dipanggil Vercel Cron tiap tanggal 1 (lihat vercel.json). Vercel mengirim `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const r = await runMonthlyArchive(rangeBeforeToday());
  return Response.json(r, { status: r.ok ? 200 : 500 });
}
