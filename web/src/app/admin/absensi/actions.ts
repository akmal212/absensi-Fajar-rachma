"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { statusMasuk, statusPulang } from "@/lib/attendance";
import { db, newId } from "@/lib/db";
import { audit } from "@/lib/repo/audit";
import { getPegawai } from "@/lib/repo/pegawai";
import { getSettings } from "@/lib/repo/settings";
import { currentUser } from "@/lib/session";

async function admin() {
  const p = await currentUser();
  if (!p || p.role !== "admin") throw new Error("Khusus admin");
  return p;
}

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
  hapus: z.string().optional(),
});

const sec = (t: string) => (t && t.length === 5 ? `${t}:00` : t);

export async function simpanAbsensi(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = Koreksi.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const v = r.data;
  const s = await getSettings();
  const p = await getPegawai(v.pegawai_id);
  if (!p) return { error: "Pegawai tidak ditemukan" };

  const rows = await db.all("Absensi", { fresh: true });
  const existing = v.id ? rows.find((x) => x.id === v.id) : rows.find((x) => x.pegawai_id === p.id && x.tanggal === v.tanggal);

  if (v.hapus === "1") {
    if (!existing) return { error: "Data tidak ada" };
    // Baris tidak dihapus fisik agar riwayat tetap ada di sheet; dikosongkan & ditandai.
    await db.update("Absensi", existing._row, { id: "", keterangan: `DIHAPUS oleh ${me.nama}: ${existing.keterangan ?? ""}` });
    await audit(me, "Hapus absensi", `${p.nama} ${v.tanggal}`, existing, null);
    revalidatePath("/admin/absensi");
    return { ok: "Data absensi dihapus." };
  }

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
