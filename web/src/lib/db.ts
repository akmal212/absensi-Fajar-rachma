import "server-only";
import { sheets as sheetsApi, type sheets_v4 } from "@googleapis/sheets";
import { promises as fs } from "fs";
import path from "path";
import { env, serviceAccount, hasSheets } from "./google";
import { TABS, type TabName } from "./schema";
import { seedLocalDb } from "./seed";

export type Cell = string | number | boolean;
/** Satu baris sheet. `_row` = nomor baris di sheet (1 = header). */
export type Row = Record<string, string> & { _row: number };
export type RowInput = Record<string, Cell | undefined | null>;

interface Backend {
  read(tab: TabName): Promise<Row[]>;
  append(tab: TabName, rows: RowInput[]): Promise<void>;
  update(tab: TabName, rowNumber: number, patch: RowInput): Promise<void>;
}

const toStr = (v: unknown) => (v === undefined || v === null ? "" : String(v));

/* ---------------- Google Sheets ---------------- */

class SheetsBackend implements Backend {
  private api: sheets_v4.Sheets = sheetsApi({ version: "v4", auth: serviceAccount() });
  private headers = new Map<TabName, { cols: string[]; at: number }>();

  private async header(tab: TabName): Promise<string[]> {
    const c = this.headers.get(tab);
    if (c && Date.now() - c.at < 5 * 60_000) return c.cols;
    const res = await this.api.spreadsheets.values.get({
      spreadsheetId: env.spreadsheetId,
      range: `${tab}!1:1`,
    });
    const cols = (res.data.values?.[0] ?? []).map((h) => String(h).trim());
    this.headers.set(tab, { cols, at: Date.now() });
    return cols;
  }

  async read(tab: TabName): Promise<Row[]> {
    const res = await this.api.spreadsheets.values.get({
      spreadsheetId: env.spreadsheetId,
      range: tab,
      valueRenderOption: "UNFORMATTED_VALUE",
      dateTimeRenderOption: "FORMATTED_STRING",
    });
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
}

/* ---------------- API publik + cache ringan ---------------- */

const g = globalThis as unknown as { __db?: Backend; __dbCache?: Map<string, { at: number; rows: Row[] }> };
/** Database lokal hanya untuk development. Di produksi tanpa Google Sheets, tolak dengan jelas (bukan diam-diam memakai akun contoh). */
function createBackend(): Backend {
  if (hasSheets()) return new SheetsBackend();
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_DB !== "1")
    throw new Error("Google Sheets belum dikonfigurasi (isi SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY).");
  return new LocalBackend();
}
const backend = () => (g.__db ??= createBackend());
const cache = (g.__dbCache ??= new Map());

/** Tab yang jarang berubah di-cache sebentar untuk hemat kuota Sheets API. */
const CACHE_MS: Partial<Record<TabName, number>> = {
  Pengaturan: 60_000,
  Pegawai: 30_000,
  Perangkat: 15_000,
};

export const db = {
  async all(tab: TabName, opts: { fresh?: boolean } = {}): Promise<Row[]> {
    const ttl = CACHE_MS[tab];
    const hit = cache.get(tab);
    if (ttl && !opts.fresh && hit && Date.now() - hit.at < ttl) return hit.rows;
    const rows = await backend().read(tab);
    if (ttl) cache.set(tab, { at: Date.now(), rows });
    return rows;
  },
  async append(tab: TabName, ...rows: RowInput[]) {
    cache.delete(tab);
    await backend().append(tab, rows);
  },
  async update(tab: TabName, rowNumber: number, patch: RowInput) {
    cache.delete(tab);
    await backend().update(tab, rowNumber, patch);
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
