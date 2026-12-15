import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { registerStdFonts } from "pdfkit";
import Helvetica from "pdfkit/standard-fonts/Helvetica";
import HelveticaBold from "pdfkit/standard-fonts/HelveticaBold";
import type { Gaji } from "../repo/gaji";
import { money } from "../repo/gaji";
import { formatPeriode, formatTanggal, rupiah } from "../time";

registerStdFonts(Helvetica, HelveticaBold);

const st = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: "#14201b" },
  head: { flexDirection: "row", alignItems: "center", borderBottomWidth: 2, paddingBottom: 10, marginBottom: 14 },
  logo: { width: 44, height: 44, marginRight: 12 },
  h1: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  muted: { color: "#5f6f68" },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: "#e2e9e5" },
  bold: { fontFamily: "Helvetica-Bold" },
  box: { marginTop: 14, padding: 10, borderRadius: 6 },
});

export async function renderSlip(g: Gaji, opts: { school: string; color: string; logo?: Buffer; id_login: string; jabatan: string }) {
  const doc = (
    <Document title={`Slip Gaji ${g.nama} ${g.periode}`}>
      <Page size="A5" style={st.page}>
        <View style={[st.head, { borderBottomColor: opts.color }]}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {opts.logo && <Image src={opts.logo} style={st.logo} />}
          <View>
            <Text style={st.h1}>{opts.school}</Text>
            <Text style={st.muted}>Slip Gaji · {formatPeriode(g.periode)}</Text>
          </View>
        </View>

        <View style={{ marginBottom: 12 }}>
          <Text style={st.bold}>{g.nama}</Text>
          <Text style={st.muted}>
            ID {opts.id_login}
            {opts.jabatan ? ` · ${opts.jabatan}` : ""}
          </Text>
        </View>

        <View style={st.row}>
          <Text>Gaji pokok</Text>
          <Text>{rupiah(money(g.gaji_pokok))}</Text>
        </View>
        <View style={st.row}>
          <Text>Tunjangan</Text>
          <Text>{rupiah(money(g.tunjangan))}</Text>
        </View>
        <View style={st.row}>
          <Text>Potongan{g.keterangan_potongan ? ` (${g.keterangan_potongan})` : ""}</Text>
          <Text>- {rupiah(money(g.potongan))}</Text>
        </View>
        <View style={[st.row, { borderBottomWidth: 0, paddingTop: 8 }]}>
          <Text style={[st.bold, { fontSize: 12 }]}>Total diterima</Text>
          <Text style={[st.bold, { fontSize: 12 }]}>{rupiah(money(g.total))}</Text>
        </View>

        <View style={[st.box, { backgroundColor: "#f3f7f5" }]}>
          <Text>
            Rekening: {g.bank || "-"} {g.no_rekening || ""} {g.nama_pemilik_rekening ? `a.n. ${g.nama_pemilik_rekening}` : ""}
          </Text>
          <Text style={{ marginTop: 4 }}>
            Status: <Text style={st.bold}>{g.status || "Belum Dibayar"}</Text>
            {g.tgl_transfer ? ` · ${formatTanggal(g.tgl_transfer.slice(0, 10))}` : ""}
          </Text>
        </View>
        <Text style={[st.muted, { marginTop: 18, fontSize: 8 }]}>Dokumen ini dibuat otomatis oleh sistem absensi {opts.school}.</Text>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
