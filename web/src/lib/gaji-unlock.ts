import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "gaji_unlock";
export const UNLOCK_MENIT = 15;

function secret() {
  const s = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET belum diatur");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("hex");

/** Buat cookie unlock gaji untuk admin `pid`, berlaku UNLOCK_MENIT menit. */
export async function setGajiUnlock(pid: string) {
  const exp = Date.now() + UNLOCK_MENIT * 60_000;
  const payload = `${pid}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: UNLOCK_MENIT * 60,
  });
}

export async function clearGajiUnlock() {
  (await cookies()).delete(COOKIE);
}

export async function isGajiUnlocked(pid: string) {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const i = v.lastIndexOf(".");
  const payload = v.slice(0, i);
  const sig = v.slice(i + 1);
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const [id, exp] = payload.split(".");
  return id === pid && Number(exp) > Date.now();
}
