import { Loader2 } from "lucide-react";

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

export function FormMsg({ state }: { state: FormState }) {
  if (!state) return null;
  return state.error ? (
    <p role="alert" className="pop-in rounded-xl bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300 border border-red-100">{state.error}</p>
  ) : state.ok ? (
    <p role="status" className="pop-in rounded-xl bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300 border border-emerald-100">{state.ok}</p>
  ) : null;
}

export function SubmitBtn({ pending, children, className = "" }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button disabled={pending} className={`pressable inline-flex items-center justify-center gap-2 h-12 w-full rounded-xl bg-brand font-semibold text-white shadow-sm disabled:opacity-60 ${className}`}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {pending ? "Menyimpan…" : children}
    </button>
  );
}
