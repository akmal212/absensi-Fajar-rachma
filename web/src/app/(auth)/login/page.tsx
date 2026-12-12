import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { googleEnabled } from "@/auth";
import { getBranding } from "@/lib/repo/settings";
import { currentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { LoginForm } from "./login-form";
import { loginGoogle } from "./actions";

export const metadata: Metadata = { title: "Masuk" };

const ERR: Record<string, string> = {
  "google-tidak-terdaftar": "Login Google hanya untuk admin dan email harus terdaftar. Guru masuk dengan NIP dan password.",
  AccessDenied: "Login Google hanya untuk admin dan email harus terdaftar. Guru masuk dengan NIP dan password.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/");
  const [{ error }, b] = await Promise.all([searchParams, getBranding()]);

  return (
    <main className="min-h-dvh flex flex-col">
      <section className="hero-bg text-white px-6 pt-14 pb-24 rounded-b-[2.5rem]">
        <div className="rise mx-auto max-w-sm flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.logo} alt="" width={56} height={56} className="size-14 rounded-2xl bg-white p-1.5 object-contain shadow-sm" />
          <div>
            <p className="text-sm/5 opacity-85">Sistem Absensi</p>
            <h1 className="text-2xl font-bold tracking-tight">{b.name}</h1>
          </div>
        </div>
      </section>

      <section className="-mt-16 px-4 pb-10">
        <div className="card rise rise-1 mx-auto max-w-sm p-6">
          <h2 className="text-lg font-semibold">Masuk ke akunmu</h2>
          <p className="text-sm text-muted mt-1">Gunakan NIP dan password. Akun baru: password awal sama dengan NIP.</p>

          {error && ERR[error] && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{ERR[error]}</p>
          )}

          <LoginForm />

          {googleEnabled && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-line" /> atau <span className="h-px flex-1 bg-line" />
              </div>
              <form action={loginGoogle}>
                <button className="pressable w-full h-12 rounded-xl border border-line bg-white font-medium flex items-center justify-center gap-2">
                  <GoogleIcon /> Masuk admin dengan Google
                </button>
              </form>
            </>
          )}
        </div>
        {db.isLocal() && (
          <p className="mx-auto max-w-sm mt-4 text-xs text-muted text-center">
            Mode development (database lokal). Coba: admin / admin123, atau guru NIP 198701012010011001 (password = NIP).
          </p>
        )}
      </section>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
