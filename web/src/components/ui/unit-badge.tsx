const WARNA: Record<string, string> = {
  TK: "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  KB: "bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  TPQ: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
};

/** Label kecil unit sekolah (TK / KB / TPQ). */
export function UnitBadge({ kode }: { kode: string }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${WARNA[kode] ?? "bg-surface-2 text-muted"}`}>{kode}</span>;
}
