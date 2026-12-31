import "server-only";
import { db, newId } from "../db";
import { listPegawai } from "./pegawai";

export type Gaji = {
  _row: number;
  id: string;
  periode: string;
  pegawai_id: string;
  nama: string;
  gaji_pokok: string;
  tunjangan: string;
  potongan: string;
  keterangan_potongan: string;
  total: string;
  bank: string;
  no_rekening: string;
  nama_pemilik_rekening: string;
  status: "Belum Dibayar" | "Sudah Ditransfer";
  tgl_transfer: string;
  ditandai_oleh: string;
  bukti_transfer: string;
};

/** Angka dari sheet: "1.500.000", "1500000", "Rp 1.500.000" → 1500000 */
export const money = (v: string | number) => {
  if (typeof v === "number") return v;
  const s = String(v ?? "").replace(/[^\d,.-]/g, "");
  if (!s) return 0;
  // Format Indonesia: titik = ribuan, koma = desimal
  const n = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /\.\d{3}(\.|$)/.test(s) ? s.replace(/\./g, "") : s;
  return Number(n) || 0;
};

/** Gaji baru terlihat oleh pemiliknya setelah yayasan menandai "Sudah Ditransfer". */
export const gajiTerkirim = (g: Pick<Gaji, "status">) => g.status === "Sudah Ditransfer";

export const totalGaji = (g: Pick<Gaji, "gaji_pokok" | "tunjangan" | "potongan">) =>
  money(g.gaji_pokok) + money(g.tunjangan) - money(g.potongan);

export async function listGaji(f: { periode?: string; pegawaiId?: string } = {}) {
  return ((await db.all("Gaji")) as unknown as Gaji[])
    .filter((r) => r.id)
    .filter((r) => !f.periode || r.periode === f.periode)
    .filter((r) => !f.pegawaiId || r.pegawai_id === f.pegawaiId)
    .sort((a, b) => (a.periode === b.periode ? a.nama.localeCompare(b.nama) : b.periode.localeCompare(a.periode)));
}

type Rekening = Pick<Gaji, "bank" | "no_rekening" | "nama_pemilik_rekening">;

/**
 * Rekening yang berlaku untuk satu baris gaji. Belum dibayar = selalu ikut data pegawai terbaru (termasuk bila dikosongkan);
 * sudah ditransfer = salinan di baris gaji, sebagai riwayat.
 */
export const rekeningGaji = (g: Gaji, p?: Rekening | null): Rekening => {
  const { bank, no_rekening, nama_pemilik_rekening } = g.status !== "Sudah Ditransfer" && p ? p : g;
  return { bank, no_rekening, nama_pemilik_rekening };
};

/**
 * Buat baris gaji "Belum Dibayar" untuk semua pegawai aktif yang belum punya baris di periode ini.
 * Aman dipanggil berulang (hanya menambah yang belum ada). Nominal disalin dari bulan sebelumnya.
 * Mengembalikan jumlah baris baru.
 */
export async function pastikanDaftarGaji(periode: string) {
  const [pegawai, semua] = await Promise.all([listPegawai({ fresh: true }), (db.all("Gaji", { fresh: true }) as Promise<unknown>).then((r) => r as Gaji[])]);
  const ada = new Set(semua.filter((g) => g.id && g.periode === periode).map((g) => g.pegawai_id));
  const baru = pegawai
    .filter((p) => p.aktif && !ada.has(p.id))
    .map((p) => {
      const prev = semua
        .filter((g) => g.id && g.pegawai_id === p.id && g.periode < periode)
        .sort((a, b) => b.periode.localeCompare(a.periode))[0];
      const pokok = prev ? money(prev.gaji_pokok) : 0;
      const tunj = prev ? money(prev.tunjangan) : 0;
      return {
        id: newId("S"),
        periode,
        pegawai_id: p.id,
        nama: p.nama,
        gaji_pokok: pokok,
        tunjangan: tunj,
        potongan: 0,
        keterangan_potongan: "",
        total: pokok + tunj,
        bank: p.bank,
        no_rekening: p.no_rekening,
        nama_pemilik_rekening: p.nama_pemilik_rekening,
        status: "Belum Dibayar",
      };
    });
  if (baru.length) await db.append("Gaji", ...baru);
  return baru.length;
}
