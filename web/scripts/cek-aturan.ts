/** Cek mesin aturan PMB terhadap kasus nyata dari catatan yayasan: npx tsx scripts/cek-aturan.ts */
import { bagiPembayaran, hitungTagihan, NOL, periksaAturan, salinAturan, terbilang, terapkanPotongan, zAturan, zDokumen, type Kategori, type Nominal } from "../src/lib/pmb/aturan";
import { ATURAN_BAWAAN as A, DOKUMEN_BAWAAN } from "../src/lib/pmb/bawaan";

let gagal = 0;
const cek = (nama: string, dapat: unknown, harus: unknown) => {
  const ok = JSON.stringify(dapat) === JSON.stringify(harus);
  if (!ok) gagal++;
  console.log(`${ok ? "ok   " : "GAGAL"} ${nama}${ok ? "" : `: dapat ${JSON.stringify(dapat)}, harus ${JSON.stringify(harus)}`}`);
};
const h = (kategori: Kategori, tanggal: string, cara: "tunai" | "cicil", o: { keringanan?: string; kuotaPenuh?: boolean } = {}) => hitungTagihan(A, { kategori, tanggal, cara, ...o });

zAturan.parse(A);
zDokumen.parse(DOKUMEN_BAWAAN);
const a = h("TK_BARU", "2026-02-10", "tunai");
cek("TK Gel I tunai: pangkal 0, total 4.250.000", [a.nominal.pangkal, a.total], [0, 4_250_000]);
cek("TK Gel I cicil: total 4.750.000", h("TK_BARU", "2026-02-10", "cicil").total, 4_750_000);
cek("TK Gel II tunai: 4.600.000 + formulir", h("TK_BARU", "2026-05-10", "tunai").total, 4_750_000);
cek("KB Gel I tunai: 4.050.000", h("KB_BARU", "2026-01-01", "tunai").total, 4_050_000);
const j = h("KB_BARU", "2026-07-05", "tunai");
cek("KB Juli 10%: pangkal 510.000, total 4.560.000", [j.nominal.pangkal, j.total], [510_000, 4_560_000]);
cek("KB Juli cicil: tanpa potongan", h("KB_BARU", "2026-07-05", "cicil").potongan, 0);
const ka = h("KB_ALUMNI", "2026-02-10", "tunai");
cek("KB alumni: gedung 112.500, total 2.787.500", [ka.nominal.gedung, ka.total], [112_500, 2_787_500]);
cek("Toddler Gel I: total 2.360.000", h("TODDLER", "2026-02-10", "tunai").total, 2_360_000);
cek("TK alumni sesuai docs: 3.600.000 + formulir", h("TK_ALUMNI", "2026-02-10", "tunai").total, 3_675_000);
cek("Tanggal 31 Maret di luar gelombang", h("TK_BARU", "2026-03-31", "tunai").gelombang, "");
cek("Daftar ulang: TK, KB, Toddler", (["DU_TK", "DU_KB", "DU_TODDLER"] as const).map((k) => h(k, "2026-05-10", "tunai").total), [1_575_000, 1_475_000, 985_000]);
// Tahun 2025/2026
const lalu = (o: Partial<Nominal>) => ({ ...NOL, ...o });
cek("2025 KB Juli 10%: pangkal 525.000", terapkanPotongan(lalu({ formulir: 150_000, pangkal: 1_000_000, gedung: 1_225_000, seragam: 700_000, paket: 450_000, pengembangan: 600_000, spp: 375_000, adm: 400_000 }), { tipe: "persen", nilai: 10 }).nominal.pangkal, 525_000);
cek("2025 KB alumni kuota penuh 5%: gedung 456.000", terapkanPotongan(lalu({ gedung: 612_500, seragam: 700_000, paket: 450_000, pengembangan: 600_000, spp: 375_000, adm: 400_000 }), { tipe: "persen", nilai: 5 }).nominal.gedung, 456_000);
cek("2025 Toddler 10%: gedung 965.000", terapkanPotongan(lalu({ gedung: 1_225_000, seragam: 400_000, paket: 300_000, pengembangan: 300_000, spp: 375_000 }), { tipe: "persen", nilai: 10 }).nominal.gedung, 965_000);
// Keringanan
cek("Yatim gratis", h("TK_BARU", "2026-02-10", "tunai", { keringanan: "YATIM" }).total, 0);
cek("Keluarga pengurus: seragam + paket + SPP", h("KB_BARU", "2026-02-10", "tunai", { keringanan: "PENGURUS" }).total, 1_675_000);
cek("Lingkungan: bebas pangkal", h("TK_BARU", "2026-07-10", "cicil", { keringanan: "LINGKUNGAN" }).total, 4_250_000);
cek("Kuota penuh 5%", h("TK_BARU", "2026-07-10", "tunai", { kuotaPenuh: true }).potongan, 255_000);
// Pembayaran
const b1 = bagiPembayaran(A, a.nominal, NOL, 2_000_000);
cek("Cicilan 1 melunasi formulir, seragam, paket, SPP dulu", [b1.formulir, b1.seragam, b1.paket, b1.spp, b1.gedung], [150_000, 800_000, 590_000, 385_000, 75_000]);
// Salin tahun
cek("Salin tahun menggeser tanggal", salinAturan(A, 1).gelombang[0].mulai, "2027-01-01");
cek("Terbilang", [terbilang(3_287_500), terbilang(1_111_000), terbilang(100_000)], ["Tiga juta dua ratus delapan puluh tujuh ribu lima ratus rupiah", "Satu juta seratus sebelas ribu rupiah", "Seratus ribu rupiah"]);
// Tombol "Tambah gelombang" membuat gelombang tanpa tanggal: pengecekan tidak boleh crash.
const kosong = structuredClone(A);
kosong.gelombang.push({ ...structuredClone(A.gelombang[0]), nama: "Gelombang baru", mulai: "", selesai: "" });
cek("Gelombang tanpa tanggal diberi peringatan", periksaAturan(kosong).filter((x) => x.startsWith("Gelombang baru")), ["Gelombang baru: tanggal mulai dan selesai belum diisi."]);
console.log("\nPeringatan aturan bawaan:\n- " + periksaAturan(A).join("\n- "));
if (gagal) process.exit(1);
