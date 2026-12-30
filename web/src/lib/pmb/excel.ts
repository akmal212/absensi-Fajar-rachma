import "server-only";
import ExcelJS from "exceljs";
import type { BarisKas, Pratinjau } from "@/app/admin/keuangan/actions";
import { formatTanggal, rupiah } from "../time";
import type { Bayar, Kas, Murid } from "../repo/keuangan";
import { DAFTAR_ULANG, hitungTagihan, jumlah, KATEGORI, labelTahun, NAMA_KATEGORI, NAMA_POS, NOL, POS, type Aturan, type Kategori, type Nominal, type Pos } from "./aturan";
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

/* ---------------- Template unggah, susunannya mengikuti Excel PMB yayasan ---------------- */

const KOL_POS: Record<Pos, string> = { formulir: "Form", pangkal: "Pangkal", gedung: "Gedung", seragam: "Seragam", paket: "Paket", pengembangan: "Pengemb", spp: "SPP", adm: "Adm" };
const KEPALA_MURID = ["NO", "NAMA", ...POS.map((p) => KOL_POS[p]), "JUMLAH", "Status siswa", "Cara bayar", "Tanggal daftar", "Sudah lunas"];
const KEPALA_KAS = ["NO", "TGL", "KETERANGAN", "Masuk", "Keluar", "Saldo"];
const BARIS_MURID = 25;
const BARIS_KAS = 20;
const TIPIS = { style: "thin" } as const;

/** Garis tabel di semua sel baris itu. */
function garis(r: ExcelJS.Row, lebar: number, tebal = false) {
  for (let i = 1; i <= lebar; i++) {
    const c = r.getCell(i);
    c.border = { top: TIPIS, bottom: TIPIS, left: TIPIS, right: TIPIS };
    if (tebal) c.font = { bold: true };
  }
}
const barisKepala = (r: ExcelJS.Row) => {
  garis(r, r.cellCount, true);
  r.eachCell((c) => {
    c.fill = HEAD;
    c.alignment = { horizontal: "center" };
  });
};
const huruf = (n: number) => String.fromCharCode(64 + n);
const halamanCetak = (ws: ExcelJS.Worksheet) => (ws.pageSetup = { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 });

export async function buatTemplate(tahun: string, a: Aturan | null) {
  const wb = new ExcelJS.Workbook();
  const m = wb.addWorksheet("Murid");
  const k = wb.addWorksheet("Kas");
  const p = wb.addWorksheet("Petunjuk");
  // Daftar pilihan disimpan di sheet tersendiri karena rumus daftar langsung dibatasi 255 huruf.
  const d = wb.addWorksheet("Pilihan", { state: "hidden" });
  const status = (a?.keringanan ?? []).map((x) => x.nama);
  status.forEach((x, i) => (d.getCell(i + 1, 1).value = x));

  m.addRow([`Data Murid PMB ${labelTahun(tahun)}`]).font = { bold: true, size: 13 };
  m.addRow(["Isi murid baru saja. Judul tabel dan judul kolom jangan diubah."]).font = { italic: true };
  for (const kat of KATEGORI) {
    m.addRow([]);
    m.addRow(["", NAMA_KATEGORI[kat]]).font = { bold: true };
    barisKepala(m.addRow(KEPALA_MURID));
    const awal = m.rowCount + 1;
    for (let i = 1; i <= BARIS_MURID; i++) {
      const n = m.rowCount + 1;
      const r = m.addRow([i]);
      r.getCell(11).value = { formula: `IF(SUM(C${n}:J${n})=0,"",SUM(C${n}:J${n}))`, result: "" };
      garis(r, KEPALA_MURID.length);
      if (status.length) r.getCell(12).dataValidation = { type: "list", allowBlank: true, formulae: [`Pilihan!$A$1:$A$${status.length}`] };
      r.getCell(13).dataValidation = { type: "list", allowBlank: true, formulae: ['"Tunai,Cicil"'] };
      // Tanggal sebagai teks supaya Excel tidak menukar hari dan bulan.
      r.getCell(14).numFmt = "@";
      r.getCell(15).dataValidation = { type: "list", allowBlank: true, formulae: ['"Ya,Tidak"'] };
    }
    const akhir = m.rowCount;
    const total = m.addRow(["", "Jumlah"]);
    for (let c = 3; c <= 11; c++) total.getCell(c).value = { formula: `SUM(${huruf(c)}${awal}:${huruf(c)}${akhir})`, result: 0 };
    garis(total, KEPALA_MURID.length, true);
  }
  m.columns.forEach((c, i) => {
    c.width = [6, 30, 12, 12, 12, 12, 12, 12, 12, 12, 14, 26, 12, 16, 13][i];
    if (i >= 2 && i <= 10) c.numFmt = RP;
  });
  halamanCetak(m);

  k.addRow([`Kas PMB ${labelTahun(tahun)}`]).font = { bold: true, size: 13 };
  k.addRow(["Isi transaksi baru saja. Saldo di file ini hanya dari baris yang diisi."]).font = { italic: true };
  for (const pos of POS) {
    k.addRow([]);
    k.addRow(["", "", `Uang ${NAMA_POS[pos]}`]).font = { bold: true };
    barisKepala(k.addRow(KEPALA_KAS));
    const awal = k.rowCount + 1;
    for (let i = 1; i <= BARIS_KAS; i++) {
      const n = k.rowCount + 1;
      const r = k.addRow([i]);
      r.getCell(2).numFmt = "@";
      r.getCell(6).value = { formula: `IF(AND(D${n}="",E${n}=""),"",SUM(D$${awal}:D${n})-SUM(E$${awal}:E${n}))`, result: "" };
      garis(r, KEPALA_KAS.length);
    }
    const akhir = k.rowCount;
    const total = k.addRow(["", "", "Jumlah"]);
    for (const c of [4, 5]) total.getCell(c).value = { formula: `SUM(${huruf(c)}${awal}:${huruf(c)}${akhir})`, result: 0 };
    total.getCell(6).value = { formula: `D${akhir + 1}-E${akhir + 1}`, result: 0 };
    garis(total, KEPALA_KAS.length, true);
  }
  k.columns.forEach((c, i) => {
    c.width = [6, 16, 55, 15, 15, 15][i];
    if (i >= 3) c.numFmt = RP;
  });
  halamanCetak(k);

  [
    `Template keuangan PMB ${labelTahun(tahun)}`,
    "Isi murid dan transaksi yang BARU, lalu unggah di Keuangan & PMB > Murid PMB > Unggah Excel.",
    "Sheet Murid: satu tabel per jenjang. Angka per pos diketik apa adanya.",
    "Kalau semua kolom angka dikosongkan, tagihan dihitung dari aturan: isi Tanggal daftar dan Cara bayar (daftar ulang tidak perlu).",
    "Status siswa: pilih dari daftar, misalnya Yatim / duafa. Kosongkan bila tidak ada.",
    "Sudah lunas: Ya bila sudah dibayar penuh.",
    "Sheet Kas: satu tabel per pos. Tiap baris isi salah satu, Masuk atau Keluar.",
    "Tanggal ditulis hari/bulan/tahun, contoh 25/2/2026.",
    "Baris boleh ditambah di dalam tabel, di atas baris Jumlah.",
    "Murid (nama dan jenjang sama) atau transaksi yang sudah ada di web akan dilewati.",
  ].forEach((x) => p.addRow([x]));
  p.getColumn(1).width = 110;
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
const sama = (a: string, b: string) => a.toLowerCase().replace(/\s+/g, " ").trim() === b.toLowerCase().replace(/\s+/g, " ").trim();

/** Nominal satu sel: kosong = 0, tidak terbaca = NaN. */
function angka(v: ExcelJS.CellValue): number {
  if (v && typeof v === "object" && ("formula" in v || "sharedFormula" in v)) {
    if (v.result === undefined) return NaN;
    v = v.result as ExcelJS.CellValue;
  }
  if (typeof v === "number") return v >= 0 ? Math.round(v) : NaN;
  const s = teks(v).replace(/^rp\.?/i, "").replace(/\s/g, "").replace(/(,00|,-|\.-)$/, "");
  if (!s || s === "-") return 0;
  return /^(\d+|\d{1,3}([.,]\d{3})+)$/.test(s) ? Number(s.replace(/[.,]/g, "")) : NaN;
}

type KolMurid = "nama" | "keringanan" | "cara" | "tanggal" | "lunas" | Pos;
const JUDUL_MURID: [RegExp, KolMurid][] = [
  [/^nama/i, "nama"], [/^form/i, "formulir"], [/^pangkal/i, "pangkal"], [/^gedung/i, "gedung"], [/^seragam/i, "seragam"], [/^paket/i, "paket"], [/^(ape|pengemb)/i, "pengembangan"], [/^spp/i, "spp"], [/^adm/i, "adm"],
  [/^(status|keringanan)/i, "keringanan"], [/^cara/i, "cara"], [/^(tanggal|tgl)/i, "tanggal"], [/lunas/i, "lunas"],
];
type KolKas = "tanggal" | "keterangan" | "masuk" | "keluar";
const JUDUL_KAS: [RegExp, KolKas][] = [[/^(tanggal|tgl)/i, "tanggal"], [/^keterangan/i, "keterangan"], [/^masuk/i, "masuk"], [/^keluar/i, "keluar"]];

/** Baris judul kolom: sel pertama "NO". Kolom dikenali dari namanya, bukan urutannya. */
function petaKolom<T extends string>(r: ExcelJS.Row, judul: [RegExp, T][]) {
  const peta = new Map<T, number>();
  r.eachCell((c, i) => {
    const t = teks(c.value);
    const k = judul.find(([re]) => re.test(t))?.[1];
    if (k && !peta.has(k)) peta.set(k, i);
  });
  return peta;
}
/** Isi sel yang tidak kosong di satu baris. */
function isiBaris(r: ExcelJS.Row) {
  const out: { kolom: number; teks: string }[] = [];
  r.eachCell((c, i) => {
    const t = teks(c.value);
    if (t) out.push({ kolom: i, teks: t });
  });
  return out;
}

function bacaMurid(ws: ExcelJS.Worksheet, a: Aturan, out: Pratinjau) {
  let kat: Kategori | null = null;
  let kol: Map<KolMurid, number> | null = null;
  let judul = "";
  let adaTabel = false;
  ws.eachRow((r, no) => {
    const isi = isiBaris(r);
    if (!isi.length) return;
    if (/^no\.?$/i.test(teks(r.getCell(1).value))) {
      adaTabel = true;
      kol = petaKolom(r, JUDUL_MURID);
      const kurang = (["nama", ...POS] as KolMurid[]).filter((x) => !kol!.has(x));
      if (kurang.length) {
        out.masalah.push(`Murid baris ${no}: kolom ${kurang.map((x) => (x === "nama" ? "NAMA" : KOL_POS[x as Pos])).join(", ")} tidak ditemukan, tabel ini dilewati.`);
        kol = null;
        kat = null;
      }
      return;
    }
    const tunggal = isi.length === 1 && isi[0].kolom === 2 ? isi[0].teks : "";
    const jenjang = tunggal ? KATEGORI.find((x) => sama(tunggal, NAMA_KATEGORI[x])) : undefined;
    if (jenjang) return void (kat = jenjang);
    if (!kol) {
      if (tunggal) judul = tunggal;
      else if (isi.some((x) => x.kolom === 2) && isi.some((x) => x.kolom > 2)) out.masalah.push(`Murid baris ${no}: berada di luar tabel, dilewati.`);
      return;
    }
    const k = kol;
    const sel = (x: KolMurid) => (k.has(x) ? r.getCell(k.get(x)!).value : null);
    const nama = teks(sel("nama"));
    if (/^(jumlah|total)$/i.test(nama) && !teks(r.getCell(1).value)) {
      kol = null;
      kat = null;
      judul = "";
      return;
    }
    const diketik = POS.some((p) => teks(sel(p)) !== "");
    const [status, caraTeks, tgl, lunas] = (["keringanan", "cara", "tanggal", "lunas"] as const).map((x) => teks(sel(x)));
    if (!nama && !diketik && !status && !caraTeks && !tgl && !lunas) return;
    if (!kat) return void out.masalah.push(`Murid baris ${no}: judul tabel${judul ? ` "${judul}"` : ""} tidak dikenal, dilewati.`);

    const n = Object.fromEntries(POS.map((p) => [p, angka(sel(p))])) as Nominal;
    const ker = status && !/^(-|tanpa.*)$/i.test(status) ? a.keringanan.find((x) => sama(status, x.nama)) : undefined;
    const statusSalah = Boolean(status && !/^(-|tanpa.*)$/i.test(status) && !ker);
    const cara = /^tunai$/i.test(caraTeks) ? "tunai" : /^(di)?cicil$/i.test(caraTeks) ? "cicil" : "";
    const tanggal = bacaTanggal(tgl);
    const salah = [
      nama.length < 2 && "nama",
      ...POS.map((p) => Number.isNaN(n[p]) && `angka ${KOL_POS[p]}`),
      statusSalah && "status siswa",
      caraTeks && !cara && "cara bayar",
      tgl && !tanggal && "tanggal daftar",
      lunas && !/^(ya|tidak)$/i.test(lunas) && "sudah lunas",
    ].filter(Boolean);
    if (salah.length) return void out.masalah.push(`Murid baris ${no}: ${salah.join(", ")} belum benar.`);

    // Tagihan menurut aturan hanya bisa dihitung bila datanya cukup.
    const cukup = (DAFTAR_ULANG.includes(kat) || Boolean(ker) || Boolean(tanggal && cara)) && (!ker?.persenTunai || Boolean(cara));
    const h = cukup ? hitungTagihan(a, { kategori: kat, tanggal, cara: cara || "tunai", keringanan: ker?.kode }) : null;
    if (!diketik && !h) return void out.masalah.push(`Murid baris ${no}: isi angka per pos, atau isi tanggal daftar dan cara bayar supaya dihitung otomatis.`);
    const nominal = diketik ? n : h!.nominal;
    const beda = diketik && h && POS.some((p) => h.nominal[p] !== n[p]) ? (h.total === jumlah(n) ? "rincian per pos beda dari aturan" : `beda dari aturan (${rupiah(h.total)})`) : "";
    out.murid.push({ nama, kategori: kat, tanggal, cara, keringanan: ker?.kode ?? "", lunas: /^ya$/i.test(lunas), nominal: { ...NOL, ...nominal }, status: ker?.nama ?? "", beda, ada: false });
  });
  if (!adaTabel) out.masalah.push("Sheet Murid: tidak ada tabel yang dikenali. Unduh template terbaru dari web.");
}

function bacaKas(ws: ExcelJS.Worksheet, out: Pratinjau) {
  let pos: Pos | null = null;
  let kol: Map<KolKas, number> | null = null;
  let judul = "";
  let adaTabel = false;
  ws.eachRow((r, no) => {
    const isi = isiBaris(r);
    if (!isi.length) return;
    if (/^no\.?$/i.test(teks(r.getCell(1).value))) {
      adaTabel = true;
      kol = petaKolom(r, JUDUL_KAS);
      if (JUDUL_KAS.some(([, x]) => !kol!.has(x))) {
        out.masalah.push(`Kas baris ${no}: judul kolom berbeda dari template, tabel ini dilewati.`);
        kol = null;
        pos = null;
      }
      return;
    }
    const tunggal = isi.length === 1 ? isi[0].teks : "";
    const uang = POS.find((p) => sama(tunggal, `Uang ${NAMA_POS[p]}`));
    if (uang) return void (pos = uang);
    if (!kol) {
      if (tunggal) judul = tunggal;
      else if (isi.length > 2) out.masalah.push(`Kas baris ${no}: berada di luar tabel, dilewati.`);
      return;
    }
    const k = kol;
    const sel = (x: KolKas) => r.getCell(k.get(x)!).value;
    const tgl = teks(sel("tanggal"));
    const ket = teks(sel("keterangan"));
    if (/^(jumlah|total)$/i.test(ket) && !tgl) {
      kol = null;
      pos = null;
      judul = "";
      return;
    }
    const masuk = angka(sel("masuk"));
    const keluar = angka(sel("keluar"));
    if (!tgl && !ket && masuk === 0 && keluar === 0) return;
    if (!pos) return void out.masalah.push(`Kas baris ${no}: judul tabel${judul ? ` "${judul}"` : ""} tidak dikenal, dilewati.`);
    const tanggal = bacaTanggal(tgl);
    const salah = [!tanggal && "tanggal", ket.length < 2 && "keterangan", (Number.isNaN(masuk) || Number.isNaN(keluar) || masuk > 0 === keluar > 0) && "isi salah satu Masuk atau Keluar"].filter(Boolean);
    if (salah.length) return void out.masalah.push(`Kas baris ${no}: ${salah.join(", ")} belum benar.`);
    out.kas.push({ tanggal, pos, jenis: masuk > 0 ? "Masuk" : "Keluar", keterangan: ket, nominal: masuk || keluar, ada: false } satisfies BarisKas & { ada: boolean });
  });
  if (!adaTabel) out.masalah.push("Sheet Kas: tidak ada tabel yang dikenali. Unduh template terbaru dari web.");
}

export async function bacaTemplate(data: Buffer, a: Aturan | null): Promise<Pratinjau> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data as unknown as ArrayBuffer);
  const out: Pratinjau = { murid: [], kas: [], masalah: [] };
  const murid = wb.getWorksheet("Murid");
  const kas = wb.getWorksheet("Kas");
  if (!murid && !kas) out.masalah.push("Sheet Murid dan Kas tidak ditemukan.");
  if (murid) {
    if (a) bacaMurid(murid, a, out);
    else out.masalah.push("Aturan PMB tahun ini belum dibuat, jadi data murid dilewati.");
  }
  if (kas) bacaKas(kas, out);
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
