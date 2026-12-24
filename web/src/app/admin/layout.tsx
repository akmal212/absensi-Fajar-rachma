/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Menu, Smartphone } from "lucide-react";
import { KunciKembali } from "@/components/admin/area-lock";
import { AdminNav } from "@/components/admin/nav";
import { Avatar } from "@/components/ui/avatar";
import { DisplayIcons } from "@/components/ui/display-toggles";
import { listIzin } from "@/lib/repo/izin";
import { getBranding } from "@/lib/repo/settings";
import { PasswordBanner } from "@/components/password-banner";
import { hasGajiAccess, requireStaff } from "@/lib/session";
import { fileUrl } from "@/lib/ui";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff();
  const gajiTerbuka = await hasGajiAccess(me);
  const [b, menunggu] = await Promise.all([getBranding(), listIzin({ status: "Menunggu" })]);
  const badges = { "/admin/izin": menunggu.length };

  const brand = (
    <Link href="/admin" className="flex items-center gap-2.5 px-2">
      <img src={b.logo} alt="" width={36} height={36} className="size-9 rounded-xl border border-line bg-white object-contain p-0.5" />
      <div className="leading-tight">
        <p className="font-bold tracking-tight">{b.name}</p>
        <p className="text-xs text-muted">{me.role === "yayasan" ? "Panel Yayasan" : "Panel Admin"}</p>
      </div>
    </Link>
  );
  const footer = (
    <div className="space-y-0.5 border-t border-line pt-2">
      <AdminNav bawah role={me.role} gajiTerbuka={gajiTerbuka} />
      {me.role === "admin" && gajiTerbuka && <KunciKembali />}
      <Link href="/beranda" className="flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50">
        <Smartphone className="size-[18px]" /> Tampilan guru
      </Link>
      <div className="!mt-2 flex items-center gap-2 border-t border-line pt-2">
        <Link href="/profil" className="flex min-w-0 flex-1 items-center gap-2 rounded-xl p-1 hover:bg-brand-50">
          <Avatar name={me.nama} src={fileUrl(me.foto_profil)} size={32} />
          <span className="truncate text-sm font-medium">{me.nama}</span>
        </Link>
        <DisplayIcons tone="plain" className="shrink-0 [&>button]:size-9" />
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-3 border-r border-line bg-surface p-4 lg:flex">
        {brand}
        <nav className="flex-1 overflow-y-auto" aria-label="Menu admin">
          <AdminNav badges={badges} role={me.role} gajiTerbuka={gajiTerbuka} />
        </nav>
        {footer}
      </aside>

      {/* Header HP / tablet */}
      <details className="group sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md lg:hidden">
        <summary className="flex list-none items-center justify-between p-3 [&::-webkit-details-marker]:hidden">
          {brand}
          <span className="grid size-10 place-items-center rounded-xl border border-line" aria-label="Menu">
            <Menu className="size-5" />
          </span>
        </summary>
        <nav className="max-h-[75dvh] overflow-y-auto p-3 pt-0" aria-label="Menu admin">
          <AdminNav badges={badges} role={me.role} gajiTerbuka={gajiTerbuka} />
          <div className="mt-3">{footer}</div>
        </nav>
      </details>

      <main className="min-w-0 flex-1 p-4 lg:p-8">
        {!me.password_hash && <PasswordBanner className="mb-4" />}
        {children}
      </main>
    </div>
  );
}
