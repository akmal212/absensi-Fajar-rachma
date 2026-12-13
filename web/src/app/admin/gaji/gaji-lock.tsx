"use client";
import { useActionState } from "react";
import { Lock } from "lucide-react";
import { FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { bukaGaji } from "./actions";

/** Tampilan terkunci untuk admin. Tidak ada data gaji yang dikirim ke browser. */
export function GajiLock() {
  const [state, action, pending] = useActionState(bukaGaji, null);
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none select-none space-y-3 blur-md">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-24 p-4">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-32 rounded bg-slate-300" />
            </div>
          ))}
        </div>
        <div className="card space-y-3 p-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 rounded bg-slate-200" />
          ))}
        </div>
      </div>
      <div className="absolute inset-0 grid place-items-start justify-items-center pt-10">
        <form action={action} className="card w-full max-w-sm space-y-3 p-6 shadow-lg">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="size-5 text-brand-700" /> Bagian gaji terkunci
          </div>
          <p className="text-sm text-muted">Masukkan password yayasan untuk membuka. Akan terkunci lagi otomatis setelah ±15 menit.</p>
          <input type="password" name="password" required autoComplete="off" placeholder="Password yayasan" className={inputCls} />
          <FormMsg state={state} />
          <SubmitBtn pending={pending}>Buka gaji</SubmitBtn>
        </form>
      </div>
    </div>
  );
}
