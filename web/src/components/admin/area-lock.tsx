"use client";
import { PasswordInput } from "@/components/ui/password-input";
import { useActionState, useTransition } from "react";
import { Lock, LockKeyhole } from "lucide-react";
import { FormMsg, SubmitBtn } from "@/components/ui/form";
import { bukaGaji, kunciGaji } from "@/app/admin/gaji/actions";

/** Tampilan terkunci untuk admin (Gaji, Pengaturan). Tidak ada data area itu yang dikirim ke browser. */
export function AreaLock({ judul = "Bagian ini terkunci" }: { judul?: string }) {
  const [state, action, pending] = useActionState(bukaGaji, null);
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none select-none space-y-3 blur-md">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-24 p-4">
              <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="mt-4 h-6 w-32 rounded bg-slate-300 dark:bg-slate-600" />
            </div>
          ))}
        </div>
        <div className="card space-y-3 p-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 rounded bg-slate-200 dark:bg-slate-700" />
          ))}
        </div>
      </div>
      <div className="absolute inset-0 grid place-items-start justify-items-center pt-10">
        <form action={action} className="card w-full max-w-sm space-y-3 p-6 shadow-lg">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="size-5 text-brand-700" /> {judul}
          </div>
          <p className="text-sm text-muted">Masukkan password yayasan untuk membuka. Akan terkunci lagi otomatis setelah ±15 menit.</p>
          <PasswordInput name="password" required autoComplete="off" placeholder="Password yayasan" />
          <FormMsg state={state} />
          <SubmitBtn pending={pending}>Buka</SubmitBtn>
        </form>
      </div>
    </div>
  );
}

/** Tombol di sidebar: kunci lagi area gaji dan pengaturan sebelum 15 menit habis. */
export function KunciKembali() {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => void (await kunciGaji()))}
      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/15 disabled:opacity-50"
    >
      <LockKeyhole className="size-4" /> Kunci gaji &amp; pengaturan
    </button>
  );
}
