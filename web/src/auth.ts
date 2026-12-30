import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { catat, hapusBatas, ipDari, penuh } from "@/lib/batas";
import { findByLoginId, verifyPassword } from "@/lib/repo/pegawai";
import { maybeSync } from "@/lib/sync";

class LoginGagal extends CredentialsSignin {
  code = "id-atau-password-salah";
}

class LoginDibatasi extends CredentialsSignin {
  code = "terlalu-banyak-percobaan";
}

/**
 * Pembatas login: 5 kali gagal per ID, dan 30 per IP (longgar, karena satu WiFi sekolah dipakai banyak guru),
 * dalam 10 menit. Lihat lib/batas.ts.
 */
const MAKS_GAGAL_ID = 5;
const MAKS_GAGAL_IP = 30;
const JENDELA_MS = 10 * 60_000;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: { id: {}, password: {} },
      async authorize(c, req) {
        const loginId = String(c?.id ?? "").trim();
        const password = String(c?.password ?? "");
        if (!loginId || !password) throw new LoginGagal();
        const kunciId = `login:${loginId}`;
        const kunciIp = `login-ip:${ipDari(req)}`;
        if (penuh(kunciId, MAKS_GAGAL_ID) || penuh(kunciIp, MAKS_GAGAL_IP)) throw new LoginDibatasi();
        const p = await findByLoginId(loginId);
        if (!p || !p.aktif || !(await verifyPassword(p, password))) {
          catat(kunciId, JENDELA_MS);
          catat(kunciIp, JENDELA_MS);
          throw new LoginGagal();
        }
        hapusBatas(kunciId);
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
