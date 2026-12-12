"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginNip } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(loginNip, null);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="mt-5 space-y-4">
      <label className="block">
        <span className="text-sm font-medium">NIP</span>
        <input
          name="nip"
          required
          autoComplete="username"
          inputMode="text"
          className="mt-1.5 w-full h-12 rounded-xl border border-line bg-white px-4 outline-none transition-all duration-150 focus:border-brand focus:ring-4 focus:ring-brand-100"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Password</span>
        <div className="relative mt-1.5">
          <input
            name="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            className="w-full h-12 rounded-xl border border-line bg-white pl-4 pr-12 outline-none transition-all duration-150 focus:border-brand focus:ring-4 focus:ring-brand-100"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
            className="pressable absolute inset-y-0 right-0 w-12 grid place-items-center text-muted hover:text-ink"
          >
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
      </label>
      {error && (
        <p role="alert" className="pop-in rounded-xl border border-red-100 bg-red-50 text-red-700 text-sm px-3 py-2">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="pressable inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-brand text-white font-semibold shadow-sm disabled:opacity-60"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
