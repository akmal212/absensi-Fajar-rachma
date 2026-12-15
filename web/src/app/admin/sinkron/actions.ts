"use server";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/repo/audit";
import { actionStaff, actionYayasan } from "@/lib/session";
import { runSync, type SyncSummary } from "@/lib/sync";

export type SinkronState = { error: string } | { ok: string; summary: SyncSummary };

const ringkas = (s: SyncSummary) =>
  `Dikirim ke Sheets: ${s.appended} baru, ${s.updated} diubah, ${s.deleted} dihapus. Diambil dari Sheets: ${s.inserted} baris. Konflik (Sheets menang): ${s.conflicts}. ${(s.ms / 1000).toFixed(1)} dtk.`;

async function jalankan(reason: string, wipe: boolean, me: { nama: string; id: string }): Promise<SinkronState> {
  try {
    const s = await runSync({ reason, wipe: wipe || undefined });
    await audit(me, wipe ? "Kosongkan buffer Neon" : "Sinkron Sheets–Neon", "Sinkron", null, ringkas(s));
    revalidatePath("/admin/sinkron");
    if (s.errors.length) return { error: `Sebagian tab gagal: ${s.errors.join("; ")}` };
    return { ok: wipe ? `Buffer dikosongkan setelah sinkron. ${ringkas(s)}` : ringkas(s), summary: s };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Sinkron gagal" };
  }
}

export async function sinkronSekarang(): Promise<SinkronState> {
  return jalankan("manual", false, await actionStaff());
}

/** Sinkron dulu supaya tidak ada data yang hilang, lalu kosongkan Neon (dimuat ulang dari Sheets saat dibaca). */
export async function kosongkanBuffer(): Promise<SinkronState> {
  return jalankan("manual-kosongkan", true, await actionYayasan());
}
