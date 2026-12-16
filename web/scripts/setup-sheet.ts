/**
 * Menyiapkan Google Sheet: membuat semua tab + header, dropdown validasi,
 * format teks (agar ID login / no. rekening tidak kehilangan angka 0), dan data awal.
 *
 *   npm run setup:sheet                       (aman dijalankan ulang, tidak menimpa data)
 *   ADMIN_ID=admin ADMIN_PASSWORD=rahasia npm run setup:sheet   (buat akun pertama dengan role yayasan; admin lain ditambah yayasan lewat web)
 */
import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { JWT } from "google-auth-library";
import { sheets as sheetsApi } from "@googleapis/sheets";
import { DEFAULT_SETTINGS, DEFAULT_UNITS, DROPDOWNS, LIBUR_AWAL, TABS, TEXT_COLUMNS, type TabName } from "../src/lib/schema";

function colLetter(i: number) {
  let s = "";
  for (i += 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}

config({ path: ".env.local" });
config();

const id = process.env.SPREADSHEET_ID;
const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const key = (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
if (!id || !email || !key) {
  console.error("Isi SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY di .env.local dulu (lihat README).");
  process.exit(1);
}

const api = sheetsApi({ version: "v4", auth: new JWT({ email, key, scopes: ["https://www.googleapis.com/auth/spreadsheets"] }) });
const ROWS = 2000;

async function main() {
  const meta = await api.spreadsheets.get({ spreadsheetId: id! });
  const existing = new Map((meta.data.sheets ?? []).map((s) => [s.properties!.title!, s.properties!.sheetId!]));

  // 1) Buat tab yang belum ada
  const add = (Object.keys(TABS) as TabName[]).filter((t) => !existing.has(t));
  if (add.length)
    await api.spreadsheets.batchUpdate({
      spreadsheetId: id!,
      requestBody: { requests: add.map((title) => ({ addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } } })) },
    });
  const after = await api.spreadsheets.get({ spreadsheetId: id! });
  const sheetId = new Map((after.data.sheets ?? []).map((s) => [s.properties!.title!, s.properties!.sheetId!]));

  // 1b) Migrasi: kolom "nip" di tab Pegawai diganti namanya menjadi "id_login" (idempoten)
  {
    const h = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Pegawai!1:1" })).data.values?.[0]?.map(String) ?? [];
    const i = h.indexOf("nip");
    if (i >= 0 && !h.includes("id_login")) {
      await api.spreadsheets.values.update({ spreadsheetId: id!, range: `Pegawai!${colLetter(i)}1`, valueInputOption: "RAW", requestBody: { values: [["id_login"]] } });
      console.log('  Pegawai: kolom "nip" diganti menjadi "id_login"');
    }
  }

  for (const tab of Object.keys(TABS) as TabName[]) {
    const cols = [...TABS[tab]] as string[];
    // 2) Header: hanya ditulis jika baris 1 kosong, atau menambah kolom yang hilang di kanan
    const cur = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: `${tab}!1:1` })).data.values?.[0]?.map(String) ?? [];
    const missing = cols.filter((c) => !cur.includes(c));
    const header = [...cur, ...missing];
    if (missing.length) {
      await api.spreadsheets.values.update({ spreadsheetId: id!, range: `${tab}!A1`, valueInputOption: "RAW", requestBody: { values: [header] } });
      console.log(`  ${tab}: header ${cur.length ? "ditambah " + missing.join(", ") : "dibuat"}`);
    }

    // 3) Format: header tebal, kolom teks, dropdown
    const sid = sheetId.get(tab)!;
    const reqs: object[] = [
      { repeatCell: { range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.88, green: 0.96, blue: 0.92 } } }, fields: "userEnteredFormat(textFormat,backgroundColor)" } },
    ];
    for (const c of TEXT_COLUMNS[tab] ?? []) {
      const i = header.indexOf(c);
      if (i >= 0) reqs.push({ repeatCell: { range: { sheetId: sid, startRowIndex: 1, endRowIndex: ROWS, startColumnIndex: i, endColumnIndex: i + 1 }, cell: { userEnteredFormat: { numberFormat: { type: "TEXT" } } }, fields: "userEnteredFormat.numberFormat" } });
    }
    for (const [c, values] of Object.entries(DROPDOWNS[tab] ?? {})) {
      const i = header.indexOf(c);
      if (i >= 0)
        reqs.push({ setDataValidation: { range: { sheetId: sid, startRowIndex: 1, endRowIndex: ROWS, startColumnIndex: i, endColumnIndex: i + 1 }, rule: { condition: { type: "ONE_OF_LIST", values: values.map((v) => ({ userEnteredValue: v })) }, showCustomUi: true, strict: false } } });
    }
    await api.spreadsheets.batchUpdate({ spreadsheetId: id!, requestBody: { requests: reqs } });
  }

  // 4) Pengaturan awal (hanya key yang belum ada)
  const set = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Pengaturan!A2:A" })).data.values?.flat().map(String) ?? [];
  const toAdd = DEFAULT_SETTINGS.filter((s) => !set.includes(s.key));
  if (toAdd.length) {
    await api.spreadsheets.values.append({ spreadsheetId: id!, range: "Pengaturan", valueInputOption: "RAW", requestBody: { values: toAdd.map((s) => [s.key, s.value, s.keterangan]) } });
    console.log(`  Pengaturan: ${toAdd.length} baris awal ditambahkan`);
  }

  // 4b) Libur nasional awal (hanya tanggal yang belum ada)
  {
    const ada = new Set((await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Libur!A2:A", valueRenderOption: "UNFORMATTED_VALUE" })).data.values?.flat().map(String) ?? []);
    const baru = LIBUR_AWAL.filter(([t]) => !ada.has(t));
    if (baru.length) {
      await api.spreadsheets.values.append({ spreadsheetId: id!, range: "Libur", valueInputOption: "RAW", requestBody: { values: baru.map(([t, k]) => [t, k]) } });
      console.log(`  Libur: ${baru.length} tanggal libur nasional ditambahkan`);
    }
  }

  // 4c) Unit TK / KB / TPQ (hanya yang belum ada): jam kerja awal disalin dari pengaturan global
  {
    const kv = Object.fromEntries(((await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Pengaturan!A2:B" })).data.values ?? []).map((r) => [String(r[0]), String(r[1] ?? "")]));
    const g = (k: string) => kv[k] ?? DEFAULT_SETTINGS.find((x) => x.key === k)?.value ?? "";
    const ada = new Set((await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Unit!A2:A" })).data.values?.flat().map(String) ?? []);
    const head = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Unit!1:1" })).data.values?.[0]?.map(String) ?? [];
    const baru = DEFAULT_UNITS.filter((u) => !ada.has(u.kode)).map((u) => {
      const rec: Record<string, string> = { ...u, jam_masuk: g("jam_masuk"), jam_pulang: g("jam_pulang"), toleransi_telat_menit: g("toleransi_telat_menit"), hari_kerja: g("hari_kerja") };
      return head.map((h) => rec[h] ?? "");
    });
    if (baru.length) {
      await api.spreadsheets.values.append({ spreadsheetId: id!, range: "Unit", valueInputOption: "RAW", requestBody: { values: baru } });
      console.log(`  Unit: ${baru.length} unit awal ditambahkan (atur jam & warna di Pengaturan)`);
    }
  }

  // 5) Akun admin pertama (opsional)
  const loginId = process.env.ADMIN_ID ?? process.env.ADMIN_NIP;
  const pw = process.env.ADMIN_PASSWORD;
  if (loginId && pw) {
    const head = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Pegawai!1:1" })).data.values![0].map(String);
    const rows = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Pegawai", valueRenderOption: "UNFORMATTED_VALUE" })).data.values ?? [];
    if (rows.slice(1).some((r) => String(r[head.indexOf("id_login")] ?? "") === loginId)) console.log(`  Pegawai: ID ${loginId} sudah ada, dilewati`);
    else {
      const rec: Record<string, string> = { id: "ADMIN1", id_login: loginId, nama: "Administrator", jabatan: "Yayasan", role: "yayasan", aktif: "Ya", password_hash: await bcrypt.hash(pw, 10) };
      await api.spreadsheets.values.append({ spreadsheetId: id!, range: "Pegawai", valueInputOption: "RAW", requestBody: { values: [head.map((h) => rec[h] ?? "")] } });
      console.log(`  Pegawai: yayasan "${loginId}" dibuat`);
    }
  }
  // 6) Isi penanda "(pass masih ID)" di sel password_hash yang kosong, dan ganti penanda lama "(pass masih NIP)"
  {
    const rows = (await api.spreadsheets.values.get({ spreadsheetId: id!, range: "Pegawai", valueRenderOption: "UNFORMATTED_VALUE" })).data.values ?? [];
    const head = (rows[0] ?? []).map(String);
    const pc = head.indexOf("password_hash");
    const ic = head.indexOf("id");
    if (pc >= 0 && ic >= 0) {
      const data: { range: string; values: string[][] }[] = [];
      rows.slice(1).forEach((r, i) => {
        const v = String(r[pc] ?? "").trim();
        if (String(r[ic] ?? "").trim() && (!v || v === "(pass masih NIP)")) data.push({ range: `Pegawai!${colLetter(pc)}${i + 2}`, values: [["(pass masih ID)"]] });
      });
      if (data.length) {
        await api.spreadsheets.values.batchUpdate({ spreadsheetId: id!, requestBody: { valueInputOption: "RAW", data } });
        console.log(`  Pegawai: ${data.length} sel password_hash diberi penanda "(pass masih ID)"`);
      }
    }
  }
  console.log("Selesai. Sheet siap dipakai.");
}

main().catch((e) => {
  console.error("Gagal:", e?.response?.data?.error?.message ?? e.message);
  console.error("Pastikan sheet sudah di-share (Editor) ke:", email);
  process.exit(1);
});
