import "server-only";
import { db, type Row } from "../db";
import { KATEGORI, NAMA_KATEGORI, NAMA_POS, NOL, POS, POS_KAS, POS_TITIPAN, tahunBerjalan, zAturan, zDokumen, type Aturan, type Dokumen, type Kategori, type Nominal, type Pos } from "../pmb/aturan";
import { nowParts } from "../time";
import { money } from "./gaji";

export type StatusTahun = "Draf" | "Aktif" | "Arsip";
export type PmbTahun = { _row: number; id: string; status: StatusTahun; aturan: Aturan; dokumen: Dokumen; diubah_oleh: string; diubah: string };
export type Murid = {
  _row: number;
  id: string;
  tahun: string;
  nama: string;
  kategori: Kategori;
  tgl_daftar: string;
  gelombang: string;
  cara_bayar: string;
  keringanan: string;
  tagihan: Nominal;
  total: number;
  alasan: string;
  catatan: string;
  status: "Aktif" | "Mundur";
  asal_id: string;
};
export type Bayar = { _row: number; id: string; no_kuitansi: string; murid_id: string; nama: string; tahun: string; tanggal: string; nominal: Nominal; total: number; metode: string; catatan: string; status: "Sah" | "Batal"; alasan_batal: string; dicatat_oleh: string };
export type PosKas = Pos | "lain";
export type Kas = { _row: number; id: string; tahun: string; tanggal: string; pos: PosKas; jenis: "Masuk" | "Keluar"; kategori: string; keterangan: string; nominal: number; nota: string; pasangan_id: string; sumber: string; dicatat_oleh: string };
export type Notulen = { _row: number; id: string; tahun: string; tanggal: string; judul: string; tempat: string; peserta: string; isi: string; keputusan: string; lampiran: string; dibuat_oleh: string; dibuat: string };

export const PINDAH = "Pindah saldo";
export const SETORAN = "Setoran bendahara";
export const KATEGORI_KAS = ["Umum", "Daftar ulang", "Penjualan seragam", "Perbaikan & sarpras", "Kegiatan", "Bonus / SHU / THR", SETORAN];

const nominalDari = (r: Row) => Object.fromEntries(POS.map((p) => [p, money(r[p])])) as Nominal;
const urutTanggal = (a: { tanggal: string; _row: number }, b: { tanggal: string; _row: number }) => a.tanggal.localeCompare(b.tanggal) || a._row - b._row;
type Opsi = { fresh?: boolean };

/** Tahun PMB, terbaru dulu. Baris dengan JSON rusak (mis. teredit di Sheet) dilewati, tidak menjatuhkan halaman. */
export async function listTahun(o: Opsi = {}): Promise<PmbTahun[]> {
  const out: PmbTahun[] = [];
  for (const r of await db.all("PmbTahun", o)) {
    if (!r.id) continue;
    try {
      out.push({ _row: r._row, id: r.id, status: (r.status || "Draf") as StatusTahun, aturan: zAturan.parse(JSON.parse(r.aturan)), dokumen: zDokumen.parse(JSON.parse(r.dokumen)), diubah_oleh: r.diubah_oleh, diubah: r.diubah });
    } catch (e) {
      console.error(`[pmb] aturan ${r.id} tidak terbaca:`, e instanceof Error ? e.message.slice(0, 200) : e);
    }
  }
  return out.sort((a, b) => b.id.localeCompare(a.id));
}
export const getTahun = async (id: string, o: Opsi = {}) => (await listTahun(o)).find((t) => t.id === id) ?? null;

export async function listMurid(f: { tahun?: string } = {}, o: Opsi = {}): Promise<Murid[]> {
  return (await db.all("PmbMurid", o))
    .filter((r) => r.id && (!f.tahun || r.tahun === f.tahun) && (KATEGORI as readonly string[]).includes(r.kategori))
    .map((r) => {
      const tagihan = nominalDari(r);
      return {
        _row: r._row,
        id: r.id,
        tahun: r.tahun,
        nama: r.nama,
        kategori: r.kategori as Kategori,
        tgl_daftar: r.tgl_daftar,
        gelombang: r.gelombang,
        cara_bayar: r.cara_bayar,
        keringanan: r.keringanan,
        tagihan,
        total: POS.reduce((a, p) => a + tagihan[p], 0),
        alasan: r.alasan,
        catatan: r.catatan,
        status: r.status === "Mundur" ? "Mundur" : "Aktif",
        asal_id: r.asal_id,
      };
    });
}

export async function listBayar(f: { tahun?: string } = {}, o: Opsi = {}): Promise<Bayar[]> {
  return (await db.all("PmbBayar", o))
    .filter((r) => r.id && (!f.tahun || r.tahun === f.tahun))
    .map((r) => {
      const nominal = nominalDari(r);
      return {
        _row: r._row,
        id: r.id,
        no_kuitansi: r.no_kuitansi,
        murid_id: r.murid_id,
        nama: r.nama,
        tahun: r.tahun,
        tanggal: r.tanggal,
        nominal,
        total: POS.reduce((a, p) => a + nominal[p], 0),
        metode: r.metode,
        catatan: r.catatan,
        status: (r.status === "Batal" ? "Batal" : "Sah") as Bayar["status"],
        alasan_batal: r.alasan_batal,
        dicatat_oleh: r.dicatat_oleh,
      };
    })
    .sort(urutTanggal);
}

export async function listKas(f: { tahun?: string } = {}, o: Opsi = {}): Promise<Kas[]> {
  return (await db.all("KasPmb", o))
    .filter((r) => r.id && (!f.tahun || r.tahun === f.tahun))
    .map((r) => ({
      _row: r._row,
      id: r.id,
      tahun: r.tahun,
      tanggal: r.tanggal,
      pos: ((POS as readonly string[]).includes(r.pos) ? r.pos : "lain") as PosKas,
      jenis: (r.jenis === "Keluar" ? "Keluar" : "Masuk") as Kas["jenis"],
      kategori: r.kategori,
      keterangan: r.keterangan,
      nominal: money(r.nominal),
      nota: r.nota,
      pasangan_id: r.pasangan_id,
      sumber: r.sumber,
      dicatat_oleh: r.dicatat_oleh,
    }))
    .sort(urutTanggal);
}

export async function listNotulen(f: { tahun?: string } = {}, o: Opsi = {}): Promise<Notulen[]> {
  return ((await db.all("Notulen", o)) as unknown as Notulen[]).filter((r) => r.id && (!f.tahun || r.tahun === f.tahun)).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

/** Total yang sudah dibayar per murid (pembayaran batal tidak dihitung). */
export function sudahBayar(bayar: Bayar[]) {
  const m = new Map<string, Nominal>();
  for (const b of bayar) {
    if (b.status !== "Sah") continue;
    const n = m.get(b.murid_id) ?? { ...NOL };
    for (const p of POS) n[p] += b.nominal[p];
    m.set(b.murid_id, n);
  }
  return m;
}

export type SaldoPos = { pos: PosKas; masuk: number; keluar: number; saldo: number };
export type Rekap = {
  tahun: string;
  perPos: SaldoPos[];
  titipan: SaldoPos[];
  masuk: number;
  keluar: number;
  saldo: number;
  murid: Record<Kategori, number>;
  jumlahMurid: number;
  tagihan: number;
  terbayar: number;
  belumLunas: number;
  perBulan: { bulan: string; masuk: number; keluar: number }[];
  /** Nominal yang tanggalnya tidak tercatat (data lama), jadi tidak ada di perBulan. */
  tanpaTanggal: { masuk: number; keluar: number };
};

/**
 * Rekap satu tahun ajaran, selalu dihitung dari transaksi. Angka utama hanya pos kas PMB;
 * SPP & administrasi adalah titipan yang disetor ke bendahara, jadi dipisah. Pindah saldo antar pos
 * memengaruhi saldo pos, tetapi bukan pemasukan/pengeluaran sungguhan.
 */
export function rekapTahun(tahun: string, murid: Murid[], bayar: Bayar[], kas: Kas[]): Rekap {
  const pos = new Map<PosKas, SaldoPos>();
  const ambil = (p: PosKas) => {
    let x = pos.get(p);
    if (!x) pos.set(p, (x = { pos: p, masuk: 0, keluar: 0, saldo: 0 }));
    return x;
  };
  for (const p of POS) ambil(p);
  const bulan = new Map<string, { masuk: number; keluar: number }>();
  const total = { masuk: 0, keluar: 0 };
  const tanpaTanggal = { masuk: 0, keluar: 0 };
  const catat = (p: PosKas, tanggal: string, arah: "masuk" | "keluar", n: number, pindah = false) => {
    if (!n) return;
    ambil(p)[arah] += n;
    if (pindah || (POS_TITIPAN as string[]).includes(p)) return;
    total[arah] += n;
    const k = /^\d{4}-\d{2}/.test(tanggal) ? tanggal.slice(0, 7) : "";
    if (!k) {
      tanpaTanggal[arah] += n;
      return;
    }
    const b = bulan.get(k) ?? { masuk: 0, keluar: 0 };
    b[arah] += n;
    bulan.set(k, b);
  };
  for (const b of bayar) if (b.tahun === tahun && b.status === "Sah") for (const p of POS) catat(p, b.tanggal, "masuk", b.nominal[p]);
  for (const k of kas) if (k.tahun === tahun) catat(k.pos, k.tanggal, k.jenis === "Masuk" ? "masuk" : "keluar", k.nominal, k.kategori === PINDAH);
  for (const x of pos.values()) x.saldo = x.masuk - x.keluar;

  const anak = murid.filter((m) => m.tahun === tahun && m.status === "Aktif");
  const lunas = sudahBayar(bayar.filter((b) => b.tahun === tahun));
  const jml = Object.fromEntries(KATEGORI.map((k) => [k, anak.filter((m) => m.kategori === k).length])) as Record<Kategori, number>;
  const terbayarAnak = (m: Murid) => POS.reduce((a, p) => a + (lunas.get(m.id)?.[p] ?? 0), 0);
  const perPos = [...POS_KAS.map((p) => ambil(p)), ...(pos.has("lain") ? [ambil("lain")] : [])];
  return {
    tahun,
    perPos,
    titipan: POS_TITIPAN.map((p) => ambil(p)),
    masuk: total.masuk,
    keluar: total.keluar,
    saldo: total.masuk - total.keluar,
    murid: jml,
    jumlahMurid: anak.length,
    tagihan: anak.reduce((a, m) => a + m.total, 0),
    terbayar: anak.reduce((a, m) => a + terbayarAnak(m), 0),
    belumLunas: anak.filter((m) => terbayarAnak(m) < m.total).length,
    perBulan: [...bulan].map(([b, v]) => ({ bulan: b, ...v })).sort((a, b) => a.bulan.localeCompare(b.bulan)),
    tanpaTanggal,
  };
}

/** Semua tahun yang punya aturan atau data, terbaru dulu, dan tahun yang dipilih bila URL tidak menyebutkan. */
export async function pilihanTahun(minta?: string) {
  const [t, m, k] = await Promise.all([listTahun(), db.all("PmbMurid"), db.all("KasPmb")]);
  const semua = new Set([...t.map((x) => x.id), ...m.map((r) => r.tahun), ...k.map((r) => r.tahun)].filter((x) => /^\d{4}-\d{4}$/.test(x)));
  const kini = tahunBerjalan(nowParts().date);
  if (!semua.size) semua.add(kini);
  const daftar = [...semua].sort().reverse();
  const aktif = t.find((x) => x.status === "Aktif")?.id;
  const dipilih = minta && semua.has(minta) ? minta : (aktif ?? (semua.has(kini) ? kini : daftar[0]));
  return { daftar, dipilih, tahun: t };
}

export const namaPos = (p: PosKas) => NAMA_POS[p];
export const namaKategori = (k: Kategori) => NAMA_KATEGORI[k];
