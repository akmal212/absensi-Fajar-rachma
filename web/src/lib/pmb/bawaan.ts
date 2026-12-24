/** Isi awal: aturan PMB 2026/2027 sesuai brosur. Setelah disimpan, semuanya diedit lewat web. */
import type { Aturan, Dokumen, Kategori, Nominal, Potongan } from "./aturan";

export const TAHUN_BAWAAN = "2026-2027";

const t = (formulir: number, pangkal: number, gedung: number, seragam: number, paket: number, pengembangan: number, spp: number, adm: number): Nominal => ({
  formulir,
  pangkal,
  gedung,
  seragam,
  paket,
  pengembangan,
  spp,
  adm,
});
const r = (nilai: number): Potongan => ({ tipe: "rp", nilai });
const p = (nilai: number): Potongan => ({ tipe: "persen", nilai });
const du = { DU_TK: { tunai: r(0), cicil: r(0) }, DU_KB: { tunai: r(0), cicil: r(0) }, DU_TODDLER: { tunai: r(0), cicil: r(0) } };
const semua = (tunai: Potongan, cicil: Potongan) => ({
  TK_BARU: { tunai, cicil },
  TK_ALUMNI: { tunai, cicil },
  KB_BARU: { tunai, cicil },
  KB_ALUMNI: { tunai, cicil },
  TODDLER: { tunai, cicil },
  ...du,
});

const berkas = "- Mengisi dan menyerahkan formulir dan surat pernyataan pada sekolah\n- SPP tidak termasuk iuran komite";
const syaratTk = `- Usia cukup (minimal 4 tahun)\n- Melampirkan fotokopi akte kelahiran dan kartu keluarga\n${berkas}`;
const syarat: Record<Kategori, string> = {
  TK_BARU: syaratTk,
  TK_ALUMNI: syaratTk,
  KB_BARU: `- Usia minimal 3 tahun s/d 4 tahun\n- Melampirkan fotokopi akte kelahiran, kartu keluarga dan KIA\n${berkas}`,
  KB_ALUMNI: `- Usia 3 tahun - 4 tahun\n- Melampirkan fotokopi akte kelahiran, kartu keluarga dan KIA\n${berkas}`,
  TODDLER: `- Usia 2,5 tahun - 3 tahun\n- Melampirkan fotokopi akte kelahiran, kartu keluarga dan KIA\n${berkas}`,
  DU_TK: "",
  DU_KB: "",
  DU_TODDLER: "",
};
const k = (kode: Kategori, tarif: Nominal, kuota = 0) => ({ tarif, syarat: syarat[kode], kuota });

export const ATURAN_BAWAAN: Aturan = {
  versi: 1,
  kategori: {
    TK_BARU: k("TK_BARU", t(150_000, 1_000_000, 1_225_000, 800_000, 590_000, 600_000, 385_000, 500_000), 30),
    TK_ALUMNI: k("TK_ALUMNI", t(75_000, 0, 1_225_000, 800_000, 590_000, 600_000, 385_000, 500_000)),
    KB_BARU: k("KB_BARU", t(150_000, 1_000_000, 1_225_000, 800_000, 490_000, 600_000, 385_000, 400_000), 20),
    KB_ALUMNI: k("KB_ALUMNI", t(0, 0, 612_500, 800_000, 490_000, 600_000, 385_000, 400_000)),
    TODDLER: k("TODDLER", t(150_000, 0, 1_225_000, 500_000, 300_000, 300_000, 385_000, 0), 5),
    DU_TK: k("DU_TK", t(0, 0, 0, 0, 590_000, 600_000, 385_000, 0)),
    DU_KB: k("DU_KB", t(0, 0, 0, 0, 490_000, 600_000, 385_000, 0)),
    DU_TODDLER: k("DU_TODDLER", t(0, 0, 0, 0, 300_000, 300_000, 385_000, 0)),
  },
  gelombang: [
    {
      nama: "Gelombang I",
      mulai: "2026-01-01",
      selesai: "2026-03-30",
      potongan: { ...semua(r(500_000), r(500_000)), TK_BARU: { tunai: r(1_000_000), cicil: r(500_000) }, KB_BARU: { tunai: r(1_000_000), cicil: r(500_000) } },
    },
    { nama: "Gelombang II", mulai: "2026-04-01", selesai: "2026-06-30", potongan: semua(r(500_000), r(500_000)) },
    { nama: "Pendaftar bulan Juli", mulai: "2026-07-01", selesai: "2026-07-31", potongan: semua(p(10), r(0)) },
  ],
  kuotaPenuhPersen: 5,
  keringanan: [
    { kode: "YATIM", nama: "Yatim / duafa", bebas: ["formulir", "pangkal", "gedung", "seragam", "paket", "pengembangan", "spp", "adm"], persenTunai: 0, catatan: "Gratis PMB dan SPP, dibiayai yayasan. Domisili sekitar sekolah atau satu kelurahan/kecamatan." },
    { kode: "GURU", nama: "Anak guru / karyawan", bebas: ["formulir", "pangkal"], persenTunai: 15, catatan: "SPP diskon 30% per bulan dari SPP murni." },
    { kode: "PENGURUS", nama: "Keluarga pengurus yayasan", bebas: ["formulir", "pangkal", "gedung", "pengembangan", "adm"], persenTunai: 0, catatan: "Hanya membayar SPP, uang paket dan uang seragam." },
    { kode: "LINGKUNGAN", nama: "Lingkungan sekolah", bebas: ["pangkal"], persenTunai: 0, catatan: "SPP bulanan tidak ada keringanan." },
    { kode: "KEMBAR", nama: "Anak kembar", bebas: [], persenTunai: 0, catatan: "SPP diskon 5% per anak tiap bulan." },
    { kode: "SAUDARA", nama: "Kakak adik setahun ajaran", bebas: [], persenTunai: 0, catatan: "SPP kakak diskon 10% per bulan." },
  ],
  cicilan: { maks: 2, tahap: [["seragam", "paket", "spp"], ["gedung", "pangkal", "pengembangan", "adm"]] },
  rincianSpp: [
    { nama: "SPP murni", tk: 332_000, kb: 377_000, toddler: 377_000 },
    { nama: "Uang kesehatan", tk: 3_000, kb: 3_000, toddler: 3_000 },
    { nama: "Uang Lazy", tk: 25_000, kb: 0, toddler: 0 },
    { nama: "Uang komputer", tk: 20_000, kb: 0, toddler: 0 },
    { nama: "Uang majalah / kegiatan", tk: 5_000, kb: 5_000, toddler: 5_000 },
  ],
};

const surat = (kurikulum: string) =>
  `Assalamu'alaikum Warohmatullahi Wabarokatuh

Alhamdulillah atas segala rahmat yang dianugerahkan Allah SWT untuk kita semua. Sholawat dan salam untuk Nabi Muhammad SAW dan para sahabatnya, semoga kita mendapat syafa'at di hari akhir nanti. Aamiin.

Kami memberitahukan bahwa tahun ajaran {{tahun_lalu}} akan berakhir dan akan memasuki tahun ajaran {{tahun}}${kurikulum}.

Untuk itu kami sampaikan administrasi daftar ulang sebagai berikut:
[RINCIAN]
Pembayaran daftar ulang dapat diangsur 3 kali mulai bulan April s/d Juni {{tahun_awal}}, dengan minimal mengangsur Rp 500.000 dibayarkan dengan SPP tiap bulannya.

Pembayaran daftar ulang dapat diambilkan dari tabungan anak (bagi yang menabung).

Demikian pemberitahuan ini kami sampaikan, atas perhatian dan kerja samanya kami ucapkan terima kasih.

Wassalamu'alaikum Warohmatullahi Wabarokatuh`;
const merdeka = " dengan menggunakan Kurikulum Merdeka yang akan lebih banyak kegiatan belajar kontekstual, praktik dalam pembelajaran sebagai pengalaman bermakna bagi anak";

export const DOKUMEN_BAWAAN: Dokumen = {
  penanggungJawab: "Pengurus Yayasan",
  sekretariat: "",
  tanggalSurat: "Semarang,",
  peraturan: `- Pengaturan / pembentukan panitia PMB di sekolah diserahkan kepada Kepala KB / Kepala TK, disusun dan dibuat tertulis, tembusan pada YFR
- PMB {{tahun}} dibuka mulai 1 Januari - 10 Juli {{tahun_awal}}
- Tidak menerima calon murid yang mempunyai kelainan fisik / disabilitas dan anak berkebutuhan khusus. Harap panitia PMB sekolah benar-benar menyeleksi dan memperhatikan calon murid yang harus datang saat pengembalian formulir`,
  suratTk: surat(merdeka),
  suratKb: surat(merdeka),
  suratToddler: surat(""),
  sistemTambahan: `- Cicilan hanya 2 x pembayaran, dan maksimal 3 x pembayaran bagi yang mendaftar di bulan Mei {{tahun_awal}}`,
  keringanan: `Kebijaksanaan ini berlaku apabila ada pengajuan dari orang tua murid yang diajukan oleh Kepala Sekolah TK / KB kepada Ketua PMB dengan bukti tertulis, yaitu surat pengajuan yang ditandatangani orang tua murid dan kepala sekolah, kemudian di-ACC oleh Yayasan.`,
  seragam: `TK:
- 1 stel putih hijau matrus + dasi + kerudung putih
- 1 stel muslim hijau + kerudung hijau / peci
- 1 stel kotak-kotak oranye + kerudung biru / peci
- 1 stel OR + topi
KB:
- 1 stel putih hijau matrus + kerudung putih
- 1 gamis kotak oranye / stelan kotak biru + kerudung biru
- 1 stel hijau lacoste + kerudung oranye
- 1 stel baju OR + topi
Toddler:
- 1 stel putih hijau matrus
- 1 stel baju OR
- 1 stel kuning hijau`,
  paket: `TK:
- Buku cetak, 3 buku tulis, 1 buku gambar kecil, 1 buku gambar tanggung, 1 buku kotak, 1 buku halus
- 1 pensil, 1 penghapus, 1 tempat pensil, 1 pak crayon 12 warna
- 1 tas TPQ, 1 buku Qiroati, 1 buku ajar, 1 buku prestasi, 1 buku tulis TPQ (TK B), 1 buku cetak TPQ
KB & Toddler:
- 1 buku gambar besar, 2 buku gambar kecil, pensil, penghapus, tempat pensil, crayon 12 warna`,
  tambahan: "",
};
