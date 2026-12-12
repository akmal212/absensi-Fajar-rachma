"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import { Camera, Feather } from "lucide-react";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { Avatar } from "@/components/ui/avatar";
import { BANKS } from "@/lib/banks";
import { compressImage } from "@/lib/image";
import { changePassword, saveKontak, saveRekening, uploadFotoProfil } from "./actions";

export function RekeningForm({ bank, noRek, nama }: { bank: string; noRek: string; nama: string }) {
  const [state, action, pending] = useActionState(saveRekening, null);
  const known = BANKS.includes(bank);
  const [sel, setSel] = useState(bank ? (known ? bank : "Lainnya") : "");
  return (
    <form action={action} className="space-y-3">
      <Field label="Bank">
        <select name="bank" value={sel} onChange={(e) => setSel(e.target.value)} required className={inputCls}>
          <option value="" disabled>
            Pilih bank…
          </option>
          {BANKS.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </Field>
      {sel === "Lainnya" && (
        <Field label="Nama bank">
          <input name="bank_lain" defaultValue={known ? "" : bank} required className={inputCls} />
        </Field>
      )}
      <Field label="Nomor rekening" hint="Hanya kamu dan admin yang bisa melihat nomor lengkapnya.">
        <input name="no_rekening" defaultValue={noRek} inputMode="numeric" autoComplete="off" required className={inputCls} />
      </Field>
      <Field label="Nama pemilik rekening">
        <input name="nama_pemilik_rekening" defaultValue={nama} required className={inputCls} />
      </Field>
      <FormMsg state={state} />
      <SubmitBtn pending={pending}>Simpan rekening</SubmitBtn>
    </form>
  );
}

export function KontakForm({ emailNotif, emailGoogle, googleEnabled }: { emailNotif: string; emailGoogle: string; googleEnabled: boolean }) {
  const [state, action, pending] = useActionState(saveKontak, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="Email untuk notifikasi" hint="Kosongkan jika tidak punya. Notifikasi tetap muncul di aplikasi.">
        <input name="email_notifikasi" type="email" defaultValue={emailNotif} className={inputCls} />
      </Field>
      <Field label="Email Google untuk login" hint={googleEnabled ? "Agar bisa masuk dengan tombol 'Masuk dengan Google'." : "Login Google belum diaktifkan admin."}>
        <input name="email_google" type="email" defaultValue={emailGoogle} className={inputCls} />
      </Field>
      <FormMsg state={state} />
      <SubmitBtn pending={pending}>Simpan kontak</SubmitBtn>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="Password lama">
        <input name="lama" type="password" autoComplete="current-password" required className={inputCls} />
      </Field>
      <Field label="Password baru" hint="Minimal 6 karakter.">
        <input name="baru" type="password" autoComplete="new-password" required minLength={6} className={inputCls} />
      </Field>
      <Field label="Ulangi password baru">
        <input name="ulang" type="password" autoComplete="new-password" required className={inputCls} />
      </Field>
      <FormMsg state={state} />
      <SubmitBtn pending={pending}>Ganti password</SubmitBtn>
    </form>
  );
}

export function FotoProfil({ name, src }: { name: string; src: string }) {
  const [state, action, pending] = useActionState(uploadFotoProfil, null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col items-center">
      <label className="relative cursor-pointer" aria-label="Ganti foto profil">
        <Avatar name={name} src={src} size={84} />
        <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-brand text-white ring-2 ring-white">
          <Camera className="size-4" />
        </span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={pending || busy}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            try {
              const small = await compressImage(f, 400, 0.7);
              const fd = new FormData();
              fd.set("foto", small, "profil.jpg");
              startTransition(() => action(fd));
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {(pending || busy) && <p className="mt-2 text-xs text-muted">Mengunggah…</p>}
      <div className="mt-2 w-full">
        <FormMsg state={state} />
      </div>
    </div>
  );
}

/** Toggle Mode Ringan: disimpan di cookie agar server langsung merender versi ringan. */
export function LiteToggle() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => setOn(document.documentElement.dataset.lite === "1"), []);
  function set(v: boolean) {
    setOn(v);
    document.cookie = `lite=${v ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
    if (v) document.documentElement.setAttribute("data-lite", "1");
    else document.documentElement.removeAttribute("data-lite");
  }
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
        <Feather className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">Mode Ringan</p>
        <p className="text-xs/4 text-muted">Matikan animasi, bayangan & dekorasi. Cocok untuk HP spek rendah / sinyal lemah.</p>
      </div>
      <button
        role="switch"
        aria-checked={!!on}
        aria-label="Mode Ringan"
        onClick={() => set(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}
