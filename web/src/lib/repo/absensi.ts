import "server-only";
import { db, type Row } from "../db";

export type Absensi = {
  _row: number;
  id: string;
  tanggal: string;
  pegawai_id: string;
  nama: string;
  jam_masuk: string;
  status_masuk: string;
  metode_masuk: string;
  lat_masuk: string;
  lng_masuk: string;
  jarak_masuk_m: string;
  foto_masuk: string;
  jam_pulang: string;
  status_pulang: string;
  metode_pulang: string;
  lat_pulang: string;
  lng_pulang: string;
  jarak_pulang_m: string;
  foto_pulang: string;
  keterangan: string;
};

export const toAbsensi = (r: Row) => ({ ...r }) as unknown as Absensi;

export async function listAbsensi(f: { from?: string; to?: string; pegawaiId?: string; fresh?: boolean } = {}) {
  return (await db.all("Absensi", { fresh: f.fresh }))
    .filter((r) => r.id && r.tanggal)
    .filter((r) => !f.from || r.tanggal >= f.from)
    .filter((r) => !f.to || r.tanggal <= f.to)
    .filter((r) => !f.pegawaiId || r.pegawai_id === f.pegawaiId)
    .map(toAbsensi)
    .sort((a, b) => (a.tanggal === b.tanggal ? a.nama.localeCompare(b.nama) : b.tanggal.localeCompare(a.tanggal)));
}

export async function getAbsensiHari(pegawaiId: string, tanggal: string, opts: { fresh?: boolean } = {}) {
  return (await listAbsensi({ from: tanggal, to: tanggal, pegawaiId, fresh: opts.fresh }))[0] ?? null;
}

export { photoId } from "../ui";
