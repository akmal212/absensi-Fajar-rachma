"use client";
import { startTransition, useActionState, useState } from "react";
import { Camera } from "lucide-react";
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

export function KontakForm({ emailNotif }: { emailNotif: string }) {
  const [state, action, pending] = useActionState(saveKontak, null);
  return (
    <form action={action} className="space-y-3">
      <Field label="Email untuk notifikasi" hint="Opsional. Kosongkan jika tidak punya: notifikasi tetap muncul di aplikasi.">
        <input name="email_notifikasi" type="email" defaultValue={emailNotif} className={inputCls} />
      </Field>
      <FormMsg state={state} />
      <SubmitBtn pending={pending}>Simpan email</SubmitBtn>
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
        <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-brand text-white ring-2 ring-surface">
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
