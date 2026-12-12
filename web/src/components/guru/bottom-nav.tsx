"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-brand text-white pb-[env(safe-area-inset-bottom)]" aria-label="Navigasi utama">
      <ul className="mx-auto max-w-md grid grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active ? "opacity-100" : "opacity-70"}`}
              >
                <span className={`grid place-items-center size-9 rounded-full ${active ? "bg-white/20" : ""}`}>
                  <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
