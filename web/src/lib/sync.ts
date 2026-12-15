import "server-only";
import { after } from "next/server";
import { bufferEnabled, getMeta, q, setMeta, syncTab, TAB_NAMES, type TabResult } from "./buffer";
import { buffered, sheetsBackend } from "./db";
import { nowParts } from "./time";

/** Jeda minimum antar sinkron otomatis (menit). */
export const SYNC_INTERVAL_MIN = Math.max(1, Number(process.env.SYNC_INTERVAL_MIN) || 15);

export type SyncSummary = {
  at: string;
  reason: string;
  ms: number;
  wiped: boolean;
  appended: number;
  updated: number;
  deleted: number;
  conflicts: number;
  inserted: number;
  removed: number;
  errors: string[];
};

/**
 * Sinkron semua tab: dorong Neon ke Sheets, lalu samakan Neon dengan Sheets.
 * Pada sinkron pertama di hari (WIB) yang baru, Neon sekaligus dikosongkan (`wipe`),
 * lalu dimuat ulang dari Sheets saat dibaca. `wipe: true` memaksa pengosongan.
 */
export async function runSync(opts: { reason: string; wipe?: boolean }): Promise<SyncSummary> {
  if (!buffered()) throw new Error("Buffer Neon belum aktif. Isi DATABASE_URL dulu.");
  const t0 = Date.now();
  const today = nowParts().date;
  const wipe = opts.wipe ?? (await getMeta("last_wipe_date")) !== today;
  const results: TabResult[] = [];
  const errors: string[] = [];
  const sheets = sheetsBackend();
  for (const tab of TAB_NAMES) {
    try {
      results.push(await syncTab(tab, sheets, { wipe }));
    } catch (e) {
      errors.push(`${tab}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (wipe && !errors.length) await setMeta("last_wipe_date", today);
  const sum = (k: keyof TabResult) => results.reduce((a, r) => a + (Number(r[k]) || 0), 0);
  const summary: SyncSummary = {
    at: new Date().toISOString(),
    reason: opts.reason,
    ms: Date.now() - t0,
    wiped: wipe && !errors.length,
    appended: sum("appended"),
    updated: sum("updated"),
    deleted: sum("deleted"),
    conflicts: sum("conflicts"),
    inserted: sum("inserted"),
    removed: sum("removed"),
    errors,
  };
  await setMeta("last_sync_at", new Date().toISOString());
  await setMeta("last_sync", JSON.stringify(summary));
  return summary;
}

/** Ambil jatah sinkron secara atomik: hanya satu pemanggil yang lolos per jeda, walau banyak login serentak. */
async function claim(): Promise<boolean> {
  const r = await q(
    `insert into buf_meta(k, v) values('last_sync_at', now()::text)
     on conflict (k) do update set v = excluded.v
       where buf_meta.v::timestamptz < now() - ($1 || ' minutes')::interval
     returning 1`,
    [String(SYNC_INTERVAL_MIN)],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Sinkron bila jeda sudah lewat. Mengembalikan ringkasan, atau null bila belum waktunya. Galat dilempar. */
export async function syncIfDue(reason: string): Promise<SyncSummary | null> {
  return (await claim()) ? runSync({ reason }) : null;
}

async function runIfDue(reason: string) {
  try {
    await syncIfDue(reason);
  } catch (e) {
    console.error("[sync] gagal:", e instanceof Error ? e.message : e);
  }
}

/**
 * Pemicu otomatis (dipanggil saat login berhasil). Berjalan di belakang respons dan paling banyak
 * sekali per SYNC_INTERVAL_MIN menit. Tidak melakukan apa-apa bila buffer Neon tidak aktif.
 */
export function maybeSync(reason: string) {
  if (!buffered()) return;
  try {
    after(() => runIfDue(reason));
  } catch {
    void runIfDue(reason); // di luar lingkup request
  }
}

export type SyncStatus = {
  enabled: boolean;
  intervalMin: number;
  last: SyncSummary | null;
  lastAt: string | null;
  lastWipeDate: string | null;
  pending: number;
  rows: number;
  bytes: number;
};

export async function getSyncStatus(): Promise<SyncStatus> {
  const base = { enabled: false, intervalMin: SYNC_INTERVAL_MIN, last: null, lastAt: null, lastWipeDate: null, pending: 0, rows: 0, bytes: 0 };
  if (!bufferEnabled() || !buffered()) return base;
  const [last, lastAt, lastWipeDate, c] = await Promise.all([
    getMeta("last_sync"),
    getMeta("last_sync_at"),
    getMeta("last_wipe_date"),
    q(`select count(*) filter (where dirty or deleted) as pending, count(*) as rows, pg_total_relation_size('buf_rows') as bytes from buf_rows`),
  ]);
  let parsed: SyncSummary | null = null;
  try {
    parsed = last ? (JSON.parse(last) as SyncSummary) : null;
  } catch {
    parsed = null;
  }
  return {
    enabled: true,
    intervalMin: SYNC_INTERVAL_MIN,
    last: parsed,
    lastAt,
    lastWipeDate,
    pending: Number(c.rows[0].pending),
    rows: Number(c.rows[0].rows),
    bytes: Number(c.rows[0].bytes),
  };
}
