import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/app/(guru)/profil/forms";
import { DisplayIcons } from "@/components/ui/display-toggles";
import { mustChangePassword, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Ganti Password" };

/** Akun yang masih memakai password bawaan (= ID) diarahkan ke sini sebelum bisa memakai aplikasi. */
export default async function GantiPasswordAwal() {
  const me = await requireUser();
  if (!mustChangePassword(me)) redirect("/");
  return (
    <main className="mx-auto max-w-sm px-4 py-10">
      <DisplayIcons tone="plain" className="mb-4 justify-end" />
      <h1 className="text-xl font-bold">Ganti password dulu</h1>
      <p className="mt-1 text-sm text-muted">
        Halo {me.nama}. Password kamu masih sama dengan ID, sehingga mudah ditebak orang lain. Buat password baru (minimal 6 karakter, tidak boleh sama dengan ID).
      </p>
      <div className="card mt-5 p-5">
        <PasswordForm />
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        Sudah berhasil? <Link href="/" className="font-semibold text-brand-700">Lanjut ke aplikasi</Link>
      </p>
    </main>
  );
}
