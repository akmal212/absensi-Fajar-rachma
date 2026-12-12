import { STATUS_TONE } from "@/lib/ui";

export function Badge({ children, tone }: { children: React.ReactNode; tone?: string }) {
  const cls = STATUS_TONE[tone ?? String(children)] ?? "bg-slate-100 text-slate-700";
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}>{children}</span>;
}
