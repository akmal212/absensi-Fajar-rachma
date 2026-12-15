import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { findByNip, verifyPassword } from "@/lib/repo/pegawai";
import { maybeSync } from "@/lib/sync";

class LoginGagal extends CredentialsSignin {
  code = "nip-atau-password-salah";
}

class LoginDibatasi extends CredentialsSignin {
  code = "terlalu-banyak-percobaan";
}

/**
 * Pembatas login best-effort: 5 kali gagal per ID dalam 10 menit. Disimpan di memori instance,
 * jadi hanya memperlambat tebak-tebakan (bukan jaminan penuh di lingkungan serverless).
 */
const gagal = new Map<string, { n: number; sampai: number }>();
const MAKS_GAGAL = 5;
const JENDELA_MS = 10 * 60_000;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: { nip: {}, password: {} },
      async authorize(c) {
        const nip = String(c?.nip ?? "").trim();
        const password = String(c?.password ?? "");
        if (!nip || !password) throw new LoginGagal();
        const g = gagal.get(nip);
        if (g && g.sampai > Date.now() && g.n >= MAKS_GAGAL) throw new LoginDibatasi();
        const p = await findByNip(nip);
        if (!p || !p.aktif || !(await verifyPassword(p, password))) {
          const aktif = g && g.sampai > Date.now();
          gagal.set(nip, { n: (aktif ? g.n : 0) + 1, sampai: aktif ? g.sampai : Date.now() + JENDELA_MS });
          throw new LoginGagal();
        }
        gagal.delete(nip);
        maybeSync("login"); // sinkron Neon↔Sheets di belakang layar, dibatasi satu kali per jeda
        return { id: p.id, name: p.nama, email: p.email_google || null };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.pid = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.pid) session.user.id = token.pid as string;
      return session;
    },
  },
});
