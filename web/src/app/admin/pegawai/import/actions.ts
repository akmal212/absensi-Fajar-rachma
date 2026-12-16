"use server";
import { revalidatePath } from "next/cache";
import { db, newId } from "@/lib/db";
import { normNama, parseCsv, validateImport, type ImportRow } from "@/lib/import-pegawai";
import { audit } from "@/lib/repo/audit";
import { listPegawai, PASS_DEFAULT } from "@/lib/repo/pegawai";
import { currentUser, hasGajiAccess, isStaff } from "@/lib/session";
import { nowParts } from "@/lib/time";

export type ImportState = { error?: string; rows?: ImportRow[]; done?: number; gaji?: number; fileName?: string } | null;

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
  );
  if ("error" in v) return { error: v.error };
  const rows = v.rows.map((r) =>
    me.role !== "yayasan" && r.status === "baru" && r.data.role !== "guru"
      ? { ...r, status: "error" as const, pesan: "Hanya yayasan yang boleh menambah akun admin/yayasan" }
      : r,
  );

  const baru = rows.filter((r) => r.status === "baru");
  const punyaGaji = baru.filter(adaGaji);
  if (punyaGaji.length && !(await hasGajiAccess(me)))
    return { error: "File ini berisi kolom gaji. Buka kunci gaji (password yayasan) dulu, atau hapus kolom gaji dari CSV.", rows, fileName: f.name };

  if (form.get("konfirmasi") !== "1") return { rows, fileName: f.name };

  if (!baru.length) return { error: "Tidak ada baris baru yang bisa disimpan.", rows, fileName: f.name };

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

  await audit(me, "Import pegawai (CSV)", f.name, null, {
    ditambah: baru.length,
    gaji: barisGaji.length,
    periode_gaji: barisGaji.length ? periode : undefined,
    dilewati: rows.filter((r) => r.status === "lewati").length,
    error: rows.filter((r) => r.status === "error").length,
  });
  revalidatePath("/admin/pegawai");
  revalidatePath("/admin/gaji");
  return { done: baru.length, gaji: barisGaji.length, rows, fileName: f.name };
}
