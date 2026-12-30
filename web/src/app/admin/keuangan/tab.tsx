"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { inputSm } from "@/components/admin/ui";
import { labelTahun } from "@/lib/pmb/aturan";

const MENU = [
  ["/admin/keuangan", "Ringkasan"],
  ["/admin/keuangan/murid", "Murid PMB"],
  ["/admin/keuangan/kas", "Kas"],
  ["/admin/keuangan/pmb", "Aturan & Docs"],
  ["/admin/keuangan/kop", "Kop Surat"],
  ["/admin/keuangan/notulen", "Notulen"],
];

export function TabKeuangan() {
  const path = usePathname();
  const t = useSearchParams().get("t");
  return (
    <nav aria-label="Bagian keuangan" className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1">
      {MENU.map(([href, label]) => {
        const aktif = href === "/admin/keuangan" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={t ? `${href}?t=${t}` : href} aria-current={aktif ? "page" : undefined} className={`pressable inline-flex h-10 shrink-0 items-center justify-center rounded-lg px-4 text-sm font-semibold whitespace-nowrap ${aktif ? "bg-surface shadow-xs" : "text-muted hover:text-ink"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function PilihTahun({ daftar, dipilih }: { daftar: string[]; dipilih: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <label className="inline-flex items-center gap-2 text-sm font-medium">
      Tahun ajaran
      <select
        value={dipilih}
        onChange={(e) => {
          const q = new URLSearchParams(sp);
          q.set("t", e.target.value);
          router.push(`${path}?${q}`);
        }}
        className={inputSm}
      >
        {daftar.map((t) => (
          <option key={t} value={t}>
            {labelTahun(t)}
          </option>
        ))}
      </select>
    </label>
  );
}
