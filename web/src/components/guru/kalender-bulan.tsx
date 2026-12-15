import type { RekapHari } from "@/lib/rekap";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const CELL: Record<string, string> = {
  Hadir: "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  Telat: "bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300",
  Sakit: "bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300",
  Acara: "bg-violet-100 dark:bg-violet-500/15 text-violet-800 dark:text-violet-300",
  Alpa: "bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-300",
};

const LEGEND = [
  { c: "bg-emerald-100 dark:bg-emerald-500/15", t: "Hadir" },
  { c: "bg-amber-100 dark:bg-amber-500/15", t: "Telat" },
  { c: "bg-sky-100 dark:bg-sky-500/15", t: "Sakit" },
  { c: "bg-violet-100 dark:bg-violet-500/15", t: "Izin Acara" },
  { c: "bg-red-100 dark:bg-red-500/15", t: "Alpa" },
];

/** Kalender bulanan (Senin–Minggu). Server component: tanpa JS, tanpa pembacaan Sheets tambahan. */
export function KalenderBulan({
  period,
  days,
  libur,
  today,
}: {
  period: string;
  days: RekapHari[];
  libur: Record<string, string>;
  today: string;
}) {
  if (days.length === 0) return null;
  const [y, m] = period.split("-").map(Number);
  // Hari pertama bulan: 0=Senin … 6=Minggu (hitung di UTC agar tidak tergantung zona server).
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const nasional = days.filter((d) => libur[d.date]);

  return (
    <section className="card p-3">
      <p className="mb-2 text-center text-xs font-semibold text-muted">
        {BULAN[m - 1]} {y}
      </p>
      <div className="grid grid-cols-7 gap-1 text-center">
        {HARI.map((h, i) => (
          <div key={h} className={`pb-1 text-[10px] font-semibold ${i === 6 ? "text-red-500" : "text-muted"}`}>
            {h}
          </div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div key={`k${i}`} />
        ))}
        {days.map((d) => {
          const nat = libur[d.date];
          const mingguan = d.status === "Libur" && !nat;
          const future = d.date > today;
          const tone = nat
            ? "text-red-600 dark:text-red-300 font-bold bg-red-50 dark:bg-red-500/15"
            : mingguan
              ? "text-red-400 bg-red-50/50"
              : future || d.status === "Belum"
                ? "text-slate-400"
                : (CELL[d.status] ?? "text-slate-600 dark:text-slate-300");
          return (
            <a
              key={d.date}
              href={`#d-${d.date}`}
              title={nat ?? d.status}
              className={`relative flex aspect-square items-center justify-center rounded-lg text-xs tabular-nums ${tone} ${d.date === today ? "ring-2 ring-slate-800" : ""}`}
            >
              {Number(d.date.slice(8, 10))}
              {nat && <span className="absolute bottom-1 size-1 rounded-full bg-red-500" aria-hidden />}
            </a>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] text-muted">
        {LEGEND.map((l) => (
          <span key={l.t} className="inline-flex items-center gap-1">
            <i className={`size-2.5 rounded ${l.c}`} />
            {l.t}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <i className="size-2.5 rounded bg-red-50 dark:bg-red-500/15 ring-1 ring-red-300" />
          Libur
        </span>
      </div>
      {nasional.length > 0 && (
        <div className="mt-3 border-t border-line pt-2">
          <p className="mb-1 text-[11px] font-semibold text-red-600 dark:text-red-300">Libur bulan ini</p>
          <ul className="space-y-0.5 text-xs">
            {nasional.map((d) => (
              <li key={d.date} className="flex gap-2">
                <span className="w-12 shrink-0 tabular-nums text-red-600 dark:text-red-300">{Number(d.date.slice(8, 10))} {BULAN[m - 1]}</span>
                <span className="text-slate-700 dark:text-slate-300">{libur[d.date]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
