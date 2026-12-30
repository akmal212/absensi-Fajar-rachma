/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { CountUp } from "@/components/ui/count-up";
import { BackHeader } from "@/components/guru/back-header";
import { KalenderBulan } from "@/components/guru/kalender-bulan";
import { Badge } from "@/components/ui/badge";
import { MonthNav, validPeriod } from "@/components/ui/month-nav";
import { listAbsensi } from "@/lib/repo/absensi";
import { listIzin } from "@/lib/repo/izin";
import { getSettings, listUnit } from "@/lib/repo/settings";
import { rekapPeriode } from "@/lib/rekap";
import { requireUser } from "@/lib/session";
import { formatTanggal, nowParts } from "@/lib/time";
import { fileUrl } from "@/lib/ui";

export const metadata: Metadata = { title: "Riwayat Absen" };

export default async function Riwayat({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireUser();
  const n = nowParts();
  const period = validPeriod((await searchParams).p, n.period);
  const [s, absensi, izin] = await Promise.all([
    getSettings(),
    listAbsensi({ pegawaiId: me.id, from: `${period}-01`, to: `${period}-31` }),
    listIzin({ pegawaiId: me.id }),
  ]);
  const [r] = rekapPeriode(period, [me], absensi, izin, s, n.date, await listUnit(s));
  const days = r.days.filter((d) => d.date <= n.date && (d.status !== "Libur" || d.absen || s.libur[d.date])).reverse();

  const stats = [
    { label: "Hadir", value: r.hadir, c: "text-emerald-700 dark:text-emerald-300" },
    { label: "Telat", value: r.telat, c: "text-amber-600 dark:text-amber-300" },
    { label: "Izin/Sakit", value: r.acara + r.sakit, c: "text-sky-700 dark:text-sky-300" },
    { label: "Alpa", value: r.alpa, c: "text-red-600 dark:text-red-300" },
  ];

  return (
    <main>
      <BackHeader title="Riwayat Absen" />
      <div className="space-y-4 px-4 pt-4">
        <MonthNav period={period} base="/riwayat" max={n.period} />
        <section className="card grid grid-cols-4 divide-x divide-line py-3 text-center">
          {stats.map((x) => (
            <div key={x.label} className="px-1">
              <p className={`text-2xl font-bold tabular-nums ${x.c}`}>
                <CountUp to={x.value} />
              </p>
              <p className="text-[11px]/4 text-muted">{x.label}</p>
            </div>
          ))}
        </section>
        {r.menitTelat > 0 && <p className="text-center text-xs text-muted">Total keterlambatan bulan ini: {r.menitTelat} menit</p>}

        <KalenderBulan period={period} days={r.days} libur={s.libur} today={n.date} />

        <ul className="stagger space-y-2">
          {days.length === 0 && <li className="card p-6 text-center text-sm text-muted">Belum ada data di bulan ini.</li>}
          {days.map((d) => (
            <li key={d.date} id={`d-${d.date}`} className="card flex scroll-mt-16 items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{formatTanggal(d.date, true)}</p>
                {d.absen ? (
                  <p className="mt-0.5 text-xs text-muted tabular-nums">
                    Masuk {d.absen.jam_masuk.slice(0, 5)} · Pulang {d.absen.jam_pulang ? d.absen.jam_pulang.slice(0, 5) : "—"}
                    {d.absen.metode_masuk === "Fingerprint" && " · Sidik jari"}
                  </p>
                ) : d.izin ? (
                  <p className="mt-0.5 truncate text-xs text-muted">{d.izin.alasan}</p>
                ) : s.libur[d.date] ? (
                  <p className="mt-0.5 truncate text-xs text-red-600 dark:text-red-300">{s.libur[d.date]}</p>
                ) : null}
              </div>
              {d.absen && (
                <div className="lite-hide flex -space-x-2">
                  {[d.absen.foto_masuk, d.absen.foto_pulang].filter(Boolean).map((f) => (
                    <a key={f} href={fileUrl(f)} target="_blank" rel="noreferrer">
                      <img src={fileUrl(f)} alt="Foto absen" loading="lazy" width={36} height={36} className="size-9 rounded-full object-cover ring-2 ring-white" />
                    </a>
                  ))}
                </div>
              )}
              <div className="flex flex-col items-end gap-1">
                <Badge>{d.status}</Badge>
                {d.absen?.status_pulang === "Pulang Cepat" && <Badge>Pulang Cepat</Badge>}
                {(d.absen?.status_masuk === "Perlu Review" || d.absen?.status_pulang === "Perlu Review") && <Badge>Perlu Review</Badge>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
