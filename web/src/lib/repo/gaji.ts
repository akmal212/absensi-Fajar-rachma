import "server-only";
import { db } from "../db";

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

export const totalGaji = (g: Pick<Gaji, "gaji_pokok" | "tunjangan" | "potongan">) =>
  money(g.gaji_pokok) + money(g.tunjangan) - money(g.potongan);

export async function listGaji(f: { periode?: string; pegawaiId?: string } = {}) {
  return ((await db.all("Gaji")) as unknown as Gaji[])
    .filter((r) => r.id)
    .filter((r) => !f.periode || r.periode === f.periode)
    .filter((r) => !f.pegawaiId || r.pegawai_id === f.pegawaiId)
    .sort((a, b) => (a.periode === b.periode ? a.nama.localeCompare(b.nama) : b.periode.localeCompare(a.periode)));
}
