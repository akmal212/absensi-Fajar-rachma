import "server-only";
import { menitTelat } from "./attendance";
import type { Absensi } from "./repo/absensi";
import { izinOn, type Izin } from "./repo/izin";
import type { Pegawai } from "./repo/pegawai";
import { isHariKerja, settingsFor, type Settings, type Unit } from "./repo/settings";
import { daysOfPeriod } from "./time";

export type HariStatus = "Hadir" | "Telat" | "Sakit" | "Acara" | "Alpa" | "Libur" | "Belum";

export type RekapHari = { date: string; status: HariStatus; absen?: Absensi; izin?: Izin };

export type RekapPegawai = {
  pegawai: Pick<Pegawai, "id" | "id_login" | "nama" | "jabatan" | "unit">;
  hadir: number;
  telat: number;
  menitTelat: number;
  sakit: number;
  acara: number;
  alpa: number;
  pulangCepat: number;
  hariKerja: number;
  days: RekapHari[];
};

/** Rekap kehadiran satu periode (YYYY-MM), dihitung sampai `today`. */
export function rekapPeriode(period: string, pegawai: Pegawai[], absensi: Absensi[], izin: Izin[], sGlobal: Settings, today: string, units: Unit[] = []): RekapPegawai[] {
  const days = daysOfPeriod(period);
  const byKey = new Map(absensi.map((a) => [`${a.pegawai_id}|${a.tanggal}`, a]));

  return pegawai.map((p) => {
    const s = settingsFor(sGlobal, units, p.unit);
    const r: RekapPegawai = {
      pegawai: { id: p.id, id_login: p.id_login, nama: p.nama, jabatan: p.jabatan, unit: p.unit },
      hadir: 0,
      telat: 0,
      menitTelat: 0,
      sakit: 0,
      acara: 0,
      alpa: 0,
      pulangCepat: 0,
      hariKerja: 0,
      days: [],
    };
    for (const d of days) {
      const a = byKey.get(`${p.id}|${d.date}`);
      const kerja = isHariKerja(s, d.date, d.isoDay);
      let status: HariStatus;
      const iz = izinOn(izin, p.id, d.date);
      if (a) {
        status = a.status_masuk === "Telat" ? "Telat" : "Hadir";
        r.hadir++;
        if (status === "Telat") {
          r.telat++;
          r.menitTelat += menitTelat(a.jam_masuk, s);
        }
        if (a.status_pulang === "Pulang Cepat") r.pulangCepat++;
      } else if (!kerja) status = "Libur";
      else if (iz) {
        // Data lama berjenis "Izin"/"Cuti" dihitung sebagai izin acara.
        if (iz.jenis === "Sakit") {
          status = "Sakit";
          r.sakit++;
        } else {
          status = "Acara";
          r.acara++;
        }
      } else if (d.date >= today) status = "Belum";
      else {
        status = "Alpa";
        r.alpa++;
      }
      if (kerja && d.date <= today) r.hariKerja++;
      r.days.push({ date: d.date, status, absen: a, izin: iz });
    }
    return r;
  });
}
