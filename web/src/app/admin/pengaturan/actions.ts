"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { fileFromForm, saveFile } from "@/lib/files";
import { audit } from "@/lib/repo/audit";
import { getSettings, listUnit, saveSettings, saveUnit } from "@/lib/repo/settings";
import { actionGaji } from "@/lib/session";

// Pengaturan ikut terkunci untuk admin (butuh password yayasan), sama seperti gaji.
const admin = actionGaji;

const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "Format jam HH:MM");
const S = z.object({
  nama_sekolah: z.string().trim().min(2, "Nama sekolah wajib diisi").max(60),
  warna_utama: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus kode hex, contoh #01AF67"),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius_meter: z.coerce.number().min(10, "Radius minimal 10 m").max(5000),
  batas_akurasi_gps: z.coerce.number().min(20).max(1000),
  di_luar_radius: z.enum(["tolak", "review"]),
});

const U = z.object({
  kode: z.enum(["TK", "KB", "TPQ"]),
  nama: z.string().trim().min(2, "Nama unit wajib diisi").max(60),
  warna: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus kode hex, contoh #01AF67"),
  jam_masuk: hhmm,
  jam_pulang: hhmm,
  toleransi_telat_menit: z.coerce.number().min(0).max(120),
});

/** Simpan jam kerja, hari kerja, dan warna SATU unit (tidak menyentuh unit lain). */
export async function simpanUnit(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = U.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const hari = form.getAll("hari").map(String).filter((x) => /^[1-7]$/.test(x)).sort().map(Number);
  if (!hari.length) return { error: "Pilih minimal satu hari kerja" };
  if (r.data.jam_pulang <= r.data.jam_masuk) return { error: "Jam pulang harus setelah jam masuk" };
  const before = (await listUnit()).find((u) => u.kode === r.data.kode);
  const next = { ...r.data, hari_kerja: hari };
  try {
    await saveUnit({ ...next, warna: next.warna.toUpperCase() });
  } catch {
    return { error: "Tab Unit belum ada di spreadsheet. Jalankan npm run setup:sheet sekali." };
  }
  await audit(me, `Ubah pengaturan unit ${r.data.kode}`, r.data.kode, before, next);
  revalidatePath("/", "layout");
  return { ok: `Pengaturan ${r.data.kode} tersimpan.` };
}

export async function simpanPengaturan(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = S.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const before = await getSettings();
  const next: Record<string, string> = Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, String(v)]));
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

export async function gantiLatarLogin(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  try {
    const f = await fileFromForm(form, "bg", 1500);
    if (!f || !/^image\/(png|jpeg|webp)$/.test(f.mime)) return { error: "Pilih gambar latar (PNG / JPG)." };
    const id = await saveFile({ ...f, name: `login_bg_${Date.now()}.${f.mime.split("/")[1]}`, folder: ["Branding"] });
    await saveSettings({ login_bg_file_id: id });
    await audit(me, "Ganti gambar latar login", "Pengaturan", null, id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal mengunggah gambar latar" };
  }
  revalidatePath("/", "layout");
  return { ok: "Gambar latar login diganti." };
}

export async function resetLatarLogin(): Promise<FormState> {
  const me = await admin();
  await saveSettings({ login_bg_file_id: "" });
  await audit(me, "Hapus gambar latar login", "Pengaturan");
  revalidatePath("/", "layout");
  return { ok: "Gambar latar login dihapus." };
}
