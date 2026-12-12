import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPegawai, type Pegawai } from "./repo/pegawai";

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

export async function requireAdmin() {
  const p = await requireUser();
  if (p.role !== "admin") redirect("/beranda");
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
  if (p.role !== "admin") throw new HttpError(403, "Khusus admin");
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
