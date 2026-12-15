import type { Metadata } from "next";
import { Download, KeyRound, Landmark, LogOut, Mail } from "lucide-react";
import { BackHeader } from "@/components/guru/back-header";
import { requireUser } from "@/lib/session";
import { fileUrl } from "@/lib/ui";
import { logout } from "./actions";
import { LiteToggle, ThemeToggle } from "@/components/ui/display-toggles";
import { FotoProfil, KontakForm, PasswordForm, RekeningForm } from "./forms";

export const metadata: Metadata = { title: "Profil" };

function Section({ icon: Icon, title, children, open = false }: { icon: typeof Mail; title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="card group overflow-hidden">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold [&::-webkit-details-marker]:hidden">
        <span className="grid size-10 place-items-center rounded-full bg-brand-50 text-brand-700">
          <Icon className="size-5" />
        </span>
        <span className="flex-1">{title}</span>
        <span className="text-muted transition-transform group-open:rotate-90" aria-hidden>
          ›
        </span>
      </summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}

export default async function Profil() {
  const me = await requireUser();
  return (
    <main>
      <BackHeader title="Profil" />
      <div className="space-y-3 px-4 pt-4">
        <section className="card p-5 text-center">
          <FotoProfil name={me.nama} src={fileUrl(me.foto_profil)} />
          <h2 className="mt-3 text-lg font-bold">{me.nama}</h2>
          <p className="text-sm text-muted">
            {me.jabatan || (me.role === "yayasan" ? "Yayasan" : me.role === "admin" ? "Admin" : "Guru")} · ID {me.id_login}
          </p>
          {!me.password_hash && (
            <p className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">Kamu masih memakai password awal (ID). Segera ganti password.</p>
          )}
        </section>

        <section className="card space-y-4 p-4">
          <ThemeToggle />
          <LiteToggle />
        </section>

        <Section icon={Landmark} title="Rekening gaji" open={!me.no_rekening}>
          <RekeningForm bank={me.bank} noRek={me.no_rekening} nama={me.nama_pemilik_rekening || me.nama} />
        </Section>
        <Section icon={Mail} title="Email notifikasi">
          <KontakForm emailNotif={me.email_notifikasi} />
        </Section>
        <Section icon={KeyRound} title="Ganti password" open={!me.password_hash}>
          <PasswordForm />
        </Section>

        <a href="/pasang" className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface font-semibold text-slate-700 dark:text-slate-300">
          <Download className="size-5" /> Pasang aplikasi di HP
        </a>

        <form action={logout}>
          <button className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-surface font-semibold text-red-600 dark:text-red-300">
            <LogOut className="size-5" /> Keluar
          </button>
        </form>
      </div>
    </main>
  );
}
