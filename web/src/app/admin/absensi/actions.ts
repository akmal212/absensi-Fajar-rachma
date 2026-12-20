"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { statusMasuk, statusPulang } from "@/lib/attendance";
import { db, newId } from "@/lib/db";
import { audit } from "@/lib/repo/audit";
import { getPegawai } from "@/lib/repo/pegawai";
import { getSettings, listUnit, settingsFor } from "@/lib/repo/settings";
import { actionYayasan } from "@/lib/session";

const admin = actionYayasan;

const jam = z.union([z.literal(""), z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Format jam HH:MM")]);
const Koreksi = z.object({
  id: z.string().optional(),
  pegawai_id: z.string().min(1, "Pilih pegawai"),
  tanggal: z.iso.date(),
  jam_masuk: jam,
  jam_pulang: jam,
  status_masuk: z.string().optional(),
  status_pulang: z.string().optional(),
  keterangan: z.string().max(300).optional(),
});

const sec = (t: string) => (t && t.length === 5 ? `${t}:00` : t);

export async function simpanAbsensi(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = Koreksi.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const v = r.data;
  const p = await getPegawai(v.pegawai_id);
  if (!p) return { error: "Pegawai tidak ditemukan" };
  const sg = await getSettings();
  const s = settingsFor(sg, await listUnit(sg), p.unit);

  const rows = await db.all("Absensi", { fresh: true });
  const existing = v.id ? rows.find((x) => x.id === v.id) : rows.find((x) => x.pegawai_id === p.id && x.tanggal === v.tanggal);

  if (!v.jam_masuk) return { error: "Jam masuk wajib diisi" };
  const jm = sec(v.jam_masuk);
  const jp = sec(v.jam_pulang);
  const patch = {
    jam_masuk: jm,
    status_masuk: v.status_masuk || statusMasuk(jm, s),
    jam_pulang: jp,
    status_pulang: jp ? v.status_pulang || statusPulang(jp, s) : "",
    keterangan: v.keterangan ?? "",
  };

  if (existing) {
    const before = Object.fromEntries(Object.keys(patch).map((k) => [k, existing[k]]));
    await db.update("Absensi", existing._row, {
      ...patch,
      metode_pulang: jp && !existing.jam_pulang ? "Manual" : existing.metode_pulang,
    });
    await audit(me, "Koreksi absensi", `${p.nama} ${v.tanggal}`, before, patch);
  } else {
    const rec = { id: newId("A"), tanggal: v.tanggal, pegawai_id: p.id, nama: p.nama, metode_masuk: "Manual", metode_pulang: jp ? "Manual" : "", ...patch };
    await db.append("Absensi", rec);
    await audit(me, "Tambah absensi manual", `${p.nama} ${v.tanggal}`, null, rec);
  }
  revalidatePath("/admin/absensi");
  return { ok: "Tersimpan." };
}

/** Hapus permanen baris absensi (Neon + Sheet). Jejak tetap ada di AuditLog. Khusus yayasan. */
export async function hapusAbsensi(ids: string[]): Promise<{ ok?: string; error?: string }> {
  try {
    const me = await admin();
    const pilih = new Set(ids.filter(Boolean).slice(0, 500));
    if (!pilih.size) return { error: "Tidak ada data yang dipilih." };
    const rows = (await db.all("Absensi", { fresh: true })).filter((r) => r.id && pilih.has(r.id));
    if (!rows.length) return { error: "Data tidak ditemukan (mungkin sudah terhapus). Muat ulang halaman." };
    await db.deleteRows("Absensi", rows.map((r) => r._row));
    await audit(
      me,
      "Hapus absensi",
      rows.length === 1 ? `${rows[0].nama} ${rows[0].tanggal}` : `${rows.length} data absensi`,
      rows.map((r) => `${r.nama} ${r.tanggal} masuk ${r.jam_masuk} pulang ${r.jam_pulang}`).join("; ").slice(0, 2000),
      null,
    );
    revalidatePath("/admin", "layout");
    return { ok: `${rows.length} data absensi dihapus.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus absensi." };
  }
}
