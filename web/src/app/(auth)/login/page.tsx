import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DisplayIcons } from "@/components/ui/display-toggles";
import { getBranding } from "@/lib/repo/settings";
import { currentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { LoginForm } from "./login-form";
import { HeroOrnaments, LoginPhoto, PageBackdrop } from "./ornaments";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  const b = await getBranding();

  return (
    <main className="relative isolate min-h-dvh flex flex-col">
      {b.loginBg ? <LoginPhoto src={b.loginBg} /> : <PageBackdrop />}
      <section className={`hero-bg ${b.loginBg ? "has-photo " : ""}relative text-white px-6 pt-14 pb-24 rounded-b-[2.5rem]`}>
        <HeroOrnaments />
        <DisplayIcons className="absolute right-4 top-[max(env(safe-area-inset-top),1rem)] z-10" />
        <div className="rise relative mx-auto max-w-sm flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.logo} alt="" width={56} height={56} className="size-14 rounded-2xl bg-white p-1.5 object-contain shadow-sm" />
          <div>
            <p className="text-sm/5 opacity-85">Sistem Absensi</p>
            <h1 className="text-2xl font-bold tracking-tight">{b.name}</h1>
          </div>
        </div>
      </section>

      <section className="relative z-10 -mt-16 px-4 pb-10 flex-1">
        <div className="card rise rise-1 mx-auto max-w-sm p-6">
          <h2 className="text-lg font-semibold">Masuk ke akunmu</h2>
          <p className="text-sm text-muted mt-1">Gunakan ID dan password. Akun baru: password awal sama dengan ID.</p>

          <LoginForm />
        </div>
        {db.isLocal() && (
          <p className="mx-auto max-w-sm mt-4 text-xs text-muted text-center">
            Mode development (database lokal). Coba: admin / admin123, atau guru ID 198701012010011001 (password = ID).
          </p>
        )}
      </section>

      <div className="px-4 pb-4">
        <a href="/pasang" className="pressable mx-auto flex h-11 max-w-sm items-center justify-center rounded-xl border border-line bg-surface text-sm font-semibold text-slate-700 dark:text-slate-300">
          Pasang aplikasi di HP
        </a>
      </div>
      <footer className="px-4 pb-6 text-center text-xs text-muted">
        {b.name} · Sistem Absensi · {new Date().getFullYear()}
      </footer>
    </main>
  );
}
