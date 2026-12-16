"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { db, newId } from "@/lib/db";
import { audit } from "@/lib/repo/audit";
import { commands, listPerangkat, type Command } from "@/lib/repo/perangkat";
import { createPegawai, getPegawai, listPegawai, maskRekening, PASS_DEFAULT, updatePegawai, verifyPassword } from "@/lib/repo/pegawai";
import { actionStaff, actionYayasan, hasGajiAccess } from "@/lib/session";

const admin = actionStaff;

const optEmail = z.union([z.literal(""), z.email("Email tidak valid")]);
const P = z.object({
  id: z.string().optional(),
  id_login: z.string().trim().min(3, "ID minimal 3 karakter").max(30),
  nama: z.string().trim().min(2, "Nama wajib diisi").max(80),
  jabatan: z.string().trim().max(60).default(""),
  role: z.enum(["guru", "admin", "yayasan"]),
  email_google: optEmail,
  email_notifikasi: optEmail,
  bank: z.string().trim().max(60).default(""),
  no_rekening: z.string().transform((s) => s.replace(/[\s.-]/g, "")).pipe(z.union([z.literal(""), z.string().regex(/^\d{5,20}$/, "No. rekening 5–20 digit")])),
  nama_pemilik_rekening: z.string().trim().max(80).default(""),
  finger_id: z.union([z.literal(""), z.string().regex(/^\d{1,3}$/, "Finger ID berupa angka 0–161")]),
  aktif: z.enum(["Ya", "Tidak"]),
  unit: z.enum(["", "TK", "KB", "TPQ"]).default(""),
});

const safe = (o: Record<string, string>) => ({ ...o, no_rekening: maskRekening(o.no_rekening ?? "") });

export async function simpanPegawai(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const akses = await hasGajiAccess(me);
  const input: Record<string, FormDataEntryValue> = Object.fromEntries(form);
  if (!akses) for (const k of ["bank", "no_rekening", "nama_pemilik_rekening"]) input[k] = "";
  const r = P.safeParse(input);
  if (!r.success) return { error: r.error.issues[0].message };
  const { id, ...v } = r.data;
  // Tanpa akses gaji, data rekening tidak disentuh sama sekali.
  if (!akses) for (const k of ["bank", "no_rekening", "nama_pemilik_rekening"] as const) delete (v as Record<string, unknown>)[k];
  v.email_google = v.email_google.toLowerCase();
  const all = await listPegawai({ fresh: true });
  if (all.some((p) => p.id !== id && p.id_login === v.id_login)) return { error: "ID sudah dipakai pegawai lain." };
  if (v.email_google && all.some((p) => p.id !== id && p.email_google === v.email_google)) return { error: "Email Google sudah dipakai pegawai lain." };
  if (v.finger_id && all.some((p) => p.id !== id && p.finger_id === v.finger_id && p.aktif)) return { error: `Finger ID ${v.finger_id} sudah dipakai.` };
  if (id === me.id && (v.role !== me.role || v.aktif !== "Ya")) return { error: "Kamu tidak bisa menurunkan / menonaktifkan akunmu sendiri." };
  // Hanya yayasan yang boleh membuat/mengubah akun admin & yayasan.
  if (me.role !== "yayasan") {
    if (v.role !== "guru") return { error: "Hanya yayasan yang boleh menambah atau mengubah akun admin/yayasan." };
    const target = id ? all.find((p) => p.id === id) : null;
    if (target && target.role !== "guru") return { error: "Akun admin/yayasan hanya bisa diubah oleh yayasan." };
  }

  if (id) {
    const before = all.find((p) => p.id === id);
    if (!before) return { error: "Pegawai tidak ditemukan" };
    await updatePegawai(id, v);
    const changed = Object.fromEntries(Object.entries(v).filter(([k, val]) => String(before[k as keyof typeof before] ?? "") !== val));
    const prev = Object.fromEntries(Object.keys(changed).map((k) => [k, String(before[k as keyof typeof before] ?? "")]));
    if (Object.keys(changed).length) await audit(me, "Ubah pegawai", `${v.nama} (${id})`, safe(prev), safe(changed));
  } else {
    const newId = await createPegawai(v);
    await audit(me, "Tambah pegawai", `${v.nama} (${newId})`, null, safe(v));
  }
  revalidatePath("/admin/pegawai");
  return { ok: "Data pegawai tersimpan." };
}

export async function resetPassword(id: string) {
  const me = await admin();
  const p = await getPegawai(id, true);
  if (!p) return { error: "Pegawai tidak ditemukan" };
  if (me.role !== "yayasan" && p.role !== "guru") return { error: "Akun admin/yayasan hanya bisa direset oleh yayasan." };
  await updatePegawai(id, { password_hash: PASS_DEFAULT });
  await audit(me, "Reset password", `${p.nama} (${id})`, null, "Password kembali ke ID");
  revalidatePath("/admin/pegawai");
  return { ok: `Password ${p.nama} direset menjadi ID-nya.` };
}

const salah = new Map<string, { n: number; sampai: number }>();

/** Tab yang menyimpan data per pegawai lewat kolom pegawai_id. */
const TAB_PEGAWAI = ["Absensi", "Izin", "Gaji", "Notifikasi", "LogDevice"] as const;

/**
 * Hapus permanen pegawai beserta seluruh barisnya di Absensi, Izin, Gaji, Notifikasi, LogDevice.
 * Khusus yayasan dan wajib password akun yayasan yang sedang login. Akun sendiri tidak pernah ikut terhapus.
 * AuditLog dan file di Drive dibiarkan.
 */
export async function hapusPegawai(ids: string[], password: string): Promise<{ ok?: string; error?: string }> {
  const me = await actionYayasan();
  const g = salah.get(me.id);
  if (g && g.n >= 5 && g.sampai > Date.now()) return { error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." };
  if (!password) return { error: "Masukkan password akunmu." };
  if (!(await verifyPassword(me, password))) {
    const n = (g && g.sampai > Date.now() ? g.n : 0) + 1;
    salah.set(me.id, { n, sampai: Date.now() + 10 * 60_000 });
    await audit(me, "Gagal hapus pegawai", me.nama, null, "password salah");
    return { error: "Password salah." };
  }
  salah.delete(me.id);

  const pilih = new Set(ids.filter((i) => i && i !== me.id));
  const all = await listPegawai({ fresh: true });
  const target = all.filter((p) => pilih.has(p.id));
  if (!target.length) return { error: "Tidak ada pegawai yang bisa dihapus (akunmu sendiri tidak ikut dihapus)." };
  const sisaYayasan = all.filter((p) => p.aktif && p.role === "yayasan" && !pilih.has(p.id));
  if (!sisaYayasan.length) return { error: "Minimal satu akun yayasan aktif harus tersisa." };
  const targetIds = new Set(target.map((p) => p.id));

  // 1) Data turunan dulu, 2) baris Pegawai terakhir: kalau gagal di tengah, tidak ada data yatim tanpa induk.
  const terhapus: Record<string, number> = {};
  for (const tab of TAB_PEGAWAI) {
    const rows = (await db.all(tab, { fresh: true })).filter((r) => targetIds.has(r.pegawai_id));
    if (rows.length) await db.deleteRows(tab, rows.map((r) => r._row));
    terhapus[tab] = rows.length;
  }

  // Template sidik jari di sensor ikut dihapus lewat antrean perintah (gagal antre tidak membatalkan hapus).
  try {
    const perangkat = await listPerangkat(true);
    for (const d of perangkat) {
      const hapusFinger = target.filter((p) => p.device_id === d.device_id && p.finger_id !== "");
      if (!hapusFinger.length) continue;
      const q: Command[] = [
        ...commands(d),
        ...hapusFinger.map((p) => ({ id: newId("C"), cmd: "delete" as const, finger_id: Number(p.finger_id), pegawai_id: p.id, nama: p.nama })),
      ];
      await db.update("Perangkat", d._row, { perintah: JSON.stringify(q) });
    }
  } catch {
    /* abaikan */
  }

  await db.deleteRows("Pegawai", target.map((p) => p._row));
  await audit(
    me,
    "Hapus pegawai",
    target.length === 1 ? `${target[0].nama} (${target[0].id})` : `${target.length} pegawai`,
    target.map((p) => `${p.nama} (${p.id_login}, ${p.role})`).join("; "),
    terhapus,
  );
  revalidatePath("/admin", "layout");
  return { ok: `${target.length} pegawai dihapus beserta data absensi, izin, gaji, dan notifikasinya.` };
}
