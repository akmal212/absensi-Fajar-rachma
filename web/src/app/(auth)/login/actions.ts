"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export async function loginNip(_: string | null, form: FormData) {
  try {
    await signIn("credentials", {
      nip: form.get("nip"),
      password: form.get("password"),
      redirectTo: "/",
    });
    return null;
  } catch (e) {
    if (e instanceof AuthError) return "NIP atau password salah, atau akun nonaktif.";
    throw e; // redirect sukses dilempar sebagai error khusus Next.js
  }
}

export async function loginGoogle() {
  await signIn("google", { redirectTo: "/" });
}
