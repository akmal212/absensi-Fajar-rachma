import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/** Ikon aksi cepat bulat (seperti Apply Leave / View Pay Slip pada referensi). */
export function QuickAction({ href, label, icon: Icon, tint, badge }: { href: string; label: string; icon: LucideIcon; tint: string; badge?: number }) {
  return (
    <Link href={href} prefetch={false} className="group pressable flex flex-col items-center gap-2 text-center">
      <span
        className="relative grid place-items-center size-[60px] rounded-full transition-transform duration-200 group-hover:scale-105"
        style={{ background: `color-mix(in oklab, ${tint} 16%, var(--surface))`, color: tint }}
      >
        <Icon className="size-7 transition-transform duration-200 group-hover:scale-110" strokeWidth={2.1} />
        {badge ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-bold grid place-items-center shadow-sm">
            {badge}
          </span>
        ) : null}
      </span>
      <span className="text-[12px]/4 text-ink/80 font-medium max-w-[76px] transition-colors group-hover:text-ink">{label}</span>
    </Link>
  );
}

/** Kartu aktivitas berwarna. Dekorasi disembunyikan di Mode Ringan. */
export function ActivityCard({
  href,
  kicker,
  title,
  color,
  icon: Icon,
  meta,
}: {
  href: string;
  kicker: string;
  title: string;
  color: string;
  icon: LucideIcon;
  meta?: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="group pressable relative overflow-hidden rounded-[1.25rem] p-4 min-h-[118px] flex flex-col justify-end text-white shadow-sm hover:shadow-md"
      style={{ background: color }}
    >
      <span aria-hidden className="lite-hide absolute -right-6 -top-6 size-28 rounded-full bg-white/20 transition-transform duration-300 group-hover:scale-110" />
      <span aria-hidden className="lite-hide absolute right-10 -top-8 size-16 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-125" />
      <Icon aria-hidden className="absolute right-3 top-3 size-10 opacity-90 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" strokeWidth={1.6} />
      {meta && <span className="relative mb-1 self-start rounded-full bg-black/15 px-2 py-0.5 text-[11px] font-semibold">{meta}</span>}
      <span className="relative text-[13px]/4 opacity-95">{kicker}</span>
      <span className="relative text-[17px]/5 font-bold">{title}</span>
    </Link>
  );
}
