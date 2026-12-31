"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { clearGajiUnlock } from "@/lib/gaji-unlock";

export async function loginId(_: string | null, form: FormData) {
  await clearGajiUnlock();
  try {
    await signIn("credentials", {
      id: form.get("id"),
      password: form.get("password"),
      redirectTo: "/",
    });
    return null;
  } catch (e) {
    if (e instanceof AuthError && (e as { code?: string }).code === "terlalu-banyak-percobaan") return "Terlalu banyak percobaan gagal. Coba lagi sekitar 10 menit lagi.";
    // Galat server (Sheets/Neon) dibungkus NextAuth jadi CallbackRouteError dan sudah dicatatnya di log.
    if (e instanceof AuthError && e.type === "CallbackRouteError") return "Server sedang bermasalah. Tunggu sebentar lalu coba lagi.";
    if (e instanceof AuthError) return "ID atau password salah, atau akun nonaktif.";
    throw e; // redirect sukses dilempar sebagai error khusus Next.js
  }
}
