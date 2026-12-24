import "server-only";
import ExcelJS from "exceljs";
import type { BarisKas, BarisMurid, Pratinjau } from "@/app/admin/keuangan/actions";
import { formatTanggal } from "../time";
import type { Bayar, Kas, Murid } from "../repo/keuangan";
import { KATEGORI, labelTahun, NAMA_KATEGORI, NAMA_POS, POS, type Aturan, type Kategori, type Pos } from "./aturan";
import { sudahBayar } from "../repo/keuangan";

const HEAD = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F5EB" } } as const;
const RP = "#,##0";
const kepala = (r: ExcelJS.Row) => {
  r.font = { bold: true };
  r.eachCell((c) => {
    c.fill = HEAD;
    c.border = { bottom: { style: "thin" } };
  });
};
const keBuffer = async (wb: ExcelJS.Workbook) => Buffer.from(await wb.xlsx.writeBuffer());

/* ---------------- Template cadangan ---------------- */

const KOL_MURID = ["Nama", "Kategori", "Tanggal daftar", "Tunai/Cicil", "Keringanan", "Sudah lunas"];
const KOL_KAS = ["Tanggal", "Pos", "Masuk/Keluar", "Keterangan", "Nominal"];

export async function buatTemplate(tahun: string, a: Aturan | null) {
  const wb = new ExcelJS.Workbook();
  const m = wb.addWorksheet("Murid");
  const k = wb.addWorksheet("Kas");
  kepala(m.addRow(KOL_MURID));
  kepala(k.addRow(KOL_KAS));
  m.columns.forEach((c, i) => (c.width = [32, 24, 16, 14, 28, 14][i]));
  k.columns.forEach((c, i) => (c.width = [16, 18, 16, 48, 16][i]));
  const p = wb.addWorksheet("Petunjuk");
  [`Template keuangan PMB ${labelTahun(tahun)}`, "Isi sheet Murid dan/atau Kas, lalu unggah di menu Keuangan & PMB.", "Tanggal ditulis hari/bulan/tahun, contoh 25/2/2026.", "Tagihan murid dihitung otomatis dari aturan, tidak perlu diisi.", "Kolom Sudah lunas: Ya bila sudah dibayar penuh, kosongkan bila belum."].forEach((x) => p.addRow([x]));
  p.getColumn(1).width = 80;
  // Daftar pilihan disimpan di sheet tersendiri karena rumus daftar langsung dibatasi 255 huruf.
  const d = wb.addWorksheet("Pilihan");
  const daftar = [KATEGORI.map((x) => NAMA_KATEGORI[x]), POS.map((x) => NAMA_POS[x]), (a?.keringanan ?? []).map((x) => x.nama)];
  daftar.forEach((isi, i) => isi.forEach((x, j) => (d.getCell(j + 1, i + 1).value = x)));
  const pilih = (ws: ExcelJS.Worksheet, kol: string, rumus: string) => {
    for (let i = 2; i <= 300; i++) ws.getCell(`${kol}${i}`).dataValidation = { type: "list", allowBlank: true, formulae: [rumus] };
  };
  pilih(m, "B", `Pilihan!$A$1:$A$${daftar[0].length}`);
  pilih(m, "D", '"Tunai,Cicil"');
  if (daftar[2].length) pilih(m, "E", `Pilihan!$C$1:$C$${daftar[2].length}`);
  pilih(m, "F", '"Ya,Tidak"');
  pilih(k, "B", `Pilihan!$B$1:$B$${daftar[1].length}`);
  pilih(k, "C", '"Masuk,Keluar"');
  // Tanggal sebagai teks supaya Excel tidak menukar hari dan bulan.
  for (let i = 2; i <= 300; i++) {
    m.getCell(`C${i}`).numFmt = "@";
    k.getCell(`A${i}`).numFmt = "@";
    k.getCell(`E${i}`).numFmt = RP;
  }
  return keBuffer(wb);
}

const teks = (v: ExcelJS.CellValue): string => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("result" in v) return teks(v.result as ExcelJS.CellValue);
    if ("richText" in v) return v.richText.map((x) => x.text).join("");
    if ("text" in v) return String(v.text);
    return "";
  }
  return String(v).trim();
};
/** "25/2/2026", "25-02-26", "2026-02-25" menjadi "2026-02-25"; tidak valid = "". */
export function bacaTanggal(s: string) {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  let y: number, b: number, h: number;
  if (m) [y, b, h] = [+m[1], +m[2], +m[3]];
  else {
    m = /^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})$/.exec(s);
    if (!m) return "";
    [h, b, y] = [+m[1], +m[2], +m[3] < 100 ? 2000 + +m[3] : +m[3]];
  }
  const d = new Date(Date.UTC(y, b - 1, h));
  return d.getUTCMonth() === b - 1 && d.getUTCDate() === h ? d.toISOString().slice(0, 10) : "";
}
const sama = (a: string, b: string) => a.toLowerCase().replace(/\s+/g, " ").trim() === b.toLowerCase();

export async function bacaTemplate(data: Buffer, a: Aturan | null): Promise<Pratinjau> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data as unknown as ArrayBuffer);
  const out: Pratinjau = { murid: [], kas: [], masalah: [] };
  const sheet = (nama: string, kol: string[]) => {
    const ws = wb.getWorksheet(nama);
    if (!ws) return [];
    const head = kol.map((_, i) => teks(ws.getCell(1, i + 1).value));
    if (!kol.every((k, i) => sama(head[i], k.toLowerCase()))) {
      out.masalah.push(`Sheet ${nama}: judul kolom berbeda dari template, sheet ini dilewati.`);
      return [];
    }
    const rows: { no: number; c: string[] }[] = [];
    ws.eachRow((r, no) => {
      if (no === 1) return;
      const c = kol.map((_, i) => teks(r.getCell(i + 1).value));
      if (c.some(Boolean)) rows.push({ no, c });
    });
    return rows;
  };
  if (!wb.getWorksheet("Murid") && !wb.getWorksheet("Kas")) out.masalah.push("Sheet Murid dan Kas tidak ditemukan.");
  const murid = sheet("Murid", KOL_MURID);
  if (murid.length && !a) out.masalah.push("Aturan PMB tahun ini belum dibuat, jadi data murid dilewati.");
  else
    for (const { no, c } of murid) {
      const kategori = KATEGORI.find((k) => sama(c[1], NAMA_KATEGORI[k]));
      const tanggal = bacaTanggal(c[2]);
      const cara = c[3].toLowerCase();
      const ker = c[4] ? a!.keringanan.find((k) => sama(c[4], k.nama)) : undefined;
      const salah = [c[0].length < 2 && "nama", !kategori && "kategori", !tanggal && "tanggal", !["tunai", "cicil"].includes(cara) && "tunai/cicil", c[4] && !ker && "keringanan"].filter(Boolean);
      if (salah.length) out.masalah.push(`Murid baris ${no}: ${salah.join(", ")} belum benar.`);
      else out.murid.push({ nama: c[0], kategori: kategori!, tanggal, cara: cara as BarisMurid["cara"], keringanan: ker?.kode ?? "", lunas: c[5].toLowerCase() === "ya" });
    }
  for (const { no, c } of sheet("Kas", KOL_KAS)) {
    const tanggal = bacaTanggal(c[0]);
    const pos = POS.find((p) => sama(c[1], NAMA_POS[p]));
    const jenis = (["Masuk", "Keluar"] as const).find((j) => sama(c[2], j));
    const nominal = Math.round(Number(/^\d+(\.\d+)?$/.test(c[4]) && !/^\d{1,3}(\.\d{3})+$/.test(c[4]) ? c[4] : c[4].replace(/[^\d]/g, "")));
    const salah = [!tanggal && "tanggal", !pos && "pos", !jenis && "masuk/keluar", c[3].length < 2 && "keterangan", !(nominal > 0) && "nominal"].filter(Boolean);
    if (salah.length) out.masalah.push(`Kas baris ${no}: ${salah.join(", ")} belum benar.`);
    else out.kas.push({ tanggal, pos: pos!, jenis: jenis!, keterangan: c[3], nominal } satisfies BarisKas);
  }
  return out;
}

/* ---------------- Ekspor dengan susunan Excel lama ---------------- */

export async function eksporTahun(tahun: string, murid: Murid[], bayar: Bayar[], kas: Kas[]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Murid");
  const lunas = sudahBayar(bayar);
  ws.addRow([`Laporan Keuangan PMB ${labelTahun(tahun)}`]).font = { bold: true, size: 13 };
  ws.addRow([]);
  for (const k of KATEGORI) {
    const isi = murid.filter((m) => m.kategori === k);
    if (!isi.length) continue;
    ws.addRow([NAMA_KATEGORI[k]]).font = { bold: true };
    kepala(ws.addRow(["No", "Nama", "Form", "Pangkal", "Gedung", "Seragam", "Paket", "Pengemb", "SPP", "Adm", "Jumlah", "Dibayar", "Sisa", "Keterangan"]));
    const awal = ws.rowCount + 1;
    isi.forEach((m, i) => {
      const n = ws.rowCount + 1;
      const d = POS.reduce((x, p) => x + (lunas.get(m.id)?.[p] ?? 0), 0);
      ws.addRow([i + 1, m.nama, ...POS.map((p) => m.tagihan[p]), { formula: `SUM(C${n}:J${n})`, result: m.total }, d, { formula: `K${n}-L${n}`, result: m.total - d }, [m.status === "Mundur" ? "Mundur" : "", m.alasan, m.catatan].filter(Boolean).join(". ")]);
    });
    const akhir = ws.rowCount;
    const nilai = [...POS.map((p) => isi.reduce((x, m) => x + m.tagihan[p], 0)), isi.reduce((x, m) => x + m.total, 0), isi.reduce((x, m) => x + POS.reduce((y, p) => y + (lunas.get(m.id)?.[p] ?? 0), 0), 0)];
    nilai.push(nilai[8] - nilai[9]);
    ws.addRow(["", "Jumlah", ...nilai.map((v, i) => ({ formula: `SUM(${String.fromCharCode(67 + i)}${awal}:${String.fromCharCode(67 + i)}${akhir})`, result: v }))]).font = { bold: true };
    ws.addRow([]);
  }
  ws.columns.forEach((c, i) => {
    c.width = i === 0 ? 5 : i === 1 ? 32 : i === 13 ? 40 : 13;
    if (i > 1 && i < 13) c.numFmt = RP;
  });

  const kw = wb.addWorksheet("Kas per pos");
  kw.addRow([`Laporan Kas PMB ${labelTahun(tahun)}`]).font = { bold: true, size: 13 };
  for (const pos of [...POS, "lain"] as (Pos | "lain")[]) {
    const dariMurid = pos === "lain" ? [] : KATEGORI.map((k) => {
      const id = new Set(murid.filter((m) => m.kategori === k).map((m) => m.id));
      const b = bayar.filter((x) => x.status === "Sah" && id.has(x.murid_id) && x.nominal[pos] > 0);
      return { k, anak: new Set(b.map((x) => x.murid_id)).size, n: b.reduce((x, y) => x + y.nominal[pos], 0) };
    }).filter((x) => x.n);
    const isi = kas.filter((x) => x.pos === pos);
    if (!dariMurid.length && !isi.length) continue;
    kw.addRow([]);
    kw.addRow([`Uang ${NAMA_POS[pos]}`]).font = { bold: true };
    kepala(kw.addRow(["No", "Tgl", "Keterangan", "Masuk", "Keluar", "Saldo"]));
    const awal = kw.rowCount + 1;
    let saldo = 0;
    let no = 0;
    const tambah = (tgl: string, ket: string, masuk: number, keluar: number) => {
      saldo += masuk - keluar;
      const n = kw.rowCount + 1;
      kw.addRow([++no, tgl, ket, masuk || null, keluar || null, { formula: `SUM(D${awal}:D${n})-SUM(E${awal}:E${n})`, result: saldo }]);
    };
    for (const x of dariMurid) tambah("", `${NAMA_KATEGORI[x.k as Kategori]} ${x.anak} anak`, x.n, 0);
    for (const x of isi) tambah(x.tanggal ? formatTanggal(x.tanggal) : "", x.keterangan, x.jenis === "Masuk" ? x.nominal : 0, x.jenis === "Keluar" ? x.nominal : 0);
  }
  kw.columns.forEach((c, i) => {
    c.width = [5, 18, 60, 15, 15, 15][i];
    if (i > 2) c.numFmt = RP;
  });
  return keBuffer(wb);
}
