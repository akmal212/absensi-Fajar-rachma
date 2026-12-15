import { CountUp } from "@/components/ui/count-up";

export function PageHead({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="rise mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, tone = "text-ink", sub }: { label: string; value: React.ReactNode; tone?: string; sub?: string }) {
  return (
    <div className="card lift rise p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums ${tone}`}>{typeof value === "number" ? <CountUp to={value} /> : value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export const th = "px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted whitespace-nowrap";
export const td = "px-3 py-2.5 align-middle";

export function Table({ children, empty }: { children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="card rise rise-1 overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tbody_tr]:transition-colors [&_tbody_tr]:duration-150 [&_tbody_tr:hover]:bg-brand-50/60">{children}</table>
      {empty && <p className="p-8 text-center text-sm text-muted">Tidak ada data.</p>}
    </div>
  );
}

export const btn = "pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold disabled:opacity-50";
export const btnPrimary = `${btn} bg-brand text-white shadow-xs hover:bg-brand-600`;
export const btnGhost = `${btn} border border-line bg-surface hover:bg-surface-2`;
export const inputSm = "h-10 rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-all duration-150 focus:border-brand focus:ring-4 focus:ring-brand-100";
