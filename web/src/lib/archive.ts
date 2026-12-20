import "server-only";
import ExcelJS from "exceljs";
import { db, type Row } from "./db";
import { hasOAuth } from "./google";
import { sendMail, type Attachment } from "./mail";
import { audit } from "./repo/audit";
import { listPegawai, notifEmail } from "./repo/pegawai";
import { getSettings } from "./repo/settings";
import { TABS, TEXT_COLUMNS, type TabName } from "./schema";
import { nowParts } from "./time";

/**
 * Arsip bulanan: kirim semua tab sebagai satu file Excel (satu sheet per tab) ke admin, lalu kosongkan tab yang cepat membesar.
 * Tab master/data resmi (Pengaturan, Pegawai, Perangkat, Absensi, Izin, Gaji) TIDAK pernah dihapus.
 */
type PurgeRule = {
  /** Tanggal baris (YYYY-MM-DD, zona sekolah). Kosong = baris dilewati. */
  dateOf: (r: Row) => string;
  /** Baris yang boleh dihapus (default: semua). */
  purgeable?: (r: Row) => boolean;
};

const day = (s: string | undefined) => (/^\d{4}-\d{2}-\d{2}/.test(s ?? "") ? s!.slice(0, 10) : "");
const isoDay = (s: string | undefined) => {
  const t = Date.parse(s ?? "");
  return Number.isNaN(t) ? "" : nowParts(new Date(t)).date;
};

export const PURGE_TABS: Partial<Record<TabName, PurgeRule>> = {
  AuditLog: { dateOf: (r) => day(r.waktu) },
  Notifikasi: { dateOf: (r) => day(r.dibuat) },
  LogDevice: { dateOf: (r) => day(r.waktu_terima) },
  // Kode pairing: hanya yang sudah selesai atau kedaluwarsa. Yang masih berjalan jangan terputus.
  Pairing: {
    dateOf: (r) => isoDay(r.dibuat),
    purgeable: (r) => r.status === "Selesai" || Date.parse(r.kadaluarsa) < Date.now(),
  },
};

/** Kolom rahasia yang tidak ikut dikirim lewat email. */
const REDACT: Partial<Record<TabName, string[]>> = {
  Pegawai: ["password_hash"],
  Perangkat: ["token_hash"],
  Pairing: ["token_sekali"],
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export type Range = { dari: string; sampai: string };

export function validateRange(r: Range): string | null {
  if (!DATE_RE.test(r.dari) || !DATE_RE.test(r.sampai)) return "Tanggal tidak valid.";
  if (r.dari > r.sampai) return "Tanggal 'Dari' tidak boleh setelah 'Sampai'.";
  if (r.sampai > nowParts().date) return "Tanggal 'Sampai' tidak boleh di masa depan.";
  return null;
}

/** Rentang untuk cron: semua data sebelum hari ini. */
export function rangeBeforeToday(): Range {
  return { dari: "0000-01-01", sampai: nowParts(new Date(Date.now() - 86_400_000)).date };
}

const sig = (r: Row) => JSON.stringify(Object.entries(r).filter(([k]) => k !== "_row"));

function inRange(tab: TabName, r: Row, range: Range) {
  const rule = PURGE_TABS[tab]!;
  const d = rule.dateOf(r);
  return d !== "" && d >= range.dari && d <= range.sampai && (rule.purgeable?.(r) ?? true);
}

async function selectPurge(range: Range) {
  const out: Partial<Record<TabName, Row[]>> = {};
  for (const tab of Object.keys(PURGE_TABS) as TabName[]) {
    out[tab] = (await db.all(tab, { fresh: true })).filter((r) => inRange(tab, r, range));
  }
  return out;
}

/** Jumlah baris yang akan dihapus (untuk dialog konfirmasi). */
export async function previewArchive(range: Range) {
  const sel = await selectPurge(range);
  return Object.fromEntries(Object.entries(sel).map(([t, rows]) => [t, rows!.length])) as Record<string, number>;
}

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
/** Kolom yang selalu teks walau isinya angka (id, kode, nomor). */
const ALWAYS_TEXT = /(^id$|_id$|^id_|kode|finger|rekening|token|hash|periode)/;
const NUM_RE = /^-?(0|[1-9]\d{0,14})(\.\d+)?$/;

type SheetSpec = { tab: TabName; name: string; rows: Row[] };

/**
 * Satu workbook: sheet "Ringkasan" lalu satu sheet per tab. Semua sel ditulis sebagai nilai biasa
 * (bukan rumus), jadi teks buatan pengguna tidak bisa dieksekusi Excel.
 */
async function buildWorkbook(periode: string, color: string, summary: { tab: string; baris: number; aksi: string }[], sheets: SheetSpec[]) {
  const argb = "FF" + (/^#[0-9a-f]{6}$/i.test(color) ? color.slice(1).toUpperCase() : "01AF67");
  const wb = new ExcelJS.Workbook();
  wb.creator = "Absensi";
  wb.created = new Date();
  const headStyle = (row: ExcelJS.Row) => {
    row.font = { bold: true, color: { argb: "FFFFFFFF" } };
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb } };
    row.alignment = { vertical: "middle" };
  };

  const ring = wb.addWorksheet("Ringkasan");
  ring.addRow(["Arsip Data Sheet Absensi"]).font = { bold: true, size: 14 };
  ring.addRow(["Periode", periode]);
  ring.addRow(["Dibuat", `${nowParts().date} ${nowParts().time}`]);
  ring.addRow([]);
  headStyle(ring.addRow(["Tab", "Baris", "Tindakan"]));
  for (const x of summary) ring.addRow([x.tab, x.baris, x.aksi]);
  ring.getColumn(1).width = 18;
  ring.getColumn(2).width = 12;
  ring.getColumn(3).width = 42;

  for (const { tab, name, rows } of sheets) {
    const cols: readonly string[] = TABS[tab];
    const hide = REDACT[tab] ?? [];
    const teks = new Set<string>(TEXT_COLUMNS[tab] ?? []);
    const ws = wb.addWorksheet(name);
    headStyle(ws.addRow([...cols]));
    for (const r of rows) {
      const cells = cols.map((c) => {
        const v = r[c] ?? "";
        if (hide.includes(c) && v) return "(disembunyikan)";
        if (v !== "" && !teks.has(c) && !ALWAYS_TEXT.test(c) && NUM_RE.test(v)) return Number(v);
        return v;
      });
      ws.addRow(cells);
    }
    cols.forEach((c, i) => {
      const col = ws.getColumn(i + 1);
      if (teks.has(c) || ALWAYS_TEXT.test(c)) col.numFmt = "@";
      const len = Math.max(c.length, ...rows.slice(0, 500).map((r) => (r[c] ?? "").length));
      col.width = Math.min(50, Math.max(10, len + 2));
    });
    ws.views = [{ state: "frozen", ySplit: 1 }];
    if (cols.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const MAX_MAIL_BYTES = 18 * 1024 * 1024;

export type ArchiveResult =
  | { ok: true; dihapus: Record<string, number>; penerima: number; total: number }
  | { ok: false; error: string };

export async function runMonthlyArchive(
  range: Range,
  by: { nama: string; id: string } = { nama: "Sistem (arsip bulanan)", id: "SYSTEM" },
): Promise<ArchiveResult> {
  const bad = validateRange(range);
  if (bad) return { ok: false, error: bad };

  const admins = (await listPegawai({ fresh: true })).filter((p) => p.role === "yayasan" && p.aktif);
  const to = [...new Set(admins.map((p) => notifEmail(p)).filter(Boolean))];
  if (!to.length) return { ok: false, error: "Tidak ada akun yayasan aktif dengan email. Tidak ada yang dihapus." };

  const selected = await selectPurge(range);
  const total = Object.values(selected).reduce((n, rows) => n + (rows?.length ?? 0), 0);
  const label = range.dari === "0000-01-01" ? `sampai_${range.sampai}` : `${range.dari}_sd_${range.sampai}`;

  const summary: { tab: string; baris: number; aksi: string }[] = [];
  const sheets: SheetSpec[] = [];
  for (const tab of Object.keys(TABS) as TabName[]) {
    const purged = selected[tab];
    const rows = purged ?? (await db.all(tab, { fresh: true }));
    sheets.push({ tab, name: purged ? tab : `${tab} (utuh)`, rows });
    summary.push({ tab, baris: rows.length, aksi: purged ? "dikosongkan setelah email terkirim" : "tetap di Sheet (hanya backup)" });
  }

  const periode = range.dari === "0000-01-01" ? `sampai ${range.sampai}` : `${range.dari} s/d ${range.sampai}`;
  const content = await buildWorkbook(periode, (await getSettings()).warna_utama, summary, sheets);
  if (content.length > MAX_MAIL_BYTES)
    return { ok: false, error: "Lampiran terlalu besar untuk email. Pilih rentang tanggal yang lebih pendek. Tidak ada yang dihapus." };
  const files: Attachment[] = [{ filename: `Arsip-Absensi_${label}.xlsx`, mime: XLSX_MIME, content }];
  const subject = `Arsip Sheet Absensi (${periode})`;
  const text =
    `Arsip data Sheet Absensi, periode ${periode}.\n\n` +
    summary.map((s) => `- ${s.tab}: ${s.baris} baris, ${s.aksi}`).join("\n") +
    `\n\nSemua tab terlampir dalam satu file Excel, satu sheet per tab (kolom rahasia seperti hash password dan token perangkat disembunyikan). Simpan email ini sebagai backup.`;
  const html =
    `<p>Arsip data Sheet Absensi, periode <b>${esc(periode)}</b>.</p><ul>` +
    summary.map((s) => `<li><b>${s.tab}</b>: ${s.baris} baris, ${esc(s.aksi)}</li>`).join("") +
    `</ul><p>Semua tab terlampir dalam satu file Excel, satu sheet per tab (kolom rahasia seperti hash password dan token perangkat disembunyikan). Simpan email ini sebagai backup.</p>`;

  let sent = 0;
  for (const addr of to) if (await sendMail(addr, subject, text, html, files)) sent++;
  // Tanpa kredensial Gmail hanya boleh di database lokal (development); di produksi kirim wajib berhasil.
  if (!sent && !(db.isLocal() && !hasOAuth())) return { ok: false, error: "Email gagal terkirim. Tidak ada yang dihapus." };

  // Hapus hanya baris yang sama persis dengan yang dikirim (baris baru / yang berubah tidak ikut terhapus).
  const dihapus: Record<string, number> = {};
  for (const tab of Object.keys(PURGE_TABS) as TabName[]) {
    const snap = new Set((selected[tab] ?? []).map(sig));
    const now = (await db.all(tab, { fresh: true })).filter((r) => inRange(tab, r, range) && snap.has(sig(r)));
    if (now.length) await db.deleteRows(tab, now.map((r) => r._row));
    dihapus[tab] = now.length;
  }
  // Dicatat SETELAH pengosongan agar jejak arsip ini sendiri tetap ada.
  await audit(by, "Arsip & kosongkan log", periode, null, { dihapus, email: `${sent}/${to.length} terkirim` });
  return { ok: true, dihapus, penerima: sent, total };
}
