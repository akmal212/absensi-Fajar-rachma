"use server";
import { revalidatePath } from "next/cache";
import { db, newId } from "@/lib/db";
import { normNama, parseCsv, validateImport, type ImportRow } from "@/lib/import-pegawai";
import { audit } from "@/lib/repo/audit";
import { listPegawai, PASS_DEFAULT, updatePegawai } from "@/lib/repo/pegawai";
import { currentUser, hasGajiAccess, isStaff } from "@/lib/session";
import { nowParts } from "@/lib/time";

export type ImportState = { error?: string; rows?: ImportRow[]; done?: number; diubah?: number; gaji?: number; fileName?: string } | null;

const adaGaji = (r: ImportRow) => r.data.gaji_pokok !== "" || r.data.tunjangan !== "";

/** Tahap 1 (pratinjau) dan tahap 2 (simpan, jika konfirmasi=1). Dicek ulang di server setiap kali. */
export async function importPegawai(_: ImportState, form: FormData): Promise<ImportState> {
  const me = await currentUser();
  if (!me || !isStaff(me)) return { error: "Khusus admin." };

  const f = form.get("file");
  if (!(f instanceof File) || f.size === 0) return { error: "Pilih file CSV dulu." };
  if (f.size > 1024 * 1024) return { error: "File terlalu besar (maksimal 1 MB)." };
  if (!/\.(csv|txt)$/i.test(f.name)) return { error: "Gunakan file .csv. Di Excel: Simpan Sebagai → CSV (pemisah koma/titik koma)." };

  const periodeIn = String(form.get("periode") ?? "").trim();
  const periode = periodeIn || nowParts().period;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periode)) return { error: "Bulan gaji tidak valid." };

  const text = new TextDecoder("utf-8").decode(await f.arrayBuffer());
  const all = await listPegawai({ fresh: true });
  const v = validateImport(
    parseCsv(text),
    new Set(all.map((p) => p.id_login)),
    new Set(all.filter((p) => p.aktif && p.finger_id !== "").map((p) => p.finger_id)),
    new Set(all.filter((p) => p.aktif).map((p) => normNama(p.nama))),
    { perbarui: form.get("perbarui") === "1" },
  );
  if ("error" in v) return { error: v.error };
  const byLogin = new Map(all.map((p) => [p.id_login, p]));
  const rows = v.rows.map((r) => {
    if (me.role !== "yayasan" && r.status === "baru" && r.data.role !== "guru")
      return { ...r, status: "error" as const, pesan: "Hanya yayasan yang boleh menambah akun admin/yayasan" };
    if (me.role !== "yayasan" && r.status === "ubah" && byLogin.get(r.data.id_login)?.role !== "guru")
      return { ...r, status: "error" as const, pesan: "Akun admin/yayasan hanya bisa diperbarui oleh yayasan" };
    return r;
  });
  const ubah = rows.filter((r) => r.status === "ubah");

  const baru = rows.filter((r) => r.status === "baru");
  const punyaGaji = baru.filter(adaGaji);
  if (punyaGaji.length && !(await hasGajiAccess(me)))
    return { error: "File ini berisi kolom gaji. Buka kunci gaji (password yayasan) dulu, atau hapus kolom gaji dari CSV.", rows, fileName: f.name };

  if (form.get("konfirmasi") !== "1") return { rows, fileName: f.name };

  if (!baru.length && !ubah.length) return { error: "Tidak ada baris baru atau yang diperbarui untuk disimpan.", rows, fileName: f.name };

  const entri = baru.map((r) => {
    const { gaji_pokok, tunjangan, ...pegawai } = r.data;
    return { r, id: newId("P"), pegawai, gaji_pokok, tunjangan };
  });
  await db.append("Pegawai", ...entri.map((e) => ({ id: e.id, aktif: "Ya", password_hash: PASS_DEFAULT, ...e.pegawai })));

  const barisGaji = entri
    .filter((e) => adaGaji(e.r))
    .map((e) => {
      const pokok = Number(e.gaji_pokok || 0);
      const tunj = Number(e.tunjangan || 0);
      return {
        id: newId("S"),
        periode,
        pegawai_id: e.id,
        nama: e.pegawai.nama,
        gaji_pokok: pokok,
        tunjangan: tunj,
        potongan: 0,
        keterangan_potongan: "",
        total: pokok + tunj,
        bank: e.pegawai.bank,
        no_rekening: e.pegawai.no_rekening,
        nama_pemilik_rekening: e.pegawai.nama_pemilik_rekening,
        status: "Belum Dibayar",
      };
    });
  if (barisGaji.length) await db.append("Gaji", ...barisGaji);

  // Perbarui pegawai yang sudah ada: hanya kolom yang terisi di CSV. Role, finger_id, dan password tidak disentuh.
  const akses = await hasGajiAccess(me);
  let diubah = 0;
  for (const r of ubah) {
    const p = byLogin.get(r.data.id_login);
    if (!p) continue;
    const d = r.data;
    const patch: Record<string, string> = { nama: d.nama };
    if (d.jabatan) patch.jabatan = d.jabatan;
    if (d.unit) patch.unit = d.unit;
    if (d.email_notifikasi) patch.email_notifikasi = d.email_notifikasi;
    if (akses) for (const k of ["bank", "no_rekening", "nama_pemilik_rekening"] as const) if (d[k]) patch[k] = d[k];
    await updatePegawai(p.id, patch);
    diubah++;
  }
  // Nama di baris gaji (salinan) ikut diperbarui agar pencarian di sheet Gaji konsisten.
  if (ubah.length) {
    const baruNama = new Map(ubah.map((r) => [byLogin.get(r.data.id_login)?.id, r.data.nama]));
    for (const g of await db.all("Gaji", { fresh: true })) {
      const n = baruNama.get(g.pegawai_id);
      if (n && g.nama !== n) await db.update("Gaji", g._row, { nama: n });
    }
  }

  await audit(me, "Import pegawai (CSV)", f.name, null, {
    ditambah: baru.length,
    diperbarui: diubah,
    gaji: barisGaji.length,
    periode_gaji: barisGaji.length ? periode : undefined,
    dilewati: rows.filter((r) => r.status === "lewati").length,
    error: rows.filter((r) => r.status === "error").length,
  });
  revalidatePath("/admin/pegawai");
  revalidatePath("/admin/gaji");
  return { done: baru.length, diubah, gaji: barisGaji.length, rows, fileName: f.name };
}
