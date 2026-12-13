import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPegawai, type Pegawai } from "./repo/pegawai";
import { isGajiUnlocked } from "./gaji-unlock";

/**
 * Pegawai yang sedang login, dibaca ulang dari sheet setiap request
 * (jadi perubahan role / nonaktif di sheet langsung berlaku).
 */
export async function currentUser(): Promise<Pegawai | null> {
  const s = await auth();
  const id = s?.user?.id;
  if (!id) return null;
  const p = await getPegawai(id);
  return p && p.aktif ? p : null;
}

export async function requireUser() {
  const p = await currentUser();
  if (!p) redirect("/login");
  return p;
}

/** Akun masih memakai password bawaan (= NIP): wajib diganti sebelum memakai aplikasi. */
export const mustChangePassword = (p: Pick<Pegawai, "password_hash">) => !p.password_hash;

/** Staf = admin atau yayasan (boleh masuk panel /admin). */
export const isStaff = (p: Pick<Pegawai, "role">) => p.role === "admin" || p.role === "yayasan";

export async function requireStaff() {
  const p = await requireUser();
  if (!isStaff(p)) redirect("/beranda");
  return p;
}

/** Khusus yayasan (role tertinggi). */
export async function requireYayasan() {
  const p = await requireUser();
  if (p.role !== "yayasan") redirect(isStaff(p) ? "/admin" : "/beranda");
  return p;
}

/** Untuk server action: staf (admin/yayasan). Melempar error bila bukan. */
export async function actionStaff() {
  const p = await currentUser();
  if (!p || !isStaff(p)) throw new Error("Khusus admin");
  return p;
}

/** Untuk server action: khusus yayasan. */
export async function actionYayasan() {
  const p = await currentUser();
  if (!p || p.role !== "yayasan") throw new Error("Khusus yayasan");
  return p;
}

/** Akses gaji: yayasan, atau admin yang sudah memasukkan password yayasan (cookie unlock). */
export async function hasGajiAccess(p: Pegawai) {
  if (p.role === "yayasan") return true;
  if (p.role !== "admin") return false;
  return isGajiUnlocked(p.id);
}

export async function actionGaji() {
  const p = await actionStaff();
  if (!(await hasGajiAccess(p))) throw new Error("Bagian gaji terkunci. Masukkan password yayasan.");
  return p;
}

/* Untuk API route */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function apiUser() {
  const p = await currentUser();
  if (!p) throw new HttpError(401, "Silakan login dulu");
  return p;
}

export async function apiAdmin() {
  const p = await apiUser();
  if (!isStaff(p)) throw new HttpError(403, "Khusus admin");
  return p;
}

/** Bungkus handler API: ubah error jadi JSON yang rapi. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      if (e && typeof e === "object" && "issues" in e)
        return Response.json({ error: "Data tidak valid", detail: (e as { issues: unknown }).issues }, { status: 400 });
      console.error(e);
      const msg = e instanceof Error ? e.message : "Terjadi kesalahan";
      return Response.json({ error: msg }, { status: 500 });
    }
  };
}
