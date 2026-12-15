"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { signOut } from "@/auth";
import { clearGajiUnlock } from "@/lib/gaji-unlock";
import type { FormState } from "@/components/ui/form";
import { BANKS } from "@/lib/banks";
import { driveLink, fileFromForm, saveFile } from "@/lib/files";
import { audit } from "@/lib/repo/audit";
import { hashPassword, maskRekening, updatePegawai, verifyPassword } from "@/lib/repo/pegawai";
import { currentUser } from "@/lib/session";

async function me() {
  const p = await currentUser();
  if (!p) throw new Error("Sesi habis, silakan login ulang.");
  return p;
}

const Rek = z.object({
  bank: z.string().refine((b) => BANKS.includes(b), "Pilih bank"),
  bank_lain: z.string().max(60).optional(),
  no_rekening: z.string().transform((s) => s.replace(/[\s.-]/g, "")).pipe(z.string().regex(/^\d{5,20}$/, "Nomor rekening harus 5–20 digit angka")),
  nama_pemilik_rekening: z.string().trim().min(2, "Isi nama pemilik rekening").max(80),
});

export async function saveRekening(_: FormState, form: FormData): Promise<FormState> {
  const p = await me();
  const r = Rek.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const bank = r.data.bank === "Lainnya" ? (r.data.bank_lain?.trim() || "") : r.data.bank;
  if (!bank) return { error: "Tulis nama bank" };
  await updatePegawai(p.id, { bank, no_rekening: r.data.no_rekening, nama_pemilik_rekening: r.data.nama_pemilik_rekening });
  await audit(p, "Ubah rekening (oleh pegawai)", `${p.nama} (${p.id})`, `${p.bank} ${maskRekening(p.no_rekening)}`, `${bank} ${maskRekening(r.data.no_rekening)}`);
  revalidatePath("/profil");
  return { ok: "Rekening tersimpan." };
}

const Kontak = z.object({ email_notifikasi: z.union([z.literal(""), z.email("Email tidak valid")]) });

export async function saveKontak(_: FormState, form: FormData): Promise<FormState> {
  const p = await me();
  const r = Kontak.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  await updatePegawai(p.id, { email_notifikasi: r.data.email_notifikasi.toLowerCase() });
  revalidatePath("/profil");
  return { ok: "Email tersimpan." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const p = await me();
  const lama = String(form.get("lama") ?? "");
  const baru = String(form.get("baru") ?? "");
  if (!(await verifyPassword(p, lama))) return { error: "Password lama salah." };
  if (baru.length < 6) return { error: "Password baru minimal 6 karakter." };
  if (baru === p.id_login) return { error: "Password baru jangan sama dengan ID." };
  if (baru !== form.get("ulang")) return { error: "Ulangi password tidak sama." };
  await updatePegawai(p.id, { password_hash: await hashPassword(baru) });
  revalidatePath("/", "layout");
  return { ok: "Password berhasil diganti." };
}

export async function uploadFotoProfil(_: FormState, form: FormData): Promise<FormState> {
  const p = await me();
  try {
    const f = await fileFromForm(form, "foto", 300);
    if (!f || !f.mime.startsWith("image/")) return { error: "Pilih foto dulu." };
    const id = await saveFile({ ...f, name: `profil_${p.id_login}.jpg`, folder: ["Foto Profil"] });
    await updatePegawai(p.id, { foto_profil: driveLink(id) });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal upload" };
  }
  revalidatePath("/", "layout");
  return { ok: "Foto profil diperbarui." };
}

export async function logout() {
  await clearGajiUnlock();
  await signOut({ redirectTo: "/login" });
}
