import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { findByNip, verifyPassword } from "@/lib/repo/pegawai";

class LoginGagal extends CredentialsSignin {
  code = "nip-atau-password-salah";
}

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
