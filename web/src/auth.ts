import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { findByEmail, findByNip, verifyPassword } from "@/lib/repo/pegawai";

class LoginGagal extends CredentialsSignin {
  code = "nip-atau-password-salah";
}

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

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
        const p = await findByNip(nip);
        if (!p || !p.aktif || !(await verifyPassword(p, password))) throw new LoginGagal();
        return { id: p.id, name: p.nama, email: p.email_google || null };
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      const p = profile?.email ? await findByEmail(profile.email) : null;
      if (!p || !p.aktif || p.role !== "admin" || profile?.email_verified === false) return "/login?error=google-tidak-terdaftar";
      return true;
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile?.email) {
        const p = await findByEmail(profile.email);
        if (p) token.pid = p.id;
      } else if (user?.id) {
        token.pid = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.pid) session.user.id = token.pid as string;
      return session;
    },
  },
});
