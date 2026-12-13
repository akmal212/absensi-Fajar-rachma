import "server-only";
import { db } from "../db";

export type Izin = {
  _row: number;
  id: string;
  pegawai_id: string;
  nama: string;
  jenis: "Sakit" | "Acara" | "Izin" | "Cuti"; // "Izin"/"Cuti" hanya data lama
  tgl_mulai: string;
  tgl_selesai: string;
  alasan: string;
  lampiran: string;
  status: "Menunggu" | "Disetujui" | "Ditolak";
  diajukan: string;
  diproses_oleh: string;
  tgl_proses: string;
  catatan_admin: string;
};

export async function listIzin(f: { pegawaiId?: string; status?: string } = {}) {
  return ((await db.all("Izin")) as unknown as Izin[])
    .filter((r) => r.id)
    .filter((r) => !f.pegawaiId || r.pegawai_id === f.pegawaiId)
    .filter((r) => !f.status || r.status === f.status)
    .sort((a, b) => (b.diajukan || "").localeCompare(a.diajukan || ""));
}

/** Izin yang disetujui & mencakup tanggal tertentu. */
export function izinOn(list: Izin[], pegawaiId: string, date: string) {
  return list.find(
    (i) => i.pegawai_id === pegawaiId && i.status === "Disetujui" && i.tgl_mulai <= date && (i.tgl_selesai || i.tgl_mulai) >= date,
  );
}

/** Jumlah hari (kalender) sebuah izin dalam satu tahun tertentu. */
export function hariIzin(i: Izin, year?: string) {
  const a = new Date(i.tgl_mulai + "T00:00:00Z");
  const b = new Date((i.tgl_selesai || i.tgl_mulai) + "T00:00:00Z");
  let n = 0;
  for (let d = a; d <= b; d = new Date(d.getTime() + 86400000)) {
    if (!year || d.toISOString().startsWith(year)) n++;
  }
  return n;
}
