// Fungsi murni kalender (dipakai klien dan server). Cek: npx tsx scripts/cek-kalender.ts
// Tanggal berupa "YYYY-MM-DD" dan dihitung dalam UTC, jadi tidak bergantung zona waktu perangkat.

export type Jenis = "libur" | "agenda";

/** Satu acara: hari berurutan dengan jenis dan judul sama. `api` = tanggal yang berasal dari sinkron internet. */
export type Acara = { jenis: Jenis; judul: string; tanggal: string[]; api: string[] };

export type Hari = { jenis: Jenis; judul: string; tanggal: string; api?: boolean };

/** Batas panjang satu acara. */
export const MAKS_HARI = 92;

const HARI_MS = 86_400_000;
const keMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const keTanggal = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const tanggalSah = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(keMs(d)) && keTanggal(keMs(d)) === d;
export const tambahHari = (d: string, n: number) => keTanggal(keMs(d) + n * HARI_MS);
export const selisihHari = (dari: string, ke: string) => Math.round((keMs(ke) - keMs(dari)) / HARI_MS);

/** Semua tanggal dari a sampai b (urutan bebas), dipotong di MAKS_HARI. */
export function rentang(a: string, b: string) {
  const [x, y] = a <= b ? [a, b] : [b, a];
  return Array.from({ length: Math.min(selisihHari(x, y) + 1, MAKS_HARI) }, (_, i) => tambahHari(x, i));
}

/** Minggu-minggu (Senin–Minggu) yang menutupi satu bulan "YYYY-MM", termasuk tanggal bulan sebelah. */
export function gridBulan(period: string) {
  const awal = `${period}-01`;
  const mulai = tambahHari(awal, -((new Date(keMs(awal)).getUTCDay() + 6) % 7));
  const minggu: string[][] = [];
  for (let d = mulai; d.slice(0, 7) <= period; d = tambahHari(d, 7)) minggu.push(Array.from({ length: 7 }, (_, i) => tambahHari(d, i)));
  return minggu;
}

export function susunAcara(hari: Hari[]): Acara[] {
  const urut = [...hari].sort((a, b) => a.jenis.localeCompare(b.jenis) || a.judul.localeCompare(b.judul) || a.tanggal.localeCompare(b.tanggal));
  const out: Acara[] = [];
  for (const h of urut) {
    let a = out[out.length - 1];
    const akhir = a?.tanggal[a.tanggal.length - 1];
    if (a && a.jenis === h.jenis && a.judul === h.judul && akhir === h.tanggal) continue; // baris ganda
    if (!a || a.jenis !== h.jenis || a.judul !== h.judul || tambahHari(akhir!, 1) !== h.tanggal || a.tanggal.length >= MAKS_HARI)
      out.push((a = { jenis: h.jenis, judul: h.judul, tanggal: [], api: [] }));
    a.tanggal.push(h.tanggal);
    if (h.api) a.api.push(h.tanggal);
  }
  return out;
}

export type Potongan = { acara: Acara; kolom: number; lebar: number; baris: number; awal: boolean; akhir: boolean };

/** Bagian tiap acara yang jatuh di satu minggu, disusun ke baris supaya tidak bertumpuk. Libur paling atas. */
export function potongMinggu(acara: Acara[], minggu: string[]): Potongan[] {
  const kena = acara
    .flatMap((a) => {
      const isi = minggu.flatMap((d, i) => (a.tanggal.includes(d) ? [i] : []));
      if (!isi.length) return [];
      return [{ acara: a, kolom: isi[0], lebar: isi.length, awal: minggu[isi[0]] === a.tanggal[0], akhir: minggu[isi[isi.length - 1]] === a.tanggal[a.tanggal.length - 1] }];
    })
    .sort((x, y) => Number(x.acara.jenis !== "libur") - Number(y.acara.jenis !== "libur") || x.kolom - y.kolom || y.lebar - x.lebar);
  const terisi: boolean[][] = [];
  return kena.map((p) => {
    const kolom = Array.from({ length: p.lebar }, (_, i) => p.kolom + i);
    let baris = terisi.findIndex((b) => kolom.every((k) => !b[k]));
    if (baris < 0) baris = terisi.push([]) - 1;
    for (const k of kolom) terisi[baris][k] = true;
    return { ...p, baris };
  });
}

/** Pindahkan seluruh acara sejauh n hari. Hasil pindahan dianggap isian manual. */
export const geser = (a: Acara, n: number): Acara => (n ? { ...a, tanggal: a.tanggal.map((d) => tambahHari(d, n)), api: [] } : a);

/** Ganti rentang atau judul; tanda "dari internet" hanya bertahan di tanggal yang tidak berubah. */
export const bentuk = (lama: Acara | null, jenis: Jenis, judul: string, tanggal: string[]): Acara => ({
  jenis,
  judul,
  tanggal,
  api: lama && lama.jenis === jenis ? lama.api.filter((d) => tanggal.includes(d)) : [],
});

/** Tarik salah satu ujung acara. Ujung tidak bisa melewati ujung lainnya. */
export function tarikUjung(a: Acara, ujung: "awal" | "akhir", ke: string): Acara {
  const [dari, sampai] = [a.tanggal[0], a.tanggal[a.tanggal.length - 1]];
  const t =
    ujung === "awal"
      ? rentang(ke < sampai ? ke : sampai, sampai)
      : rentang(dari, ke > dari ? ke : dari);
  return bentuk(a, a.jenis, a.judul, t);
}

export const samaAcara = (a: Acara, b: Acara) => a.jenis === b.jenis && a.judul === b.judul && a.tanggal.join() === b.tanggal.join();
