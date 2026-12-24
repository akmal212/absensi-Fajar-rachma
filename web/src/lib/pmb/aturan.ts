/**
 * Mesin aturan PMB: tarif, gelombang, potongan, keringanan per tahun ajaran.
 * Fungsi murni tanpa akses server, dipakai form (pratinjau) dan server (hitung ulang).
 */
import { z } from "zod";

export const POS = ["formulir", "pangkal", "gedung", "seragam", "paket", "pengembangan", "spp", "adm"] as const;
export type Pos = (typeof POS)[number];
/** Pos yang dikelola sebagai kas PMB. SPP Juli & administrasi hanya titipan yang disetor ke bendahara. */
export const POS_KAS: Pos[] = ["formulir", "pangkal", "gedung", "seragam", "paket", "pengembangan"];
export const POS_TITIPAN: Pos[] = ["spp", "adm"];
export const NAMA_POS: Record<Pos | "lain", string> = {
  formulir: "Formulir",
  pangkal: "Pangkal",
  gedung: "Gedung",
  seragam: "Seragam",
  paket: "Paket",
  pengembangan: "Pengembangan",
  spp: "SPP Juli",
  adm: "Administrasi",
  lain: "Tanpa rincian",
};

export const KATEGORI = ["TK_BARU", "TK_ALUMNI", "KB_BARU", "KB_ALUMNI", "TODDLER", "DU_TK", "DU_KB", "DU_TODDLER"] as const;
export type Kategori = (typeof KATEGORI)[number];
export const NAMA_KATEGORI: Record<Kategori, string> = {
  TK_BARU: "TK baru",
  TK_ALUMNI: "TK alumni KB FR",
  KB_BARU: "KB baru",
  KB_ALUMNI: "KB alumni Toddler",
  TODDLER: "Toddler baru",
  DU_TK: "Daftar ulang TK",
  DU_KB: "Daftar ulang KB",
  DU_TODDLER: "Daftar ulang Toddler",
};
export const DAFTAR_ULANG: Kategori[] = ["DU_TK", "DU_KB", "DU_TODDLER"];
/** Murid tahun lalu yang bisa dilanjutkan ke kategori ini. */
export const ASAL_KATEGORI: Partial<Record<Kategori, Kategori[]>> = {
  TK_ALUMNI: ["KB_BARU", "KB_ALUMNI", "DU_KB"],
  KB_ALUMNI: ["TODDLER", "DU_TODDLER"],
  DU_TK: ["TK_BARU", "TK_ALUMNI"],
  DU_KB: ["KB_BARU", "KB_ALUMNI"],
  DU_TODDLER: ["TODDLER"],
};

export type Nominal = Record<Pos, number>;
export const NOL: Nominal = { formulir: 0, pangkal: 0, gedung: 0, seragam: 0, paket: 0, pengembangan: 0, spp: 0, adm: 0 };
export const jumlah = (n: Nominal, pos: readonly Pos[] = POS) => pos.reduce((a, p) => a + (n[p] || 0), 0);

const rp = z.number().int().min(0).max(1_000_000_000);
export const zNominal = z.object({ formulir: rp, pangkal: rp, gedung: rp, seragam: rp, paket: rp, pengembangan: rp, spp: rp, adm: rp });
const zPotongan = z.object({ tipe: z.enum(["rp", "persen"]), nilai: z.number().min(0).max(100_000_000) }).refine((p) => p.tipe === "rp" || p.nilai <= 100, "Persen maksimal 100");
export type Potongan = z.infer<typeof zPotongan>;
const zPos = z.enum(POS);
const teks = z.string().max(6000);
const zTanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal belum diisi");

export const zAturan = z.object({
  versi: z.literal(1),
  kategori: z.record(z.enum(KATEGORI), z.object({ tarif: zNominal, syarat: teks, kuota: z.number().int().min(0).max(1000) })),
  gelombang: z
    .array(
      z.object({
        nama: z.string().min(1, "Nama gelombang wajib diisi").max(60),
        mulai: zTanggal,
        selesai: zTanggal,
        potongan: z.record(z.enum(KATEGORI), z.object({ tunai: zPotongan, cicil: zPotongan })),
      }),
    )
    .max(8),
  kuotaPenuhPersen: z.number().min(0).max(100),
  keringanan: z
    .array(z.object({ kode: z.string().min(1).max(20), nama: z.string().min(1, "Nama keringanan wajib diisi").max(80), bebas: z.array(zPos), persenTunai: z.number().min(0).max(100), catatan: z.string().max(400) }))
    .max(20),
  cicilan: z.object({ maks: z.number().int().min(1).max(12), tahap: z.array(z.array(zPos)).max(6) }),
  rincianSpp: z.array(z.object({ nama: z.string().max(60), tk: rp, kb: rp, toddler: rp })).max(15),
});
export type Aturan = z.infer<typeof zAturan>;

export const zDokumen = z.object({
  penanggungJawab: z.string().max(200),
  sekretariat: z.string().max(200),
  tanggalSurat: z.string().max(80),
  peraturan: teks,
  suratTk: teks,
  suratKb: teks,
  suratToddler: teks,
  sistemTambahan: teks,
  keringanan: teks,
  seragam: teks,
  paket: teks,
  tambahan: teks,
});
export type Dokumen = z.infer<typeof zDokumen>;

/* ---------------- Tahun ajaran ---------------- */

export const TAHUN_RE = /^(\d{4})-(\d{4})$/;
export const tahunSah = (t: string | undefined): t is string => {
  const m = TAHUN_RE.exec(t ?? "");
  return Boolean(m && +m[2] === +m[1] + 1 && +m[1] >= 2000 && +m[1] < 2100);
};
export const geserTahun = (t: string, n: number) => {
  const a = +t.slice(0, 4) + n;
  return `${a}-${a + 1}`;
};
export const labelTahun = (t: string) => t.replace("-", "/");
/** PMB tahun ajaran N/N+1 dibuka sejak Januari tahun N. */
export const tahunBerjalan = (tanggal: string) => `${tanggal.slice(0, 4)}-${+tanggal.slice(0, 4) + 1}`;

function geserTanggal(d: string, n: number) {
  const [y, m, h] = d.split("-").map(Number);
  const akhir = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
  // Akhir Februari tetap akhir Februari walau tahun kabisat.
  const akhirLama = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const hari = m === 2 && h === akhirLama ? akhir : Math.min(h, akhir);
  return `${y + n}-${String(m).padStart(2, "0")}-${String(hari).padStart(2, "0")}`;
}

/** Salin aturan ke tahun lain: nominal tetap, tanggal gelombang bergeser. */
export function salinAturan(a: Aturan, selisih: number): Aturan {
  const b = structuredClone(a);
  for (const g of b.gelombang) {
    g.mulai = geserTanggal(g.mulai, selisih);
    g.selesai = geserTanggal(g.selesai, selisih);
  }
  return b;
}

/** Ganti penanda di teks dokumen: {{tahun}}, {{tahun_lalu}}, {{juli}}. */
export function isiPenanda(s: string, tahun: string) {
  return s
    .replaceAll("{{tahun}}", labelTahun(tahun))
    .replaceAll("{{tahun_lalu}}", labelTahun(geserTahun(tahun, -1)))
    .replaceAll("{{tahun_awal}}", tahun.slice(0, 4));
}

/* ---------------- Hitung tagihan ---------------- */

/** Potongan mengurangi uang pangkal dulu, lalu gedung, dan seterusnya. Formulir tidak pernah dipotong. */
const URUT_POTONG: Pos[] = ["pangkal", "gedung", "pengembangan", "paket", "seragam", "adm", "spp"];

export const cariGelombang = (a: Aturan, tanggal: string) => a.gelombang.find((g) => tanggal >= g.mulai && tanggal <= g.selesai) ?? null;

export type HasilTagihan = { nominal: Nominal; total: number; potongan: number; gelombang: string; penjelasan: string[] };

const fmt = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export function terapkanPotongan(n: Nominal, p: Potongan): { nominal: Nominal; dipotong: number } {
  const out = { ...n };
  const dasar = jumlah(n) - n.formulir;
  let sisa = Math.min(dasar, p.tipe === "rp" ? p.nilai : Math.round((dasar * p.nilai) / 100));
  for (const pos of URUT_POTONG) {
    if (sisa <= 0) break;
    const ambil = Math.min(out[pos], sisa);
    out[pos] -= ambil;
    sisa -= ambil;
    // Hasil persen dibulatkan ke atas ke ribuan (455.625 menjadi 456.000), seperti catatan yayasan selama ini.
    if (sisa <= 0 && p.tipe === "persen") out[pos] = Math.ceil(out[pos] / 1000) * 1000;
  }
  return { nominal: out, dipotong: dasar - (jumlah(out) - out.formulir) };
}

export function hitungTagihan(a: Aturan, o: { kategori: Kategori; tanggal: string; cara: "tunai" | "cicil"; keringanan?: string; kuotaPenuh?: boolean }): HasilTagihan {
  const tarif = { ...NOL, ...a.kategori[o.kategori]?.tarif };
  const penjelasan = [`Tarif ${NAMA_KATEGORI[o.kategori]}: ${fmt(jumlah(tarif) - tarif.formulir)}${tarif.formulir ? ` + formulir ${fmt(tarif.formulir)}` : ""}`];
  const awal = jumlah(tarif);
  const g = DAFTAR_ULANG.includes(o.kategori) ? null : cariGelombang(a, o.tanggal);
  let nominal: Nominal = tarif;

  const k = o.keringanan ? a.keringanan.find((x) => x.kode === o.keringanan) : undefined;
  if (k) {
    // Keringanan menggantikan potongan gelombang, tidak digabung.
    nominal = { ...tarif };
    for (const p of k.bebas) nominal[p] = 0;
    penjelasan.push(`${k.nama}: bebas ${k.bebas.map((p) => NAMA_POS[p].toLowerCase()).join(", ") || "-"}`);
    if (k.persenTunai && o.cara === "tunai") {
      const r = terapkanPotongan(nominal, { tipe: "persen", nilai: k.persenTunai });
      nominal = r.nominal;
      penjelasan.push(`Diskon ${k.persenTunai}% karena lunas: -${fmt(r.dipotong)}`);
    }
  } else if (g) {
    let p = g.potongan[o.kategori]?.[o.cara];
    if (p && p.nilai > 0) {
      if (o.kuotaPenuh && p.tipe === "persen") p = { tipe: "persen", nilai: Math.min(p.nilai, a.kuotaPenuhPersen) };
      const r = terapkanPotongan(tarif, p);
      nominal = r.nominal;
      penjelasan.push(`${g.nama}, ${o.cara === "tunai" ? "tunai" : "dicicil"}: -${p.tipe === "persen" ? `${p.nilai}% = ` : ""}${fmt(r.dipotong)}`);
    } else penjelasan.push(`${g.nama}: tidak ada potongan`);
  } else if (!DAFTAR_ULANG.includes(o.kategori)) penjelasan.push("Tanggal ini di luar semua gelombang, jadi tanpa potongan");

  const total = jumlah(nominal);
  return { nominal, total, potongan: awal - total, gelombang: g?.nama ?? "", penjelasan };
}

/** Bagi uang yang dibayar ke pos yang belum lunas, mengikuti urutan tahap cicilan. */
export function bagiPembayaran(a: Aturan | null, tagihan: Nominal, sudah: Nominal, uang: number): Nominal {
  const urut = [...new Set<Pos>(["formulir", ...(a?.cicilan.tahap.flat() ?? []), "seragam", "paket", "spp", ...POS])];
  const out = { ...NOL };
  let sisa = uang;
  for (const p of urut) {
    const x = Math.min(sisa, Math.max(0, tagihan[p] - sudah[p]));
    out[p] = x;
    sisa -= x;
  }
  return out;
}

/** Hal yang perlu dicek yayasan sebelum aturan diaktifkan. */
export function periksaAturan(a: Aturan): string[] {
  const out: string[] = [];
  // Gelombang yang tanggalnya belum lengkap (baru ditambah / dikosongkan) tidak ikut dicek celahnya.
  for (const x of a.gelombang) if (!x.mulai || !x.selesai) out.push(`${x.nama}: tanggal mulai dan selesai belum diisi.`);
  const g = a.gelombang.filter((x) => x.mulai && x.selesai).sort((x, y) => x.mulai.localeCompare(y.mulai));
  g.forEach((x, i) => {
    if (x.mulai > x.selesai) out.push(`${x.nama}: tanggal mulai setelah tanggal selesai.`);
    const y = g[i + 1];
    if (!y) return;
    const besok = new Date(Date.parse(x.selesai) + 86_400_000).toISOString().slice(0, 10);
    if (y.mulai <= x.selesai) out.push(`${x.nama} dan ${y.nama} tanggalnya bertumpuk.`);
    else if (y.mulai > besok) out.push(`Ada celah antara ${x.nama} dan ${y.nama} (mulai ${besok}). Pendaftar di celah itu tidak mendapat potongan.`);
  });
  if (!a.gelombang.length) out.push("Belum ada gelombang pendaftaran.");
  for (const k of KATEGORI) if (!DAFTAR_ULANG.includes(k) && !jumlah(a.kategori[k].tarif)) out.push(`Tarif ${NAMA_KATEGORI[k]} masih nol.`);
  const spp = { tk: 0, kb: 0, toddler: 0 };
  for (const r of a.rincianSpp) for (const u of ["tk", "kb", "toddler"] as const) spp[u] += r[u];
  const cocok: [keyof typeof spp, Kategori[]][] = [
    ["tk", ["TK_BARU", "TK_ALUMNI", "DU_TK"]],
    ["kb", ["KB_BARU", "KB_ALUMNI", "DU_KB"]],
    ["toddler", ["TODDLER", "DU_TODDLER"]],
  ];
  for (const [u, ks] of cocok) for (const k of ks) if (spp[u] && spp[u] !== a.kategori[k].tarif.spp) out.push(`SPP ${NAMA_KATEGORI[k]} (${fmt(a.kategori[k].tarif.spp)}) berbeda dari rincian SPP (${fmt(spp[u])}).`);
  return out;
}

/* ---------------- Terbilang ---------------- */

const SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
export function terbilang(n: number): string {
  n = Math.floor(Math.abs(n));
  const f = (x: number): string => {
    if (x < 12) return SATUAN[x];
    if (x < 20) return `${f(x - 10)} belas`;
    if (x < 100) return `${f(Math.floor(x / 10))} puluh ${f(x % 10)}`;
    if (x < 200) return `seratus ${f(x - 100)}`;
    if (x < 1000) return `${f(Math.floor(x / 100))} ratus ${f(x % 100)}`;
    if (x < 2000) return `seribu ${f(x - 1000)}`;
    if (x < 1e6) return `${f(Math.floor(x / 1000))} ribu ${f(x % 1000)}`;
    if (x < 1e9) return `${f(Math.floor(x / 1e6))} juta ${f(x % 1e6)}`;
    return `${f(Math.floor(x / 1e9))} miliar ${f(x % 1e9)}`;
  };
  const s = (n === 0 ? "nol" : f(n)).replace(/\s+/g, " ").trim();
  return `${s[0].toUpperCase()}${s.slice(1)} rupiah`;
}
