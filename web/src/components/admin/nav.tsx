"use client";
import { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { m } from "motion/react";
import { CalendarCheck2, ClipboardList, Cpu, DatabaseZap, FileSpreadsheet, Landmark, LayoutDashboard, Lock, ScrollText, Settings, Users, Wallet } from "lucide-react";

type Item = { href: string; label: string; icon: typeof Wallet; yayasanOnly?: boolean; gaji?: boolean };

export const ADMIN_MENU: Item[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/absensi", label: "Absensi", icon: CalendarCheck2 },
  { href: "/admin/izin", label: "Izin", icon: ClipboardList },
  { href: "/admin/pegawai", label: "Pegawai", icon: Users },
  { href: "/admin/gaji", label: "Gaji", icon: Wallet, gaji: true },
  { href: "/admin/keuangan", label: "Keuangan & PMB", icon: Landmark, yayasanOnly: true },
  { href: "/admin/rekap", label: "Rekap & Export", icon: FileSpreadsheet },
  { href: "/admin/perangkat", label: "Hubungkan Perangkat", icon: Cpu },
  { href: "/admin/sinkron", label: "Sinkron Database", icon: DatabaseZap },
  { href: "/admin/audit", label: "Audit Log", icon: ScrollText, yayasanOnly: true },
  { href: "/admin/pengaturan", label: "Pengaturan", icon: Settings, gaji: true },
];

export function AdminNav({ badges = {}, role = "admin", gajiTerbuka = false }: { badges?: Record<string, number>; role?: string; gajiTerbuka?: boolean }) {
  const path = usePathname();
  const uid = useId();
  return (
    <ul className="space-y-0.5">
      {ADMIN_MENU.filter((m) => !m.yayasanOnly || role === "yayasan").map(({ href, label, icon: Icon, gaji }) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        const b = badges[href];
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 active:scale-[0.98] ${active ? "text-white" : "text-ink/80 hover:bg-brand-50 hover:text-brand-700"}`}
            >
              {active && <m.span layoutId={`admin-nav-${uid}`} aria-hidden className="absolute inset-0 -z-0 rounded-xl bg-brand shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <Icon className="relative size-[18px] transition-transform duration-150 group-hover:scale-105" />
              <span className="relative flex-1">{label}</span>
              {gaji && !gajiTerbuka ? <Lock className="relative size-3.5 opacity-60" aria-label="Terkunci" /> : null}
              {b ? <span className={`relative rounded-full px-1.5 text-[11px] font-bold ${active ? "bg-white/25" : "bg-red-500 text-white"}`}>{b}</span> : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
