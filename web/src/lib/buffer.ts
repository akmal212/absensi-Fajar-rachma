import "server-only";
import { createHash } from "crypto";
import { Pool, type PoolClient, type QueryResult } from "pg";
import { TABS, type TabName } from "./schema";
import type { Backend, Row, RowInput } from "./db";

/**
 * Buffer Neon (Postgres) di depan Google Sheets.
 * - Sheets tetap data utama. Neon menampung baca/tulis harian supaya jalur request tidak menyentuh Sheets API.
 * - Satu tabel generik `buf_rows` untuk semua tab. Baris diidentifikasi `seq`, bukan nomor baris Sheets.
 * - `_row` yang dilihat kode lain = NEON_BASE + seq. Nomor baris Sheets selalu < NEON_BASE, jadi nomor dari
 *   dua sumber tidak pernah tertukar (salah sumber = galat, bukan menimpa baris orang lain).
 * - Sinkron per tab (syncTab): dorong perubahan Neon ke Sheets (Sheets menang bila barisnya diubah orang lain),
 *   lalu samakan Neon dengan isi Sheets.
 */

export const NEON_BASE = 1_000_000_000;
export const TAB_NAMES = Object.keys(TABS) as TabName[];

type Data = Record<string, string>;
export type SheetsSource = Backend & {
  updateMany(tab: TabName, items: { row: number; patch: RowInput }[]): Promise<void>;
};

export const bufferEnabled = () => Boolean(process.env.DATABASE_URL);

const toStr = (v: unknown) => (v === undefined || v === null ? "" : String(v).trim());
const colsOf = (tab: TabName) => [...TABS[tab]] as string[];
const normalize = (tab: TabName, r: Record<string, unknown>): Data => Object.fromEntries(colsOf(tab).map((c) => [c, toStr(r[c])]));
const rowHash = (tab: TabName, d: Record<string, unknown>) =>
  createHash("sha1").update(JSON.stringify(colsOf(tab).map((c) => toStr(d[c])))).digest("hex");
/** Kunci kunci-penasihat (advisory lock) per tab: penulis memegang bersama, sinkron memegang eksklusif. */
const lockId = (tab: TabName) => 7000 + TAB_NAMES.indexOf(tab);
const loadedKey = (tab: TabName) => `loaded:${tab}`;

/* ---------------- Koneksi ---------------- */

const g = globalThis as unknown as { __pgPool?: Pool; __pgReady?: Promise<void>; __pgDownUntil?: number };

function pool(): Pool {
  return (g.__pgPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 4,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
  }));
}

/** Tandai galat yang berasal dari Neon (bukan dari Google), supaya hanya itu yang memicu fallback. */
class NeonError extends Error {
  readonly fromNeon = true;
  constructor(cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause));
    this.cause = cause;
  }
}

async function run(target: Pool | PoolClient, text: string, params?: unknown[]): Promise<QueryResult> {
  try {
    return await target.query(text, params);
  } catch (e) {
    throw new NeonError(e);
  }
}

const SCHEMA = [
  `create table if not exists buf_rows (
     seq bigserial primary key,
     tab text not null,
     data jsonb not null,
     base_hash text,
     sheet_row int,
     dirty boolean not null default false,
     deleted boolean not null default false,
     updated_at timestamptz not null default now()
   )`,
  `create index if not exists buf_rows_tab on buf_rows (tab, sheet_row, seq)`,
  `create index if not exists buf_rows_pending on buf_rows (tab) where dirty or deleted`,
  `create table if not exists buf_meta (k text primary key, v text not null)`,
];

/** Buat tabel bila belum ada (sekali per instance). */
export function ready(): Promise<void> {
  return (g.__pgReady ??= (async () => {
    for (const s of SCHEMA) await run(pool(), s);
  })().catch((e) => {
    g.__pgReady = undefined;
    throw e;
  }));
}

export async function q(text: string, params?: unknown[]): Promise<QueryResult> {
  await ready();
  return run(pool(), text, params);
}

async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await ready();
  let c: PoolClient;
  try {
    c = await pool().connect();
  } catch (e) {
    throw new NeonError(e);
  }
  try {
    await run(c, "begin");
    const out = await fn(c);
    await run(c, "commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export async function getMeta(k: string): Promise<string | null> {
  const r = await q(`select v from buf_meta where k=$1`, [k]);
  return r.rows[0]?.v ?? null;
}
export async function setMeta(k: string, v: string) {
  await q(`insert into buf_meta(k,v) values($1,$2) on conflict (k) do update set v=excluded.v`, [k, v]);
}

/* ---------------- Sinkron satu tab ---------------- */

export type TabResult = {
  tab: TabName;
  appended: number;
  updated: number;
  deleted: number;
  conflicts: number;
  inserted: number;
  removed: number;
  wiped: boolean;
  ms: number;
};

type Local = { seq: string; sheet_row: number | null; base_hash: string | null; dirty: boolean; deleted: boolean; data: Data | null };

/**
 * 1) Dorong baris Neon yang berubah ke Sheets. Bila baris di Sheets sudah berbeda dari saat terakhir diambil
 *    (diedit orang), Sheets MENANG: perubahan Neon pada baris itu dibuang dan dihitung sebagai konflik.
 * 2) Samakan isi Neon dengan Sheets (cocokkan baris lewat hash isi, seq lama dipertahankan).
 * `wipe`: setelah dorong, kosongkan tab di Neon (dimuat ulang dari Sheets saat dibaca berikutnya).
 * `onlyIfNotLoaded`: dipakai pembaca untuk memuat tab yang baru dikosongkan.
 * Seluruhnya dalam satu transaksi dengan kunci eksklusif per tab, jadi penulis menunggu beberapa detik, tidak ada yang hilang.
 */
export async function syncTab(tab: TabName, sheets: SheetsSource, opts: { wipe?: boolean; onlyIfNotLoaded?: boolean } = {}): Promise<TabResult> {
  const t0 = Date.now();
  const res: TabResult = { tab, appended: 0, updated: 0, deleted: 0, conflicts: 0, inserted: 0, removed: 0, wiped: false, ms: 0 };
  return tx(async (c) => {
    await run(c, `select pg_advisory_xact_lock($1::bigint)`, [lockId(tab)]);
    if (opts.onlyIfNotLoaded && (await run(c, `select 1 from buf_meta where k=$1`, [loadedKey(tab)])).rowCount) return res;

    const sheetRows = await sheets.read(tab);
    const local = (
      await run(c, `select seq, sheet_row, base_hash, dirty, deleted, case when dirty then data end as data from buf_rows where tab=$1`, [tab])
    ).rows as Local[];

    // --- Dorong ---
    const byRow = new Map(sheetRows.map((r) => [r._row, r]));
    const toAppend: Data[] = [];
    const toUpdate: { row: number; patch: RowInput }[] = [];
    const toDelete: number[] = [];
    const cols = colsOf(tab);
    for (const l of local) {
      if (!l.dirty && !l.deleted) continue;
      if (l.sheet_row === null) {
        if (!l.deleted && l.data) toAppend.push(l.data);
        continue;
      }
      const cur = byRow.get(l.sheet_row);
      if (!cur || rowHash(tab, cur) !== l.base_hash) {
        res.conflicts++; // Sheets menang
        continue;
      }
      if (l.deleted) toDelete.push(l.sheet_row);
      else if (l.data) {
        const patch: RowInput = {};
        for (const col of cols) if (toStr(l.data[col]) !== toStr(cur[col])) patch[col] = l.data[col];
        if (Object.keys(patch).length) toUpdate.push({ row: l.sheet_row, patch });
      }
    }
    // Urutan aman: ubah dulu, hapus (dari bawah, ditangani backend), lalu tambah.
    if (toUpdate.length) await sheets.updateMany(tab, toUpdate);
    if (toDelete.length) await sheets.deleteRows(tab, toDelete);
    if (toAppend.length) await sheets.append(tab, toAppend);
    res.updated = toUpdate.length;
    res.deleted = toDelete.length;
    res.appended = toAppend.length;

    // --- Kosongkan (penutupan harian) ---
    if (opts.wipe) {
      await run(c, `delete from buf_rows where tab=$1`, [tab]);
      await run(c, `delete from buf_meta where k=$1`, [loadedKey(tab)]);
      res.wiped = true;
      res.ms = Date.now() - t0;
      return res;
    }

    // --- Samakan ---
    const pushed = toUpdate.length + toDelete.length + toAppend.length > 0;
    const after = pushed ? await sheets.read(tab) : sheetRows;
    const byHash = new Map<string, Local[]>();
    const drop: string[] = [];
    for (const l of local) {
      if (l.deleted) {
        drop.push(l.seq); // sudah didorong, atau dibatalkan karena konflik (barisnya muncul lagi dari Sheets)
        continue;
      }
      const h = l.dirty && l.data ? rowHash(tab, l.data) : l.base_hash;
      if (!h) {
        drop.push(l.seq);
        continue;
      }
      const list = byHash.get(h) ?? [];
      list.push(l);
      byHash.set(h, list);
    }
    const upd: { seq: string; row: number; hash: string }[] = [];
    const ins: { data: string; row: number; hash: string }[] = [];
    for (const r of after) {
      const h = rowHash(tab, r);
      const hit = byHash.get(h)?.shift();
      if (hit) {
        if (hit.sheet_row !== r._row || hit.base_hash !== h || hit.dirty) upd.push({ seq: hit.seq, row: r._row, hash: h });
      } else ins.push({ data: JSON.stringify(normalize(tab, r)), row: r._row, hash: h });
    }
    for (const list of byHash.values()) for (const l of list) drop.push(l.seq);
    res.removed = drop.length;
    res.inserted = ins.length;

    for (let i = 0; i < drop.length; i += 5000)
      await run(c, `delete from buf_rows where tab=$1 and seq = any($2::bigint[])`, [tab, drop.slice(i, i + 5000)]);
    for (let i = 0; i < upd.length; i += 5000) {
      const part = upd.slice(i, i + 5000);
      await run(
        c,
        `update buf_rows b set sheet_row=u.sr, base_hash=u.h, dirty=false, deleted=false
           from unnest($1::bigint[], $2::int[], $3::text[]) as u(seq, sr, h) where b.seq=u.seq`,
        [part.map((x) => x.seq), part.map((x) => x.row), part.map((x) => x.hash)],
      );
    }
    for (let i = 0; i < ins.length; i += 2000) {
      const part = ins.slice(i, i + 2000);
      await run(
        c,
        `insert into buf_rows(tab, data, base_hash, sheet_row, dirty)
           select $1, u.d::jsonb, u.h, u.sr, false from unnest($2::text[], $3::text[], $4::int[]) as u(d, h, sr)`,
        [tab, part.map((x) => x.data), part.map((x) => x.hash), part.map((x) => x.row)],
      );
    }
    await run(c, `insert into buf_meta(k,v) values($1, now()::text) on conflict (k) do update set v=excluded.v`, [loadedKey(tab)]);
    res.ms = Date.now() - t0;
    return res;
  });
}

/* ---------------- Backend ---------------- */

const DOWN_MS = 60_000;
const isDown = () => Date.now() < (g.__pgDownUntil ?? 0);

/**
 * Neon di depan, Sheets di belakang. Bila Neon tidak bisa dihubungi, jatuh kembali langsung ke Sheets
 * selama satu menit (absensi tetap jalan; data yang sempat ditulis ke Neon disinkronkan saat Neon pulih).
 */
export class BufferedBackend implements Backend {
  constructor(private sheets: SheetsSource) {}

  private async guard<T>(neon: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
    if (isDown()) return fallback();
    try {
      return await neon();
    } catch (e) {
      if (!(e instanceof NeonError)) throw e;
      g.__pgDownUntil = Date.now() + DOWN_MS;
      console.error("[buffer] Neon tidak bisa dipakai, beralih ke Sheets:", e.message);
      return fallback();
    }
  }

  private seqOf(rowNumber: number): number {
    if (rowNumber < NEON_BASE) throw new Error(`Baris ${rowNumber} bukan baris buffer. Muat ulang halaman lalu ulangi.`);
    return rowNumber - NEON_BASE;
  }

  read(tab: TabName): Promise<Row[]> {
    return this.guard(
      async () => {
        const loaded = await q(`select 1 from buf_meta where k=$1`, [loadedKey(tab)]);
        if (!loaded.rowCount) await syncTab(tab, this.sheets, { onlyIfNotLoaded: true });
        const r = await q(`select seq, data from buf_rows where tab=$1 and not deleted order by coalesce(sheet_row, 2147483647), seq`, [tab]);
        return r.rows.map((x) => ({ ...(x.data as Data), _row: NEON_BASE + Number(x.seq) }) as Row);
      },
      () => this.sheets.read(tab),
    );
  }

  append(tab: TabName, rows: RowInput[]) {
    return this.guard(
      async () => {
        if (!rows.length) return;
        await q(
          `with l as (select pg_advisory_xact_lock_shared($1::bigint))
           insert into buf_rows(tab, data, dirty) select $2, d::jsonb, true from l, unnest($3::text[]) as d`,
          [lockId(tab), tab, rows.map((r) => JSON.stringify(normalize(tab, r)))],
        );
      },
      () => this.sheets.append(tab, rows),
    );
  }

  update(tab: TabName, rowNumber: number, patch: RowInput) {
    const seq = this.seqOf(rowNumber);
    const known = new Set(colsOf(tab));
    const p = Object.fromEntries(Object.entries(patch).filter(([k]) => known.has(k)).map(([k, v]) => [k, toStr(v)]));
    return this.guard(
      async () => {
        if (!Object.keys(p).length) return;
        const r = await q(
          `with l as (select pg_advisory_xact_lock_shared($1::bigint))
           update buf_rows b set data = b.data || $3::jsonb, dirty = true, updated_at = now()
             from l where b.seq=$2 and b.tab=$4 and not b.deleted`,
          [lockId(tab), seq, JSON.stringify(p), tab],
        );
        if (!r.rowCount) throw new Error(`Baris ${rowNumber} di ${tab} tidak ada`);
      },
      async () => {
        throw new Error("Database buffer sedang tidak tersedia. Coba lagi sebentar.");
      },
    );
  }

  deleteRows(tab: TabName, rowNumbers: number[]) {
    const seqs = rowNumbers.map((n) => this.seqOf(n));
    return this.guard(
      async () => {
        if (!seqs.length) return;
        // Baris yang belum pernah ada di Sheets cukup dihapus; sisanya ditandai untuk dihapus saat sinkron.
        await q(
          `with l as (select pg_advisory_xact_lock_shared($1::bigint)),
                d as (delete from buf_rows b using l where b.tab=$2 and b.seq = any($3::bigint[]) and b.sheet_row is null returning 1)
           update buf_rows b set deleted = true, dirty = true, updated_at = now()
             from l where b.tab=$2 and b.seq = any($3::bigint[]) and b.sheet_row is not null`,
          [lockId(tab), tab, seqs],
        );
      },
      async () => {
        throw new Error("Database buffer sedang tidak tersedia. Coba lagi sebentar.");
      },
    );
  }
}
