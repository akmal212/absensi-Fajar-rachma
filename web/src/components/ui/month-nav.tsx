import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatPeriode } from "@/lib/time";

export function shiftPeriod(p: string, by: number) {
  const [y, m] = p.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const validPeriod = (p: string | undefined, fallback: string) => (p && /^\d{4}-\d{2}$/.test(p) ? p : fallback);

/** Navigasi bulan berbasis link (tanpa JS). */
export function MonthNav({ period, base, max, extra = "" }: { period: string; base: string; max?: string; extra?: string }) {
  const next = shiftPeriod(period, 1);
  const canNext = !max || next <= max;
  const href = (p: string) => `${base}?p=${p}${extra}`;
  return (
    <div className="flex items-center justify-between gap-2">
      <Link href={href(shiftPeriod(period, -1))} prefetch={false} aria-label="Bulan sebelumnya" className="grid size-10 place-items-center rounded-full border border-line bg-surface">
        <ChevronLeft className="size-5" />
      </Link>
      <span className="font-semibold">{formatPeriode(period)}</span>
      {canNext ? (
        <Link href={href(next)} prefetch={false} aria-label="Bulan berikutnya" className="grid size-10 place-items-center rounded-full border border-line bg-surface">
          <ChevronRight className="size-5" />
        </Link>
      ) : (
        <span className="size-10" />
      )}
    </div>
  );
}
