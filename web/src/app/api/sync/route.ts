import { cekCron } from "@/lib/cron-auth";
import { buffered } from "@/lib/db";
import { runSync, syncIfDue } from "@/lib/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Pemicu sinkron Neon<->Sheets untuk cron eksternal (cron-job.org dsb).
 * Header: `Authorization: Bearer <SYNC_SECRET>` (atau CRON_SECRET bila SYNC_SECRET kosong).
 * Menghormati jeda SYNC_INTERVAL_MIN: panggilan yang terlalu rapat dilewati. `?force=1` mengabaikan jeda.
 */
async function handle(req: Request) {
  const nama = process.env.SYNC_SECRET ? "SYNC_SECRET" : "CRON_SECRET";
  const tolak = cekCron(req, process.env.SYNC_SECRET || process.env.CRON_SECRET, nama);
  if (tolak) return tolak;
  if (!buffered()) return Response.json({ ok: true, skipped: "buffer Neon belum aktif" });
  try {
    const force = new URL(req.url).searchParams.get("force") === "1";
    const s = force ? await runSync({ reason: "cron-eksternal" }) : await syncIfDue("cron-eksternal");
    return Response.json({ ok: true, skipped: s ? undefined : "belum waktunya", summary: s ?? undefined });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : "gagal" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
