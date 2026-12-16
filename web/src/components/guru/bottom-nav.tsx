"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { m } from "motion/react";
import { Compass, Fingerprint, Wallet, UserRound } from "lucide-react";

const ITEMS = [
  { href: "/beranda", label: "Beranda", icon: Compass },
  { href: "/absen", label: "Absen", icon: Fingerprint },
  { href: "/gaji", label: "Gaji", icon: Wallet },
  { href: "/profil", label: "Profil", icon: UserRound },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 bg-brand/95 backdrop-blur-md text-white shadow-[0_-6px_24px_-8px_rgb(0_0_0/0.25)] pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigasi utama"
    >
      <ul className="mx-auto max-w-md grid grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`group relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-all duration-200 active:scale-90 ${active ? "opacity-100" : "opacity-70 hover:opacity-95"}`}
              >
                {active && <m.span layoutId="bottom-nav-dot" aria-hidden className="absolute top-0 h-0.5 w-6 rounded-full bg-white" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <span
                  className={`grid place-items-center size-9 rounded-full transition-all duration-200 ${active ? "bg-white/25 scale-105 shadow-inner" : "group-hover:bg-white/10"}`}
                >
                  <Icon className="size-[22px] transition-transform duration-200 group-hover:scale-105" strokeWidth={active ? 2.4 : 2} />
                </span>
                <span className={active ? "font-semibold" : ""}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
