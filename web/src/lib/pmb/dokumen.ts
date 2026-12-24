/** Satu model dokumen PMB, dipakai pratinjau web, PDF, dan Word supaya isinya selalu sama. */
import { cariGelombang, hitungTagihan, isiPenanda, jumlah, labelTahun, NAMA_KATEGORI, terbilang, type Aturan, type Dokumen, type Kategori, type Nominal } from "./aturan";

export type Blok =
  | { t: "judul"; baris: string[] }
  | { t: "sub"; teks: string }
  | { t: "p"; teks: string }
  | { t: "li"; teks: string }
  | { t: "rincian"; baris: [string, number][] }
  | { t: "tabel"; kepala: string[]; baris: string[][]; lebar: number[] }
  | { t: "ttd"; kiri: string[]; kanan: string[] }
  | { t: "potong" }
  | { t: "halaman" };

export const BAGIAN = { semua: "Lengkap", brosur: "Brosur orang tua", "daftar-ulang": "Surat daftar ulang", pembayaran: "Sistem pembayaran & potongan" } as const;
export type Bagian = keyof typeof BAGIAN;

const rp = (n: number) => `Rp\u00a0${n.toLocaleString("id-ID")}`; // spasi tak terputus
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const tgl = (d: string) => `${+d.slice(8)} ${BULAN[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

/** Teks bebas menjadi blok: baris "- " jadi poin, baris diakhiri ":" pendek jadi subjudul. */
export function teksKeBlok(s: string, tahun: string): Blok[] {
  return isiPenanda(s, tahun)
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => (/^[-*•]\s+/.test(x) ? { t: "li", teks: x.replace(/^[-*•]\s+/, "") } : x.endsWith(":") && x.length < 40 ? { t: "sub", teks: x } : { t: "p", teks: x }));
}

const ringkas = (n: Nominal, a: number): [string, number][] =>
  (
    [
      [n.pangkal && n.gedung ? "Uang pangkal & gedung" : n.pangkal ? "Uang pangkal" : "Uang gedung", n.pangkal + n.gedung],
      ["Uang seragam", n.seragam],
      ["Uang paket & media belajar", n.paket],
      [`SPP bulan Juli ${a}`, n.spp],
      [n.adm ? "Uang adm & pengembangan" : "Uang pengembangan", n.adm + n.pengembangan],
    ] as [string, number][]
  ).filter(([, v]) => v > 0);

const rinci = (n: Nominal, a: number): [string, number][] =>
  (
    [
      ["Uang pangkal", n.pangkal],
      ["Uang gedung", n.gedung],
      ["Uang seragam", n.seragam],
      ["Uang paket", n.paket],
      [`SPP bulan Juli ${a}`, n.spp],
      ["Uang administrasi", n.adm],
      ["Pengembangan", n.pengembangan],
    ] as [string, number][]
  ).filter(([, v]) => v > 0);

const BROSUR: [Kategori, string[]][] = [
  ["TK_BARU", ["TK FAJAR RACHMA"]],
  ["TK_ALUMNI", ["TK FAJAR RACHMA", "Dari KB FR"]],
  ["KB_BARU", ["KELOMPOK BERMAIN (KB)", "FAJAR RACHMA SEMARANG"]],
  ["TODDLER", ["TODDLER FAJAR RACHMA"]],
  ["KB_ALUMNI", ["KELOMPOK BERMAIN (KB)", "DARI TODDLER FAJAR RACHMA SEMARANG"]],
];

export function susunDokumen(tahun: string, a: Aturan, d: Dokumen, bagian: Bagian = "semua"): Blok[] {
  const th = labelTahun(tahun);
  const awal = +tahun.slice(0, 4);
  const T = (s: string) => teksKeBlok(s, tahun);
  const out: Blok[] = [];
  const halaman = () => out.length && out.push({ t: "halaman" });
  const ada = (b: Bagian) => bagian === "semua" || bagian === b;

  if (bagian === "semua") {
    const k = a.kategori;
    out.push({ t: "judul", baris: ["Penerimaan Murid Baru", "Yayasan Fajar Rachma Semarang", `Tahun Ajaran ${th}`] });
    if (d.penanggungJawab) out.push({ t: "p", teks: `Penanggung jawab: ${d.penanggungJawab}` });
    if (d.sekretariat) out.push({ t: "p", teks: `Kesekretariatan dan bendahara PMB: ${d.sekretariat}` });
    out.push({
      t: "tabel",
      kepala: ["Jenjang", "Kuota", "Harga formulir"],
      lebar: [50, 20, 30],
      baris: (["TK_BARU", "TK_ALUMNI", "KB_BARU", "KB_ALUMNI", "TODDLER"] as Kategori[]).map((x) => [NAMA_KATEGORI[x], k[x].kuota ? `± ${k[x].kuota} anak` : "-", k[x].tarif.formulir ? rp(k[x].tarif.formulir) : "Gratis"]),
    });
    out.push({ t: "sub", teks: "Peraturan pelaksana:" }, ...T(d.peraturan));
    out.push({ t: "ttd", kiri: [], kanan: [d.tanggalSurat || "Semarang,", "YFR"] });
  }

  if (ada("brosur"))
    for (const [kat, nama] of BROSUR) {
      const x = a.kategori[kat];
      halaman();
      out.push({ t: "judul", baris: ["PENERIMAAN MURID BARU", ...nama, `TAHUN AJARAN ${th}`] });
      out.push({ t: "sub", teks: "Rincian pembayaran murid baru:" }, { t: "rincian", baris: ringkas(x.tarif, awal) });
      if (x.syarat) out.push({ t: "sub", teks: "Syarat pendaftaran:" }, ...T(x.syarat));
    }

  if (ada("daftar-ulang"))
    for (const [kat, unit, isi, kelas] of [
      ["DU_TK", "TK", d.suratTk, "TK B"],
      ["DU_KB", "KB", d.suratKb, "KB"],
      ["DU_TODDLER", "Toddler", d.suratToddler, "Toddler"],
    ] as [Kategori, string, string, string][]) {
      const n = a.kategori[kat].tarif;
      halaman();
      out.push({ t: "p", teks: "No    :" }, { t: "p", teks: "Hal   : Pemberitahuan" }, { t: "p", teks: `Kepada Yth. Orang tua / Wali murid ${unit} Fajar Rachma Semarang, di tempat` });
      const rincian: Blok = {
        t: "rincian",
        baris: (
          [
            ["Dana pengembangan", n.pengembangan],
            ["Uang paket & media belajar", n.paket],
            ...(["formulir", "pangkal", "gedung", "seragam", "adm"] as const).map((p) => [`Uang ${p}`, n[p]]),
            [`Uang SPP bulan Juli ${awal}`, n.spp],
          ] as [string, number][]
        ).filter(([, v]) => v > 0),
      };
      const [atas, bawah] = isi.includes("[RINCIAN]") ? isi.split("[RINCIAN]") : [isi, ""];
      out.push(...T(atas), rincian, ...T(bawah));
      out.push({ t: "ttd", kiri: ["Mengetahui", "Ketua YFR"], kanan: ["Semarang,", `Kepala Sekolah ${unit} FR`] }, { t: "potong" });
      out.push({ t: "sub", teks: `Tanda Terima Daftar Ulang ${unit} Fajar Rachma` });
      for (const f of ["Nama anak", "Tempat, tgl lahir", "Nama orang tua / wali", "No HP / WA"]) out.push({ t: "p", teks: `${f}: ........................................................................` });
      out.push({ t: "p", teks: `Menyatakan mendaftar ulang anak saya di ${kelas} Fajar Rachma dan sanggup menaati peraturan yang berlaku di sekolah.` });
      out.push({ t: "ttd", kiri: [], kanan: ["Semarang,", "Orang tua / wali murid"] });
    }

  if (ada("pembayaran")) {
    halaman();
    out.push({ t: "judul", baris: [`SISTEM PEMBAYARAN PMB ${th}`] });
    for (const g of a.gelombang) {
      out.push({ t: "sub", teks: `${g.nama} (${tgl(g.mulai)} - ${tgl(g.selesai)})` });
      const sel = (kat: Kategori, cara: "tunai" | "cicil") => {
        // Dihitung mesin yang sama dengan tagihan murid, jadi tidak mungkin berbeda.
        const h = hitungTagihan({ ...a, gelombang: [g] }, { kategori: kat, tanggal: cariGelombang({ ...a, gelombang: [g] }, g.mulai) ? g.mulai : g.selesai, cara });
        const p = g.potongan[kat][cara];
        return p.nilai ? `${rp(h.total - h.nominal.formulir)} (potongan ${p.tipe === "persen" ? `${p.nilai}%` : rp(p.nilai)})` : `${rp(h.total - h.nominal.formulir)}`;
      };
      out.push({
        t: "tabel",
        kepala: ["Jenjang", "Tarif", "Tunai", "Dicicil"],
        lebar: [22, 18, 30, 30],
        baris: BROSUR.map(([kat]) => [NAMA_KATEGORI[kat], rp(jumlah(a.kategori[kat].tarif) - a.kategori[kat].tarif.formulir), sel(kat, "tunai"), sel(kat, "cicil")]),
      });
    }
    if (a.kuotaPenuhPersen) out.push({ t: "li", teks: `Apabila kuota sudah terpenuhi, potongan persen hanya ${a.kuotaPenuhPersen}% bagi yang membayar tunai.` });
    out.push(...T(d.sistemTambahan));
    if (a.cicilan.tahap.length) {
      const nama = { formulir: "formulir", pangkal: "uang pangkal", gedung: "uang gedung", seragam: "seragam", paket: "paket & media belajar", pengembangan: "dana pengembangan", spp: "SPP", adm: "administrasi" };
      out.push({ t: "sub", teks: "Syarat mengangsur:" }, ...a.cicilan.tahap.map((x, i): Blok => ({ t: "li", teks: `Cicilan ${i + 1}: lunas ${x.map((p) => nama[p]).join(", ")}` })));
    }
    if (a.rincianSpp.length) {
      const s = (u: "tk" | "kb" | "toddler") => a.rincianSpp.reduce((x, r) => x + r[u], 0);
      const f = (n: number) => (n ? n.toLocaleString("id-ID") : "-");
      out.push({ t: "sub", teks: "Rincian SPP:" });
      out.push({ t: "tabel", kepala: ["Rincian", "TK", "KB", "Toddler"], lebar: [40, 20, 20, 20], baris: [...a.rincianSpp.map((r) => [r.nama, f(r.tk), f(r.kb), f(r.toddler)]), ["Jumlah", f(s("tk")), f(s("kb")), f(s("toddler"))]] });
    }
    halaman();
    out.push({ t: "judul", baris: [`RINCIAN PMB ${th}`] });
    for (const [kat] of BROSUR) out.push({ t: "sub", teks: `${NAMA_KATEGORI[kat]}:` }, { t: "rincian", baris: rinci(a.kategori[kat].tarif, awal) });
    halaman();
    out.push({ t: "judul", baris: ["KERINGANAN DAN POTONGAN"] }, ...T(d.keringanan));
    const nm: Record<string, string> = { formulir: "formulir", pangkal: "uang pangkal", gedung: "uang gedung", seragam: "seragam", paket: "paket", pengembangan: "pengembangan", spp: "SPP Juli", adm: "administrasi" };
    for (const k of a.keringanan) {
      const isi = [[k.bebas.length ? `bebas ${k.bebas.length === 8 ? "semua biaya PMB" : k.bebas.map((p) => nm[p]).join(", ")}` : "", k.persenTunai ? `diskon ${k.persenTunai}% apabila pembayaran lunas` : ""].filter(Boolean).join(", "), k.catatan].filter(Boolean).join(". ");
      out.push({ t: "li", teks: `${k.nama}: ${isi}` });
    }
    if (d.seragam) out.push({ t: "judul", baris: ["SERAGAM"] }, ...T(d.seragam));
    if (d.paket) out.push({ t: "judul", baris: ["PAKET BUKU (1 TAHUN AJARAN)"] }, ...T(d.paket));
    if (d.tambahan) out.push(...T(d.tambahan));
  }
  return out;
}

export const totalRincian = (b: [string, number][]) => {
  const n = b.reduce((a, [, v]) => a + v, 0);
  return { n, teks: rp(n), terbilang: terbilang(n) };
};
