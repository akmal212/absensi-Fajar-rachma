import type { Metadata } from "next";
import { FileSpreadsheet, FileText } from "lucide-react";
import { btnGhost, PageHead, Table, td, th } from "@/components/admin/ui";
import { UnitFilter, validUnit } from "@/components/admin/unit-filter";
import { MonthNav, validPeriod } from "@/components/ui/month-nav";
import { loadRekap } from "@/lib/rekap-data";
import { nowParts } from "@/lib/time";

export const metadata: Metadata = { title: "Rekap & Export" };

const CELL: Record<string, string> = {
  Hadir: "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300", Telat: "bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300", Sakit: "bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300",
  Acara: "bg-violet-100 dark:bg-violet-500/15 text-violet-800 dark:text-violet-300", Alpa: "bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-300", Libur: "bg-slate-100 dark:bg-slate-500/20 text-slate-400", Belum: "bg-surface text-slate-300",
};
const KODE: Record<string, string> = { Hadir: "H", Telat: "T", Sakit: "S", Acara: "E", Alpa: "A", Libur: "·", Belum: "" };

export default async function Rekap({ searchParams }: { searchParams: Promise<{ p?: string; u?: string }> }) {
  const n = nowParts();
  const sp = await searchParams;
  const period = validPeriod(sp.p, n.period);
  const unit = validUnit(sp.u);
  const { rekap } = await loadRekap(period, unit);
  const days = rekap[0]?.days ?? [];

  return (
    <>
      <PageHead title="Rekap & Export" desc="Rekap bulanan per guru. Alpa = hari kerja tanpa absen dan tanpa izin yang disetujui.">
        <a href={`/api/admin/rekap?p=${period}&u=${unit}&format=xlsx`} className={btnGhost}>
          <FileSpreadsheet className="size-4" /> Excel
        </a>
        <a href={`/api/admin/rekap?p=${period}&u=${unit}&format=pdf`} className={btnGhost}>
          <FileText className="size-4" /> PDF
        </a>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="w-full sm:max-w-xs">
          <MonthNav period={period} base="/admin/rekap" extra={unit ? `&u=${unit}` : ""} />
        </div>
        <UnitFilter base="/admin/rekap" aktif={unit} params={{ p: period }} />
      </div>

      <Table empty={rekap.length === 0}>
        <thead>
          <tr>
            <th className={th}>Nama</th>
            <th className={`${th} text-center`}>Hadir</th>
            <th className={`${th} text-center`}>Telat</th>
            <th className={`${th} text-center`}>Menit</th>
            <th className={`${th} text-center`}>Sakit</th>
            <th className={`${th} text-center`}>Izin Acara</th>
            <th className={`${th} text-center`}>Alpa</th>
          </tr>
        </thead>
        <tbody>
          {rekap.map((r) => (
            <tr key={r.pegawai.id}>
              <td className={`${td} font-medium`}>{r.pegawai.nama}</td>
              <td className={`${td} text-center tabular-nums`}>{r.hadir}</td>
              <td className={`${td} text-center tabular-nums text-amber-700 dark:text-amber-300`}>{r.telat}</td>
              <td className={`${td} text-center tabular-nums text-muted`}>{r.menitTelat}</td>
              <td className={`${td} text-center tabular-nums`}>{r.sakit}</td>
              <td className={`${td} text-center tabular-nums`}>{r.acara}</td>
              <td className={`${td} text-center font-semibold tabular-nums ${r.alpa ? "text-red-600 dark:text-red-300" : ""}`}>{r.alpa}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h2 className="mb-3 mt-8 font-semibold">Kalender kehadiran</h2>
      <div className="card overflow-x-auto p-3">
        <table className="text-[11px]">
          <thead>
            <tr>
              <th className="sticky left-0 bg-surface px-2 py-1 text-left">Nama</th>
              {days.map((d) => (
                <th key={d.date} className="w-6 px-0.5 py-1 font-medium text-muted">
                  {d.date.slice(8)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rekap.map((r) => (
              <tr key={r.pegawai.id}>
                <td className="sticky left-0 whitespace-nowrap bg-surface px-2 py-0.5 font-medium">{r.pegawai.nama}</td>
                {r.days.map((d) => (
                  <td key={d.date} className="p-0.5">
                    <span title={`${d.date}: ${d.status}`} className={`grid size-6 place-items-center rounded font-semibold ${CELL[d.status]}`}>
                      {KODE[d.status]}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted">H=Hadir · T=Telat · S=Sakit · E=Izin Acara · A=Alpa · ·=Libur</p>
      </div>
    </>
  );
}
