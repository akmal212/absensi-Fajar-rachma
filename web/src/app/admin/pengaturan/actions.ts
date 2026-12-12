"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { fileFromForm, saveFile } from "@/lib/files";
import { audit } from "@/lib/repo/audit";
import { getSettings, saveSettings } from "@/lib/repo/settings";
import { currentUser } from "@/lib/session";

async function admin() {
  const p = await currentUser();
  if (!p || p.role !== "admin") throw new Error("Khusus admin");
  return p;
}

const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "Format jam HH:MM");
const S = z.object({
  nama_sekolah: z.string().trim().min(2, "Nama sekolah wajib diisi").max(60),
  warna_utama: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus kode hex, contoh #01AF67"),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius_meter: z.coerce.number().min(10, "Radius minimal 10 m").max(5000),
  batas_akurasi_gps: z.coerce.number().min(20).max(1000),
  di_luar_radius: z.enum(["tolak", "review"]),
  jam_masuk: hhmm,
  toleransi_telat_menit: z.coerce.number().min(0).max(120),
  jam_pulang: hhmm,
  kuota_cuti_tahunan: z.coerce.number().min(0).max(60),
});

export async function simpanPengaturan(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = S.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const hari = form.getAll("hari").map(String).filter((x) => /^[1-7]$/.test(x)).sort();
  if (!hari.length) return { error: "Pilih minimal satu hari kerja" };
  if (r.data.jam_pulang <= r.data.jam_masuk) return { error: "Jam pulang harus setelah jam masuk" };
  const before = await getSettings();
  const next: Record<string, string> = Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, String(v)]));
  next.hari_kerja = hari.join(",");
  await saveSettings(next);
  await audit(me, "Ubah pengaturan", "Pengaturan", before, next);
  revalidatePath("/", "layout");
  return { ok: "Pengaturan tersimpan." };
}

export async function gantiLogo(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  try {
    const f = await fileFromForm(form, "logo", 400);
    if (!f || !/^image\/(png|jpeg|webp)$/.test(f.mime)) return { error: "Pilih gambar logo (PNG / JPG)." };
    const id = await saveFile({ ...f, name: `logo_${Date.now()}.${f.mime.split("/")[1]}`, folder: ["Branding"] });
    // Simpan ID murni (bukan URL) supaya proxy /api/branding/logo bisa membacanya.
    await saveSettings({ logo_file_id: id });
    await audit(me, "Ganti logo", "Pengaturan", null, id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengunggah logo" };
  }
  revalidatePath("/", "layout");
  return { ok: "Logo diganti." };
}

export async function resetLogo(): Promise<FormState> {
  const me = await admin();
  await saveSettings({ logo_file_id: "" });
  await audit(me, "Kembalikan logo bawaan", "Pengaturan");
  revalidatePath("/", "layout");
  return { ok: "Logo bawaan dipulihkan." };
}
