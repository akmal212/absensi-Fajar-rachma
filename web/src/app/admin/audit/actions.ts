"use server";
import { revalidatePath } from "next/cache";
import { previewArchive, runMonthlyArchive, validateRange } from "@/lib/archive";
import { currentUser } from "@/lib/session";

async function admin() {
  const p = await currentUser();
  if (!p || p.role !== "admin") throw new Error("Khusus admin");
  return p;
}

export type PreviewState = { error: string } | { counts: Record<string, number> };
export type ArsipState = { error: string } | { ok: string };

export async function previewArsip(dari: string, sampai: string): Promise<PreviewState> {
  await admin();
  const bad = validateRange({ dari, sampai });
  if (bad) return { error: bad };
  return { counts: await previewArchive({ dari, sampai }) };
}

export async function jalankanArsip(dari: string, sampai: string): Promise<ArsipState> {
  const me = await admin();
  const r = await runMonthlyArchive({ dari, sampai }, { nama: me.nama, id: me.id });
  revalidatePath("/admin/audit");
  if (!r.ok) return { error: r.error };
  const n = Object.values(r.dihapus).reduce((a, b) => a + b, 0);
  return { ok: `Arsip terkirim ke ${r.penerima} email admin. ${n} baris log dikosongkan.` };
}
