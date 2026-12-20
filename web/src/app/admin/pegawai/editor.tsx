"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { KeyRound, Pencil, UserPlus } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnPrimary } from "@/components/admin/ui";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { BANKS } from "@/lib/banks";
import { resetPassword, simpanPegawai } from "./actions";

export type PegawaiRow = {
  id: string;
  id_login: string;
  nama: string;
  jabatan: string;
  role: string;
  email_google: string;
  email_notifikasi: string;
  bank: string;
  no_rekening: string;
  nama_pemilik_rekening: string;
  finger_id: string;
  device_id: string;
  aktif: boolean;
  unit: string;
};

export function PegawaiEditor({ p, bisaAturRole = false, tampilRekening = true }: { p?: PegawaiRow; bisaAturRole?: boolean; tampilRekening?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(simpanPegawai, null);
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);

  return (
    <>
      {p ? (
        <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg hover:bg-brand-50" aria-label={`Edit ${p.nama}`}>
          <Pencil className="size-4" />
        </button>
      ) : (
        <button onClick={() => setOpen(true)} className={btnPrimary}>
          <UserPlus className="size-4" /> Tambah pegawai
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={p ? `Edit ${p.nama}` : "Tambah pegawai"} wide>
        <form action={action} className="grid gap-3 sm:grid-cols-2">
          {p && <input type="hidden" name="id" value={p.id} />}
          <Field label="ID" hint={p ? undefined : "Password awal = ID"}>
            <input name="id_login" defaultValue={p?.id_login} required className={inputCls} />
          </Field>
          <Field label="Nama lengkap">
            <input name="nama" defaultValue={p?.nama} required className={inputCls} />
          </Field>
          <Field label="Jabatan">
            <input name="jabatan" defaultValue={p?.jabatan} placeholder="Guru Matematika" className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            {bisaAturRole ? (
              <Field label="Role">
                <select name="role" defaultValue={p?.role ?? "guru"} className={inputCls}>
                  <option value="guru">Guru</option>
                  <option value="admin">Admin</option>
                  <option value="yayasan">Yayasan</option>
                </select>
              </Field>
            ) : (
              <input type="hidden" name="role" value="guru" />
            )}
            <Field label="Status">
              <select name="aktif" defaultValue={p && !p.aktif ? "Tidak" : "Ya"} className={inputCls}>
                <option value="Ya">Aktif</option>
                <option value="Tidak">Nonaktif</option>
              </select>
            </Field>
          </div>
          <Field label="Email Google (cadangan notifikasi)">
            <input name="email_google" type="email" defaultValue={p?.email_google} className={inputCls} />
          </Field>
          <Field label="Email notifikasi">
            <input name="email_notifikasi" type="email" defaultValue={p?.email_notifikasi} className={inputCls} />
          </Field>
          {tampilRekening && (
            <>
              <Field label="Bank">
                <input name="bank" list="bank-list" defaultValue={p?.bank} className={inputCls} />
                <datalist id="bank-list">
                  {BANKS.filter((b) => b !== "Lainnya").map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </Field>
              <Field label="No. rekening">
                <input name="no_rekening" inputMode="numeric" defaultValue={p?.no_rekening} className={inputCls} />
              </Field>
              <Field label="Nama pemilik rekening">
                <input name="nama_pemilik_rekening" defaultValue={p?.nama_pemilik_rekening} className={inputCls} />
              </Field>
            </>
          )}
          <Field label="Unit" hint="Menentukan jam kerja dan warna">
            <select name="unit" defaultValue={p?.unit ?? ""} className={inputCls}>
              <option value="">— Tanpa unit (pengaturan umum) —</option>
              <option value="TK">TK</option>
              <option value="KB">KB</option>
              <option value="TPQ">TPQ</option>
            </select>
          </Field>
          <Field label="Finger ID (sidik jari)" hint="Nomor slot di sensor AS608 (0–161)">
            <input name="finger_id" inputMode="numeric" defaultValue={p?.finger_id} className={inputCls} />
          </Field>
          <div className="space-y-3 sm:col-span-2">
            <FormMsg state={state} />
            <SubmitBtn pending={pending}>Simpan</SubmitBtn>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function ResetPasswordBtn({ id, nama }: { id: string; nama: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!confirm(`Reset password ${nama} menjadi ID-nya?`)) return;
        start(async () => {
          const r = await resetPassword(id);
          alert(r.error ?? r.ok);
        });
      }}
      className="grid size-9 place-items-center rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/15 disabled:opacity-50"
      aria-label={`Reset password ${nama}`}
      title="Reset password"
    >
      <KeyRound className="size-4" />
    </button>
  );
}
