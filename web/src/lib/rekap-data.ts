import "server-only";
import { listAbsensi } from "./repo/absensi";
import { listIzin } from "./repo/izin";
import { listPegawai } from "./repo/pegawai";
import { getSettings, listUnit } from "./repo/settings";
import { rekapPeriode } from "./rekap";
import { nowParts } from "./time";

export async function loadRekap(period: string, unit = "") {
  const n = nowParts();
  const [s, pegawai, absensi, izin] = await Promise.all([
    getSettings(),
    listPegawai(),
    listAbsensi({ from: `${period}-01`, to: `${period}-31` }),
    listIzin(),
  ]);
  const aktif = pegawai.filter((p) => p.aktif && p.role === "guru" && (!unit || p.unit === unit));
  const units = await listUnit(s);
  return { s, rekap: rekapPeriode(period, aktif, absensi, izin, s, n.date, units) };
}
