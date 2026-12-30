import "server-only";
import { AlignmentType, BorderStyle, Document, Header, ImageRun, LineRuleType, Packer, PageBreak, Paragraph, Table, TableCell, TableRow, TabStopType, TextRun, VerticalAlign, WidthType } from "docx";
import type { KopCetak } from "../repo/kop";
import { totalRincian, type Blok } from "./dokumen";
import { barisKop, ukuranLogo } from "./kop";

const LEBAR = 9354; // lebar isi A4 (twip) dengan margin 2,2 cm
const FONT = "Arial";
const NONE = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const POLOS = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };

/** Header Word meniru file kop asli: logo, teks di tengah, lalu garis tebal-tipis. */
function headerKop({ kop, logo }: KopCetak) {
  const u = ukuranLogo(kop);
  const warna = kop.warna.slice(1);
  const kolLogo = Math.round((logo ? u.lebar : 0) * 567) + 240; // twip; 567 twip = 1 cm
  const lebar = [kolLogo, LEBAR - kolLogo * 2, kolLogo];
  const baris = (text: string, size: number, font = FONT, scale = 100) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, size, font, scale, color: warna })] });
  const sel = (i: number, children: Paragraph[]) => new TableCell({ width: { size: lebar[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, margins: { top: 0, bottom: 0, left: 0, right: 0 }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, children });
  const gambar = logo ? [new ImageRun({ type: logo.format, data: logo.data, transformation: { width: Math.round(u.lebar * 37.8), height: Math.round(u.tinggi * 37.8) } })] : [];
  return new Header({
    children: [
      new Table({
        width: { size: LEBAR, type: WidthType.DXA },
        columnWidths: lebar,
        borders: POLOS,
        rows: [
          new TableRow({
            children: [
              sel(0, [new Paragraph({ alignment: AlignmentType.CENTER, children: gambar })]),
              sel(1, [
                ...(kop.nama ? [baris(kop.nama, 31, "Times New Roman", 113)] : []),
                ...(kop.sub ? [baris(kop.sub, 22, FONT, 109)] : []),
                ...barisKop(kop).map((x) => baris(x, 16, FONT, 90)),
              ]),
              sel(2, [new Paragraph({})]),
            ],
          }),
        ],
      }),
      new Paragraph({ border: { bottom: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 12, color: warna, space: 1 } }, spacing: { before: 40, line: 120, lineRule: LineRuleType.EXACT } }),
    ],
  });
}

export async function buatWord(judul: string, blok: Blok[], kop: KopCetak | null = null) {
  const isi: (Paragraph | Table)[] = [];
  const p = (teks: string, o: { bold?: boolean; size?: number; tengah?: boolean; before?: number; after?: number } = {}) =>
    new Paragraph({ alignment: o.tengah ? AlignmentType.CENTER : undefined, spacing: { before: o.before ?? 0, after: o.after ?? 80 }, children: [new TextRun({ text: teks, bold: o.bold, size: o.size })] });
  for (const b of blok) {
    if (b.t === "judul") b.baris.forEach((x, i) => isi.push(p(x, { bold: true, size: 26, tengah: true, before: i ? 0 : 120, after: i === b.baris.length - 1 ? 200 : 0 })));
    else if (b.t === "sub") isi.push(new Paragraph({ keepNext: true, spacing: { before: 160, after: 60 }, children: [new TextRun({ text: b.teks, bold: true })] }));
    else if (b.t === "p") isi.push(p(b.teks));
    else if (b.t === "li") isi.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun(b.teks)] }));
    else if (b.t === "halaman") isi.push(new Paragraph({ children: [new PageBreak()] }));
    else if (b.t === "potong") isi.push(p("- - - - - - - - - - - - - - - - -  potong di sini dan dikumpulkan  - - - - - - - - - - - - - - - - -", { tengah: true, size: 16, before: 120, after: 120 }));
    else if (b.t === "rincian") {
      const t = totalRincian(b.baris);
      const baris = (k: string, v: string, bold = false) =>
        new Paragraph({ indent: { left: 360 }, tabStops: [{ type: TabStopType.RIGHT, position: 7200 }], border: bold ? { top: { style: BorderStyle.SINGLE, size: 6, color: "000000", space: 1 } } : undefined, spacing: { after: 30 }, children: [new TextRun({ text: `${k}\t${v}`, bold })] });
      b.baris.forEach(([k, v], i) => isi.push(baris(`${i + 1}. ${k}`, `Rp ${v.toLocaleString("id-ID")}`)));
      isi.push(baris("Jumlah", t.teks, true), new Paragraph({ indent: { left: 360 }, spacing: { after: 160 }, children: [new TextRun(`( ${t.terbilang} )`)] }));
    } else if (b.t === "tabel") {
      const lebar = b.lebar.map((x) => Math.round((LEBAR * x) / 100));
      isi.push(
        new Table({
          width: { size: LEBAR, type: WidthType.DXA },
          columnWidths: lebar,
          rows: [b.kepala, ...b.baris].map(
            (r, i) =>
              new TableRow({
                cantSplit: true,
                tableHeader: i === 0,
                children: r.map((c, j) => new TableCell({ width: { size: lebar[j], type: WidthType.DXA }, margins: { top: 50, bottom: 50, left: 80, right: 80 }, shading: i ? undefined : { fill: "EEF3F0" }, children: [new Paragraph({ children: [new TextRun({ text: c, bold: i === 0, size: 18 })] })] })),
              }),
          ),
        }),
        p("", { after: 60 }),
      );
    } else if (b.t === "ttd") {
      const kol = (x: string[]) => [...x.map((y) => p(y, { after: 0 })), ...(x.length ? [p("", { before: 700 }), p("( ........................................ )")] : [p("")])];
      isi.push(
        new Table({
          width: { size: LEBAR, type: WidthType.DXA },
          columnWidths: [LEBAR / 2, LEBAR / 2],
          borders: POLOS,
          rows: [new TableRow({ cantSplit: true, children: [b.kiri, b.kanan].map((x) => new TableCell({ width: { size: LEBAR / 2, type: WidthType.DXA }, borders: { top: NONE, bottom: NONE, left: NONE, right: NONE }, children: kol(x) })) })],
        }),
      );
    }
  }
  const doc = new Document({
    title: judul,
    creator: "Yayasan Fajar Rachma",
    styles: { default: { document: { run: { font: FONT, size: 21 } } } },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: kop ? 2268 : 1100, bottom: 1100, left: 1276, right: 1276, header: 567 } } },
        headers: kop ? { default: headerKop(kop) } : undefined,
        children: isi,
      },
    ],
  });
  return Packer.toBuffer(doc);
}
