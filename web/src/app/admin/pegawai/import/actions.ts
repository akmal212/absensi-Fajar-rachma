"use server";
import { revalidatePath } from "next/cache";
import { db, newId } from "@/lib/db";
import { parseCsv, validateImport, type ImportRow } from "@/lib/import-pegawai";
import { audit } from "@/lib/repo/audit";
import { listPegawai, PASS_DEFAULT } from "@/lib/repo/pegawai";
import { currentUser, isStaff } from "@/lib/session";

export type ImportState = { error?: string; rows?: ImportRow[]; done?: number; fileName?: string } | null;

/** Tahap 1 (pratinjau) dan tahap 2 (simpan, jika konfirmasi=1). Dicek ulang di server setiap kali. */
export async function importPegawai(_: ImportState, form: FormData): Promise<ImportState> {
  const me = await currentUser();
  if (!me || !isStaff(me)) return { error: "Khusus admin." };

  const f = form.get("file");
  if (!(f instanceof File) || f.size === 0) return { error: "Pilih file CSV dulu." };
  if (f.size > 1024 * 1024) return { error: "File terlalu besar (maksimal 1 MB)." };
  if (!/\.(csv|txt)$/i.test(f.name)) return { error: "Gunakan file .csv. Di Excel: Simpan Sebagai → CSV (pemisah koma/titik koma)." };

  const text = new TextDecoder("utf-8").decode(await f.arrayBuffer());
  const all = await listPegawai({ fresh: true });
  const v = validateImport(
    parseCsv(text),
    new Set(all.map((p) => p.id_login)),
    new Set(all.filter((p) => p.aktif && p.finger_id !== "").map((p) => p.finger_id)),
  );
  if ("error" in v) return { error: v.error };
  const rows = v.rows.map((r) =>
    me.role !== "yayasan" && r.status === "baru" && r.data.role !== "guru"
      ? { ...r, status: "error" as const, pesan: "Hanya yayasan yang boleh menambah akun admin/yayasan" }
      : r,
  );

  if (form.get("konfirmasi") !== "1") return { rows, fileName: f.name };

  const baru = rows.filter((r) => r.status === "baru");
  if (!baru.length) return { error: "Tidak ada baris baru yang bisa disimpan.", rows, fileName: f.name };
  await db.append(
    "Pegawai",
    ...baru.map((r) => ({ id: newId("P"), aktif: "Ya", password_hash: PASS_DEFAULT, ...r.data })),
  );
  await audit(me, "Import pegawai (CSV)", f.name, null, { ditambah: baru.length, dilewati: rows.filter((r) => r.status === "lewati").length, error: rows.filter((r) => r.status === "error").length });
  revalidatePath("/admin/pegawai");
  return { done: baru.length, rows, fileName: f.name };
}
