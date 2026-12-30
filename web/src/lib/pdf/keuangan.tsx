import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { registerStdFonts } from "pdfkit";
import Helvetica from "pdfkit/standard-fonts/Helvetica";
import HelveticaBold from "pdfkit/standard-fonts/HelveticaBold";
import TimesBold from "pdfkit/standard-fonts/TimesBold";
import { POS, NAMA_POS, NAMA_KATEGORI, labelTahun, terbilang } from "../pmb/aturan";
import { totalRincian, type Blok } from "../pmb/dokumen";
import { barisKop, ukuranLogo } from "../pmb/kop";
import type { KopCetak } from "../repo/kop";
import type { Bayar, Murid } from "../repo/keuangan";
import { formatTanggal, rupiah } from "../time";

registerStdFonts(Helvetica, HelveticaBold, TimesBold);

/** Font standar PDF hanya mengenal Latin-1; huruf lain diganti supaya tidak menjadi kotak. */
const aman = (s: string) =>
  s
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "");

const st = StyleSheet.create({
  page: { paddingVertical: 36, paddingHorizontal: 52, fontSize: 10.5, lineHeight: 1.45, fontFamily: "Helvetica", color: "#111" },
  // Kop memakan tempat, jadi teksnya dirapatkan supaya surat daftar ulang tetap satu halaman.
  pageKop: { paddingTop: 28, fontSize: 10, lineHeight: 1.25 },
  bold: { fontFamily: "Helvetica-Bold" },
  judul: { fontSize: 13, fontFamily: "Helvetica-Bold", textAlign: "center" },
  sel: { padding: 4, borderRightWidth: 0.7, borderBottomWidth: 0.7, borderColor: "#666" },
  baris: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2.5 },
});

function BlokPdf({ b, lanjut }: { b: Blok; lanjut?: Blok }) {
  switch (b.t) {
    case "judul":
      return (
        <View style={{ marginTop: 8, marginBottom: 12 }}>
          {b.baris.map((x, i) => (
            <Text key={i} style={st.judul}>
              {aman(x)}
            </Text>
          ))}
        </View>
      );
    case "sub":
      return (
        <Text style={[st.bold, { marginTop: 8, marginBottom: 3 }]} minPresenceAhead={lanjut?.t === "rincian" ? 60 + lanjut.baris.length * 22 : 40}>
          {aman(b.teks)}
        </Text>
      );
    case "p":
      return <Text style={{ marginBottom: 4 }}>{aman(b.teks)}</Text>;
    case "li":
      return (
        <View style={{ flexDirection: "row", marginBottom: 2.5, paddingLeft: 8 }}>
          <Text style={{ width: 12 }}>-</Text>
          <Text style={{ flex: 1 }}>{aman(b.teks)}</Text>
        </View>
      );
    case "rincian": {
      const t = totalRincian(b.baris);
      return (
        <View style={{ marginLeft: 16, marginRight: 90, marginBottom: 8 }} wrap={false}>
          {b.baris.map(([k, v], i) => (
            <View key={i} style={st.baris}>
              <Text>
                {i + 1}. {aman(k)}
              </Text>
              <Text>Rp {v.toLocaleString("id-ID")}</Text>
            </View>
          ))}
          <View style={[st.baris, { borderTopWidth: 1, marginTop: 2 }]}>
            <Text style={st.bold}>Jumlah</Text>
            <Text style={st.bold}>{t.teks}</Text>
          </View>
          <Text>( {t.terbilang} )</Text>
        </View>
      );
    }
    case "tabel":
      return (
        <View style={{ borderLeftWidth: 0.7, borderTopWidth: 0.7, borderColor: "#666", marginVertical: 5, fontSize: 9 }}>
          {[b.kepala, ...b.baris].map((r, i) => (
            <View key={i} style={{ flexDirection: "row", backgroundColor: i ? undefined : "#eef3f0" }} wrap={false}>
              {r.map((c, j) => (
                <Text key={j} style={[st.sel, { width: `${b.lebar[j]}%` }, i ? {} : st.bold]}>
                  {aman(c)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
    case "ttd":
      return (
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10, marginBottom: 4 }} wrap={false}>
          {[b.kiri, b.kanan].map((x, i) => (
            <View key={i} style={{ width: 190 }}>
              {x.map((y, j) => (
                <Text key={j}>{aman(y)}</Text>
              ))}
              {x.length > 0 && <Text style={{ marginTop: 32 }}>( ........................................ )</Text>}
            </View>
          ))}
        </View>
      );
    case "potong":
      return <Text style={{ marginVertical: 8, textAlign: "center", fontSize: 8 }}>- - - - - - - - - - - - - - - - - - - - - - - - - - - potong di sini dan dikumpulkan - - - - - - - - - - - - - - - - - - - - - - - - - - -</Text>;
    default:
      return null;
  }
}

const CM = 28.35; // titik PDF per sentimeter

/** `fixed` membuat kop terulang di setiap halaman, termasuk halaman lanjutan. */
function KopPdf({ k: { kop, logo } }: { k: KopCetak }) {
  const u = ukuranLogo(kop);
  const lebar = logo ? u.lebar * CM : 0;
  return (
    <View fixed style={{ marginBottom: 12, color: kop.warna, fontFamily: "Helvetica-Bold" }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        {logo && <Image src={logo} style={{ width: lebar, height: u.tinggi * CM }} />}
        <View style={{ flex: 1, textAlign: "center", paddingHorizontal: 8 }}>
          {kop.nama ? <Text style={{ fontFamily: "Times-Bold", fontSize: 17, lineHeight: 1.2 }}>{kop.nama}</Text> : null}
          {kop.sub ? <Text style={{ fontSize: 11, lineHeight: 1.2 }}>{aman(kop.sub)}</Text> : null}
          {barisKop(kop).map((x, i) => (
            <Text key={i} style={{ fontSize: 8, lineHeight: 1.2 }}>
              {aman(x)}
            </Text>
          ))}
        </View>
        <View style={{ width: lebar }} />
      </View>
      <View style={{ height: 2.5, backgroundColor: kop.warna, marginTop: 6 }} />
      <View style={{ height: 0.6, backgroundColor: kop.warna, marginTop: 1 }} />
    </View>
  );
}

export async function renderDokumenPmb(judul: string, blok: Blok[], kop: KopCetak | null = null) {
  const halaman: Blok[][] = [[]];
  for (const b of blok) {
    if (b.t === "halaman") halaman.push([]);
    else halaman[halaman.length - 1].push(b);
  }
  return renderToBuffer(
    <Document title={judul}>
      {halaman
        .filter((h) => h.length)
        .map((h, i) => (
          <Page key={i} size="A4" style={kop ? [st.page, st.pageKop] : st.page}>
            {kop && <KopPdf k={kop} />}
            {h.map((b, j) => (
              <BlokPdf key={j} b={b} lanjut={h[j + 1]} />
            ))}
          </Page>
        ))}
    </Document>,
  );
}

export async function renderKuitansi(b: Bayar, m: Murid | undefined, o: { school: string; color: string; logo?: Buffer; sisa: number }) {
  const baris = POS.filter((p) => b.nominal[p] > 0);
  return renderToBuffer(
    <Document title={`Kuitansi ${b.no_kuitansi}`}>
      <Page size="A5" orientation="landscape" style={[st.page, { paddingVertical: 26, paddingHorizontal: 34, fontSize: 9.5 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderBottomColor: o.color, paddingBottom: 8, marginBottom: 8 }}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          {o.logo && <Image src={o.logo} style={{ width: 36, height: 36, marginRight: 10 }} />}
          <View style={{ flex: 1 }}>
            <Text style={[st.bold, { fontSize: 13 }]}>{aman(o.school)}</Text>
            <Text>Kuitansi Pembayaran PMB {labelTahun(b.tahun)}</Text>
          </View>
          <View>
            <Text style={st.bold}>{b.no_kuitansi}</Text>
            <Text>{formatTanggal(b.tanggal)}</Text>
          </View>
        </View>
        {b.status === "Batal" && <Text style={[st.bold, { color: "#b91c1c", fontSize: 12 }]}>DIBATALKAN{b.alasan_batal ? `: ${aman(b.alasan_batal)}` : ""}</Text>}
        <Text>
          Diterima dari orang tua / wali: <Text style={st.bold}>{aman(b.nama)}</Text>
          {m ? ` (${NAMA_KATEGORI[m.kategori]})` : ""}
        </Text>
        <View style={{ marginVertical: 6, flexDirection: "row", flexWrap: "wrap" }}>
          {baris.map((p) => (
            <View key={p} style={{ width: "50%", paddingRight: 20 }}>
              <View style={[st.baris, { borderBottomWidth: 0.5, borderBottomColor: "#ccc" }]}>
                <Text>{NAMA_POS[p]}</Text>
                <Text>{rupiah(b.nominal[p])}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={{ backgroundColor: "#f1f5f3", padding: 7 }}>
          <Text style={[st.bold, { fontSize: 12 }]}>Jumlah: {rupiah(b.total)}</Text>
          <Text>{terbilang(b.total)}</Text>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
          <View>
            <Text>Cara bayar: {b.metode}</Text>
            <Text style={st.bold}>{o.sisa > 0 ? `Sisa tagihan: ${rupiah(o.sisa)}` : "LUNAS"}</Text>
          </View>
        </View>
      </Page>
    </Document>,
  );
}
