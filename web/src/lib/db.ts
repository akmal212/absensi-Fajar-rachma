import "server-only";
import { sheets as sheetsApi, type sheets_v4 } from "@googleapis/sheets";
import { promises as fs } from "fs";
import path from "path";
import { BufferedBackend, bufferEnabled } from "./buffer";
import { env, serviceAccount, hasSheets } from "./google";
import { TABS, type TabName } from "./schema";
import { seedLocalDb } from "./seed";

export type Cell = string | number | boolean;
/** Satu baris sheet. `_row` = nomor baris di sheet (1 = header). */
export type Row = Record<string, string> & { _row: number };
export type RowInput = Record<string, Cell | undefined | null>;

export interface Backend {
  read(tab: TabName): Promise<Row[]>;
  append(tab: TabName, rows: RowInput[]): Promise<void>;
  update(tab: TabName, rowNumber: number, patch: RowInput): Promise<void>;
  /** Hapus baris (nomor baris sheet, 1 = header; header tidak bisa dihapus). */
  deleteRows(tab: TabName, rowNumbers: number[]): Promise<void>;
}

/** Kelompokkan nomor baris jadi blok berurutan, dari bawah ke atas (aman dihapus tanpa menggeser nomor lain). */
function blocksDescending(rowNumbers: number[]) {
  const sorted = [...new Set(rowNumbers.filter((n) => n >= 2))].sort((a, b) => b - a);
  const blocks: { from: number; to: number }[] = [];
  for (const n of sorted) {
    const last = blocks[blocks.length - 1];
    if (last && n === last.from - 1) last.from = n;
    else blocks.push({ from: n, to: n });
  }
  return blocks;
}

/** Ulangi panggilan Google API yang kena batas kuota (429) atau gangguan sementara (500/503), dengan jeda bertahap + jitter. */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const err = e as { code?: number | string; status?: number; response?: { status?: number } };
      const code = Number(err.response?.status ?? err.status ?? err.code);
      if (i >= 3 || ![429, 500, 502, 503, 504].includes(code)) throw e;
      await new Promise((r) => setTimeout(r, 350 * 2 ** i + Math.random() * 250));
    }
  }
}

/**
 * Bungkus klien Google API: setiap pemanggilan fungsi otomatis lewat withRetry (429/5xx diulang).
 * Target Proxy sengaja objek kosong: properti klien Google bersifat read-only/non-configurable,
 * dan Proxy yang membungkus objek aslinya langsung melanggar aturan invarian JS (TypeError saat dibaca).
 */
function retrying<T extends object>(target: T): T {
  return new Proxy({} as T, {
    get(_, prop) {
      const v = Reflect.get(target, prop);
      if (typeof v === "function") return (...args: unknown[]) => withRetry(async () => (v as (...a: unknown[]) => unknown).apply(target, args));
      if (v && typeof v === "object") return retrying(v as object);
      return v;
    },
  });
}

const toStr = (v: unknown) => (v === undefined || v === null ? "" : String(v));

/* ---------------- Google Sheets ---------------- */

export class SheetsBackend implements Backend {
  private api: sheets_v4.Sheets = retrying(sheetsApi({ version: "v4", auth: serviceAccount() }));
  private headers = new Map<TabName, { cols: string[]; at: number }>();

  /**
   * Jalankan `fn`; bila tab belum ada di spreadsheet (fitur baru, setup:sheet belum dijalankan ulang),
   * buat tab + header-nya sekali lalu ulangi. Tab yang sudah ada tidak pernah disentuh.
   */
  private async denganTab<T>(tab: TabName, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (!/Unable to parse range/i.test(e instanceof Error ? e.message : String(e))) throw e;
      try {
        await this.api.spreadsheets.batchUpdate({
          spreadsheetId: env.spreadsheetId,
          requestBody: { requests: [{ addSheet: { properties: { title: tab, gridProperties: { frozenRowCount: 1 } } } }] },
        });
      } catch (x) {
        // Dibuat bersamaan oleh permintaan lain: lanjut saja.
        if (!/already exists/i.test(x instanceof Error ? x.message : String(x))) throw x;
      }
      await this.api.spreadsheets.values.update({
        spreadsheetId: env.spreadsheetId,
        range: `${tab}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: [[...TABS[tab]]] },
      });
      return fn();
    }
  }

  private async header(tab: TabName): Promise<string[]> {
    const c = this.headers.get(tab);
    if (c && Date.now() - c.at < 5 * 60_000) return c.cols;
    const res = await this.denganTab(tab, () =>
      this.api.spreadsheets.values.get({
        spreadsheetId: env.spreadsheetId,
        range: `${tab}!1:1`,
      }),
    );
    const cols = (res.data.values?.[0] ?? []).map((h) => String(h).trim());
    this.headers.set(tab, { cols, at: Date.now() });
    return cols;
  }

  async read(tab: TabName): Promise<Row[]> {
    const res = await this.denganTab(tab, () =>
      this.api.spreadsheets.values.get({
        spreadsheetId: env.spreadsheetId,
        range: tab,
        valueRenderOption: "UNFORMATTED_VALUE",
        dateTimeRenderOption: "FORMATTED_STRING",
      }),
    );
    const [head = [], ...body] = res.data.values ?? [];
    const cols = head.map((h) => String(h).trim());
    this.headers.set(tab, { cols, at: Date.now() });
    return body
      .map((r, i) => {
        const row = { _row: i + 2 } as Row;
        cols.forEach((c, j) => {
          if (c) row[c] = toStr(r[j]).trim();
        });
        return row;
      })
      .filter((r) => cols.some((c) => c && r[c] !== ""));
  }

  async append(tab: TabName, rows: RowInput[]) {
    const cols = await this.header(tab);
    await this.api.spreadsheets.values.append({
      spreadsheetId: env.spreadsheetId,
      range: tab,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: rows.map((r) => cols.map((c) => r[c] ?? "")) },
    });
  }

  async update(tab: TabName, rowNumber: number, patch: RowInput) {
    const cols = await this.header(tab);
    const data = Object.entries(patch)
      .filter(([k]) => cols.includes(k))
      .map(([k, v]) => ({
        range: `${tab}!${colLetter(cols.indexOf(k))}${rowNumber}`,
        values: [[v ?? ""]],
      }));
    if (!data.length) return;
    await this.api.spreadsheets.values.batchUpdate({
      spreadsheetId: env.spreadsheetId,
      requestBody: { valueInputOption: "RAW", data },
    });
  }

  /** Ubah banyak sel sekaligus (satu atau beberapa batchUpdate), dipakai sinkron buffer agar hemat kuota. */
  async updateMany(tab: TabName, items: { row: number; patch: RowInput }[]) {
    const cols = await this.header(tab);
    const data = items.flatMap(({ row, patch }) =>
      Object.entries(patch)
        .filter(([k]) => cols.includes(k))
        .map(([k, v]) => ({ range: `${tab}!${colLetter(cols.indexOf(k))}${row}`, values: [[v ?? ""]] })),
    );
    for (let i = 0; i < data.length; i += 500)
      await this.api.spreadsheets.values.batchUpdate({
        spreadsheetId: env.spreadsheetId,
        requestBody: { valueInputOption: "RAW", data: data.slice(i, i + 500) },
      });
  }

  private sheetIds = new Map<string, number>();
  private async sheetId(tab: TabName): Promise<number> {
    const hit = this.sheetIds.get(tab);
    if (hit !== undefined) return hit;
    const res = await this.api.spreadsheets.get({ spreadsheetId: env.spreadsheetId, fields: "sheets.properties(sheetId,title)" });
    for (const s of res.data.sheets ?? []) {
      const p = s.properties;
      if (p?.title && p.sheetId !== undefined && p.sheetId !== null) this.sheetIds.set(p.title, p.sheetId);
    }
    const id = this.sheetIds.get(tab);
    if (id === undefined) throw new Error(`Tab ${tab} tidak ditemukan di spreadsheet`);
    return id;
  }

  async deleteRows(tab: TabName, rowNumbers: number[]) {
    const blocks = blocksDescending(rowNumbers);
    if (!blocks.length) return;
    const sheetId = await this.sheetId(tab);
    await this.api.spreadsheets.batchUpdate({
      spreadsheetId: env.spreadsheetId,
      requestBody: {
        requests: blocks.map((b) => ({
          deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex: b.from - 1, endIndex: b.to } },
        })),
      },
    });
  }
}

function colLetter(i: number) {
  let s = "";
  for (i += 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}

/* ---------------- File JSON lokal (khusus development) ---------------- */

const LOCAL_FILE = path.join(process.cwd(), ".data", "db.json");
type LocalData = Record<string, Record<string, string>[]>;

class LocalBackend implements Backend {
  private lock: Promise<unknown> = Promise.resolve();

  private async load(): Promise<LocalData> {
    try {
      return JSON.parse(await fs.readFile(LOCAL_FILE, "utf8"));
    } catch {
      const data = await seedLocalDb();
      await this.save(data);
      return data;
    }
  }
  private async save(data: LocalData) {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    await fs.writeFile(LOCAL_FILE, JSON.stringify(data, null, 2));
  }
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const p = this.lock.then(fn, fn);
    this.lock = p.catch(() => {});
    return p;
  }

  async read(tab: TabName) {
    const data = await this.serial(() => this.load());
    return (data[tab] ?? []).map((r, i) => ({ ...r, _row: i + 2 }) as Row);
  }
  append(tab: TabName, rows: RowInput[]) {
    return this.serial(async () => {
      const data = await this.load();
      data[tab] ??= [];
      for (const r of rows)
        data[tab].push(Object.fromEntries(TABS[tab].map((c) => [c, toStr(r[c])])));
      await this.save(data);
    });
  }
  update(tab: TabName, rowNumber: number, patch: RowInput) {
    return this.serial(async () => {
      const data = await this.load();
      const r = data[tab]?.[rowNumber - 2];
      if (!r) throw new Error(`Baris ${rowNumber} di ${tab} tidak ada`);
      for (const [k, v] of Object.entries(patch)) r[k] = toStr(v);
      await this.save(data);
    });
  }
  deleteRows(tab: TabName, rowNumbers: number[]) {
    return this.serial(async () => {
      const data = await this.load();
      for (const b of blocksDescending(rowNumbers)) data[tab]?.splice(b.from - 2, b.to - b.from + 1);
      await this.save(data);
    });
  }
}

/* ---------------- API publik + cache ringan ---------------- */

const g = globalThis as unknown as {
  __db?: Backend;
  __sheets?: SheetsBackend;
  __dbCache?: Map<string, { at: number; rows: Row[] }>;
  __dbInflight?: Map<string, Promise<Row[]>>;
  __dbReads?: number;
};
/** Database lokal hanya untuk development. Di produksi tanpa Google Sheets, tolak dengan jelas (bukan diam-diam memakai akun contoh). */
function createBackend(): Backend {
  if (hasSheets()) return buffered() ? new BufferedBackend(sheetsBackend()) : sheetsBackend();
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_DB !== "1")
    throw new Error("Google Sheets belum dikonfigurasi (isi SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY).");
  return new LocalBackend();
}
/** Backend Google Sheets langsung (dipakai buffer untuk sinkron). */
export const sheetsBackend = () => (g.__sheets ??= new SheetsBackend());
/** Buffer Neon aktif bila DATABASE_URL diisi dan Google Sheets terkonfigurasi. */
export const buffered = () => hasSheets() && bufferEnabled();
const backend = () => (g.__db ??= createBackend());
const cache = (g.__dbCache ??= new Map());
/** Baca tab yang sama yang sedang berjalan dipakai bersama (satu panggilan API untuk banyak permintaan serempak di satu instance). */
const inflight = (g.__dbInflight ??= new Map());

/** Tab yang jarang berubah di-cache sebentar untuk hemat kuota Sheets API. */
const CACHE_MS: Partial<Record<TabName, number>> = {
  Pengaturan: 60_000,
  Pegawai: 30_000,
  Perangkat: 15_000,
  Libur: 60_000,
  Unit: 60_000,
  // Dibaca di hampir setiap halaman guru; 15 dtk cukup pendek. Jalur tulis (absen, aksi admin) selalu memakai { fresh: true }.
  Absensi: 15_000,
  Izin: 15_000,
  Gaji: 15_000,
  Notifikasi: 15_000,
};

export const db = {
  async all(tab: TabName, opts: { fresh?: boolean } = {}): Promise<Row[]> {
    // Dengan buffer Neon, baca murah: cache memori dipendekkan agar antar-instance tidak lama basi.
    const base = CACHE_MS[tab];
    const ttl = base && buffered() ? Math.min(base, 3_000) : base;
    const hit = cache.get(tab);
    if (ttl && !opts.fresh && hit && Date.now() - hit.at < ttl) return hit.rows;
    const read = async () => {
      g.__dbReads = (g.__dbReads ?? 0) + 1;
      if (process.env.DB_DEBUG === "1") console.log(`[db] read ${tab}${opts.fresh ? " (fresh)" : ""} #${g.__dbReads}`);
      const rows = await backend().read(tab);
      if (ttl) cache.set(tab, { at: Date.now(), rows });
      return rows;
    };
    // Pembaca "fresh" tidak pernah berbagi: ia harus melihat tulisan terbaru.
    if (opts.fresh) return read();
    let p = inflight.get(tab);
    if (!p) {
      p = read().finally(() => inflight.delete(tab));
      inflight.set(tab, p);
    }
    return p;
  },
  async append(tab: TabName, ...rows: RowInput[]) {
    cache.delete(tab);
    await backend().append(tab, rows);
  },
  async update(tab: TabName, rowNumber: number, patch: RowInput) {
    cache.delete(tab);
    await backend().update(tab, rowNumber, patch);
  },
  /** Hapus baris berdasarkan nomor baris sheet (header tidak ikut). Panggil dengan data terbaru (`fresh`). */
  async deleteRows(tab: TabName, rowNumbers: number[]) {
    cache.delete(tab);
    await backend().deleteRows(tab, rowNumbers);
  },
  /** Cari baris (data terbaru, tanpa cache) lalu update. Aman dari baris yang bergeser. */
  async updateWhere(tab: TabName, match: (r: Row) => boolean, patch: RowInput) {
    const row = (await this.all(tab, { fresh: true })).find(match);
    if (!row) return null;
    await this.update(tab, row._row, patch);
    return { ...row, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, toStr(v)])) } as Row;
  },
  isLocal: () => !hasSheets(),
};

export const newId = (prefix = "") =>
  prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
