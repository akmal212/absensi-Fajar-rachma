"use client";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const inputCls =
  "w-full h-12 rounded-xl border border-line bg-surface px-4 outline-none transition-all duration-150 focus:border-brand focus:ring-4 focus:ring-brand-100 disabled:bg-surface-2";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export type FormState = { ok?: string; error?: string } | null;

// Hasil yang sudah ditampilkan. Formulir di dalam modal dipasang ulang tiap dibuka, sedangkan hasil lamanya masih tersimpan.
const sudahTampil = new WeakSet<object>();

export function FormMsg({ state }: { state: FormState }) {
  // Pesan sukses tampil sebagai toast (tidak menggeser tata letak); galat tetap di tempat.
  useEffect(() => {
    if (!state?.ok || sudahTampil.has(state)) return;
    sudahTampil.add(state);
    toast.success(state.ok);
  }, [state]);
  if (!state?.error) return null;
  return (
    <p role="alert" className="pop-in rounded-xl bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300 border border-red-100">{state.error}</p>
  );
}

export function SubmitBtn({ pending, children, className = "" }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <Button type="submit" disabled={pending} className={cn("pressable h-12 w-full gap-2 rounded-xl bg-brand text-base font-semibold text-white shadow-sm hover:bg-brand-600 disabled:opacity-60", className)}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending ? "Menyimpan…" : children}
    </Button>
  );
}
