"use client";
import { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { m } from "motion/react";
import { CalendarCheck2, CalendarDays, ClipboardList, Cpu, DatabaseZap, FileSpreadsheet, Landmark, LayoutDashboard, Lock, ScrollText, Settings, Users, Wallet } from "lucide-react";

type Item = { href: string; label: string; icon: typeof Wallet; yayasanOnly?: boolean; gaji?: boolean };

/** Menu dikelompokkan; kelompok tanpa item (karena peran) tidak ditampilkan. */
const GRUP: { judul: string; menu: Item[] }[] = [
  { judul: "", menu: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    judul: "Kehadiran",
    menu: [
      { href: "/admin/absensi", label: "Absensi", icon: CalendarCheck2 },
      { href: "/admin/izin", label: "Izin", icon: ClipboardList },
      { href: "/admin/kalender", label: "Kalender", icon: CalendarDays },
      { href: "/admin/rekap", label: "Rekap & Export", icon: FileSpreadsheet },
    ],
  },
  {
    judul: "Pegawai & keuangan",
    menu: [
      { href: "/admin/pegawai", label: "Pegawai", icon: Users },
      { href: "/admin/gaji", label: "Gaji", icon: Wallet, gaji: true },
      { href: "/admin/keuangan", label: "Keuangan & PMB", icon: Landmark, yayasanOnly: true },
    ],
  },
  {
    judul: "Sistem",
    menu: [
      { href: "/admin/perangkat", label: "Hubungkan Perangkat", icon: Cpu },
      { href: "/admin/sinkron", label: "Sinkron Database", icon: DatabaseZap },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText, yayasanOnly: true },
    ],
  },
];
/** Diletakkan terpisah di pojok bawah sidebar. */
const BAWAH: Item[] = [{ href: "/admin/pengaturan", label: "Pengaturan", icon: Settings, gaji: true }];

export function AdminNav({ badges = {}, role = "admin", gajiTerbuka = false, bawah = false }: { badges?: Record<string, number>; role?: string; gajiTerbuka?: boolean; bawah?: boolean }) {
  const path = usePathname();
  const uid = useId();
  const item = ({ href, label, icon: Icon, gaji }: Item) => {
    const active = href === "/admin" ? path === href : path.startsWith(href);
    const b = badges[href];
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={`group relative flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-medium transition-all duration-150 active:scale-[0.98] ${active ? "text-white" : "text-ink/80 hover:bg-brand-50 hover:text-brand-700"}`}
        >
          {active && <m.span layoutId={`admin-nav-${uid}`} aria-hidden className="absolute inset-0 -z-0 rounded-xl bg-brand shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          <Icon className="relative size-[18px] transition-transform duration-150 group-hover:scale-105" />
          <span className="relative flex-1">{label}</span>
          {gaji && !gajiTerbuka ? <Lock className="relative size-3.5 opacity-60" aria-label="Terkunci" /> : null}
          {b ? <span className={`relative rounded-full px-1.5 text-[11px] font-bold ${active ? "bg-white/25" : "bg-red-500 text-white"}`}>{b}</span> : null}
        </Link>
      </li>
    );
  };
  if (bawah) return <ul>{BAWAH.map(item)}</ul>;
  return (
    <div className="divide-y divide-line">
      {GRUP.map(({ judul, menu }) => {
        const isi = menu.filter((x) => !x.yayasanOnly || role === "yayasan");
        if (!isi.length) return null;
        return (
          <div key={judul} className="py-1.5 first:pt-0 last:pb-0">
            {judul && <p className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-muted uppercase">{judul}</p>}
            <ul className="space-y-0.5">{isi.map(item)}</ul>
          </div>
        );
      })}
    </div>
  );
}
