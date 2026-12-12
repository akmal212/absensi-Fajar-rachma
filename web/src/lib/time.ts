// Semua penentuan waktu memakai jam SERVER di zona sekolah (bukan jam HP).

export const TZ = "Asia/Jakarta";

export function nowParts(d = new Date(), tz = TZ) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  const date = `${p.year}-${p.month}-${p.day}`;
  const time = `${p.hour}:${p.minute}:${p.second}`;
  const isoDay = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday) + 1;
  return { date, time, minutes: +p.hour * 60 + +p.minute, isoDay, period: date.slice(0, 7) };
}

/** "07:30" atau "07:30:15" → menit sejak 00:00 */
export const toMinutes = (hhmm: string) => {
  const [h = "0", m = "0"] = (hhmm || "0:0").split(":");
  return +h * 60 + +m;
};

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function formatTanggal(date: string, withDay = false) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const s = `${d} ${BULAN[m - 1]} ${y}`;
  if (!withDay) return s;
  const wd = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return `${HARI[wd]}, ${s}`;
}

export function formatPeriode(period: string) {
  const [y, m] = period.split("-").map(Number);
  return `${BULAN[m - 1] ?? period} ${y}`;
}

export const rupiah = (n: number | string) =>
  "Rp" + Math.round(Number(n) || 0).toLocaleString("id-ID");

/** Daftar tanggal YYYY-MM-DD dalam satu periode YYYY-MM. */
export function daysOfPeriod(period: string) {
  const [y, m] = period.split("-").map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => {
    const d = `${period}-${String(i + 1).padStart(2, "0")}`;
    const isoDay = ((new Date(Date.UTC(y, m - 1, i + 1)).getUTCDay() + 6) % 7) + 1;
    return { date: d, isoDay };
  });
}
