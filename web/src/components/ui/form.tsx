export const inputCls =
  "w-full h-12 rounded-xl border border-line bg-white px-4 outline-none focus:border-brand focus:ring-4 focus:ring-brand-100 disabled:bg-slate-50";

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
    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
  ) : state.ok ? (
    <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.ok}</p>
  ) : null;
}

export function SubmitBtn({ pending, children, className = "" }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button disabled={pending} className={`pressable h-12 w-full rounded-xl bg-brand font-semibold text-white disabled:opacity-60 ${className}`}>
      {pending ? "Menyimpan…" : children}
    </button>
  );
}
