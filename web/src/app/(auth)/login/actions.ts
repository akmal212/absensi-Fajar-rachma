"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { clearGajiUnlock } from "@/lib/gaji-unlock";

export async function loginNip(_: string | null, form: FormData) {
  await clearGajiUnlock();
  try {
    await signIn("credentials", {
      nip: form.get("nip"),
      password: form.get("password"),
      redirectTo: "/",
    });
    return null;
  } catch (e) {
    if (e instanceof AuthError && (e as { code?: string }).code === "terlalu-banyak-percobaan") return "Terlalu banyak percobaan gagal. Coba lagi sekitar 10 menit lagi.";
    if (e instanceof AuthError) return "NIP atau password salah, atau akun nonaktif.";
    throw e; // redirect sukses dilempar sebagai error khusus Next.js
  }
}
