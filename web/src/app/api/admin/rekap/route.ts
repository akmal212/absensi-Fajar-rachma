import ExcelJS from "exceljs";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import { loadRekap } from "@/lib/rekap-data";
import { apiAdmin, handle } from "@/lib/session";
import { formatPeriode } from "@/lib/time";

export const runtime = "nodejs";

const KODE: Record<string, string> = { Hadir: "H", Telat: "T", Sakit: "S", Acara: "E", Alpa: "A", Libur: "", Belum: "" };

export const GET = handle(async (req: Request) => {
  await apiAdmin();
  const u = new URL(req.url);
  const period = /^\d{4}-\d{2}$/.test(u.searchParams.get("p") ?? "") ? u.searchParams.get("p")! : new Date().toISOString().slice(0, 7);
  const format = u.searchParams.get("format") === "pdf" ? "pdf" : "xlsx";
  const unit = ["TK", "KB", "TPQ"].includes(u.searchParams.get("u") ?? "") ? u.searchParams.get("u")! : "";
  const { s, rekap } = await loadRekap(period, unit);
  const title = `Rekap Absensi ${formatPeriode(period)} - ${s.nama_sekolah}${unit ? ` (${unit})` : ""}`;
  const safe = `Rekap-Absensi-${period}${unit ? `-${unit}` : ""}`;

  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Rekap");
    ws.addRow([title]).font = { bold: true, size: 14 };
    ws.addRow([]);
    const days = rekap[0]?.days ?? [];
    const head = ["No", "Nama", "ID", "Hadir", "Telat", "Menit Telat", "Sakit", "Izin Acara", "Alpa", "Pulang Cepat", ...days.map((d) => d.date.slice(8))];
    const h = ws.addRow(head);
    h.font = { bold: true, color: { argb: "FFFFFFFF" } };
    h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + s.warna_utama.slice(1).toUpperCase() } };
    rekap.forEach((r, i) =>
      ws.addRow([i + 1, r.pegawai.nama, r.pegawai.id_login, r.hadir, r.telat, r.menitTelat, r.sakit, r.acara, r.alpa, r.pulangCepat, ...r.days.map((d) => KODE[d.status] ?? "")]),
    );
    ws.getColumn(2).width = 28;
    ws.getColumn(3).width = 20;
    ws.addRow([]);
    ws.addRow(["Keterangan: H=Hadir, T=Telat, S=Sakit, E=Izin Acara, A=Alpa"]);
    ws.views = [{ state: "frozen", xSplit: 2, ySplit: 3 }];
    const buf = await wb.xlsx.writeBuffer();
    return new Response(new Uint8Array(buf as ArrayBuffer), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${safe}.xlsx"` },
    });
  }

  const st = StyleSheet.create({
    page: { padding: 28, fontSize: 9, fontFamily: "Helvetica" },
    h1: { fontSize: 14, fontFamily: "Helvetica-Bold", marginBottom: 10 },
    row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#ccc", paddingVertical: 4 },
    head: { flexDirection: "row", backgroundColor: s.warna_utama, paddingVertical: 5 },
    hc: { color: "#fff", fontFamily: "Helvetica-Bold" },
  });
  const cols = [
    { k: "No", w: 24, v: (_: unknown, i: number) => String(i + 1) },
    { k: "Nama", w: 190, v: (r: (typeof rekap)[number]) => r.pegawai.nama },
    { k: "Hadir", w: 48, v: (r: (typeof rekap)[number]) => String(r.hadir) },
    { k: "Telat", w: 48, v: (r: (typeof rekap)[number]) => String(r.telat) },
    { k: "Mnt Telat", w: 58, v: (r: (typeof rekap)[number]) => String(r.menitTelat) },
    { k: "Sakit", w: 40, v: (r: (typeof rekap)[number]) => String(r.sakit) },
    { k: "Acara", w: 44, v: (r: (typeof rekap)[number]) => String(r.acara) },
    { k: "Alpa", w: 40, v: (r: (typeof rekap)[number]) => String(r.alpa) },
  ] as const;
  const e = React.createElement;
  const doc = e(
    Document,
    { title },
    e(
      Page,
      { size: "A4", style: st.page },
      e(Text, { style: st.h1 }, title),
      e(View, { style: st.head }, ...cols.map((c) => e(Text, { key: c.k, style: [st.hc, { width: c.w, paddingLeft: 4 }] }, c.k))),
      ...rekap.map((r, i) => e(View, { key: r.pegawai.id, style: st.row, wrap: false }, ...cols.map((c) => e(Text, { key: c.k, style: { width: c.w, paddingLeft: 4 } }, (c.v as (r: unknown, i: number) => string)(r, i))))),
    ),
  );
  const pdf = await renderToBuffer(doc);
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${safe}.pdf"` } });
});
