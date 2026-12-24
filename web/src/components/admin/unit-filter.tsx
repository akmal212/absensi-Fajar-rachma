import Link from "next/link";
import { listUnit } from "@/lib/repo/settings";

/** Pilihan unit berbasis link (?u=TK). `params` = parameter lain yang dipertahankan (mis. p=2026-12). */
export async function UnitFilter({ base, aktif, params = {} }: { base: string; aktif: string; params?: Record<string, string | undefined> }) {
  const unit = await listUnit();
  const href = (u: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (u) q.set("u", u);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    // p-1: beri ruang agar bayangan pil tidak terpotong oleh overflow.
    <nav aria-label="Filter unit" className="-m-1 flex gap-2 overflow-x-auto p-1 pb-2">
      {[{ kode: "", warna: "" }, ...unit].map(({ kode, warna }) => {
        const pilih = aktif === kode;
        const c = warna || "var(--brand)"; // warna unit dari Pengaturan
        return (
          <Link
            key={kode || "semua"}
            href={href(kode)}
            prefetch={false}
            aria-current={pilih ? "page" : undefined}
            className={`pressable inline-flex h-10 min-w-20 flex-1 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold shadow-[0_1px_2px_rgb(0_0_0/0.05),0_6px_16px_-8px_rgb(20_60_40/0.35)] ${pilih ? "" : "border-line bg-surface text-muted hover:text-ink"}`}
            style={pilih ? { borderColor: c, background: `color-mix(in oklab, ${c} 14%, var(--surface))` } : undefined}
          >
            {warna && <span aria-hidden className="size-2.5 rounded-full" style={{ background: warna }} />}
            {kode || "Semua"}
          </Link>
        );
      })}
    </nav>
  );
}

export const validUnit = (u: string | undefined) => (["TK", "KB", "TPQ"].includes(u ?? "") ? (u as string) : "");
