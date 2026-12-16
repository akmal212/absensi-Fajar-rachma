import Link from "next/link";

/** Pilihan unit berbasis link (?u=TK). `params` = parameter lain yang dipertahankan (mis. p=2026-12). */
export function UnitFilter({ base, aktif, params = {} }: { base: string; aktif: string; params?: Record<string, string | undefined> }) {
  const href = (u: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (u) q.set("u", u);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <nav aria-label="Filter unit" className="flex gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1">
      {["", "TK", "KB", "TPQ"].map((u) => (
        <Link
          key={u || "semua"}
          href={href(u)}
          prefetch={false}
          aria-current={aktif === u ? "page" : undefined}
          className={`pressable inline-flex h-10 min-w-16 flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold ${aktif === u ? "bg-surface shadow-xs" : "text-muted hover:text-ink"}`}
        >
          {u || "Semua"}
        </Link>
      ))}
    </nav>
  );
}

export const validUnit = (u: string | undefined) => (["TK", "KB", "TPQ"].includes(u ?? "") ? (u as string) : "");
