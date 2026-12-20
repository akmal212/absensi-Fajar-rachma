"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/repo/audit";
import { notify } from "@/lib/repo/notifikasi";
import { getPegawai } from "@/lib/repo/pegawai";
import { currentUser, isStaff } from "@/lib/session";
import { formatTanggal, nowParts } from "@/lib/time";

export async function prosesIzin(id: string, status: "Disetujui" | "Ditolak", catatan: string) {
  const me = await currentUser();
  if (!me || !isStaff(me)) return { error: "Khusus admin" };
  const row = (await db.all("Izin", { fresh: true })).find((r) => r.id === id);
  if (!row) return { error: "Pengajuan tidak ditemukan" };
  if (row.status !== "Menunggu") return { error: `Pengajuan sudah ${row.status.toLowerCase()}` };
  const t = nowParts();
  await db.update("Izin", row._row, { status, diproses_oleh: me.nama, tgl_proses: `${t.date} ${t.time}`, catatan_admin: catatan.slice(0, 300) });
  await audit(me, `${status === "Disetujui" ? "Setujui" : "Tolak"} ${row.jenis.toLowerCase()}`, `${row.nama} ${row.tgl_mulai}`, "Menunggu", { status, catatan });

  const p = await getPegawai(row.pegawai_id);
  if (p) {
    const tgl = `${formatTanggal(row.tgl_mulai)}${row.tgl_selesai && row.tgl_selesai !== row.tgl_mulai ? ` – ${formatTanggal(row.tgl_selesai)}` : ""}`;
    await notify(p, {
      judul: `Pengajuan ${row.jenis.toLowerCase()} ${status.toLowerCase()}`,
      isi: `Pengajuan ${row.jenis.toLowerCase()} kamu untuk ${tgl} ${status.toLowerCase()} oleh ${me.nama}.${catatan ? ` Catatan: ${catatan}` : ""}`,
      link: "/izin",
    });
  }
  revalidatePath("/admin/izin");
  revalidatePath("/admin");
  return { ok: "Tersimpan" };
}

/** Hapus permanen riwayat izin (bukan yang masih "Menunggu"). Khusus yayasan. */
export async function hapusIzin(ids: string[]): Promise<{ ok?: string; error?: string }> {
  try {
    const me = await currentUser();
    if (!me || me.role !== "yayasan") return { error: "Khusus yayasan" };
    const pilih = new Set(ids.filter(Boolean).slice(0, 500));
    if (!pilih.size) return { error: "Tidak ada data yang dipilih." };
    const rows = (await db.all("Izin", { fresh: true })).filter((r) => r.id && pilih.has(r.id) && r.status !== "Menunggu");
    if (!rows.length) return { error: "Data tidak ditemukan atau masih menunggu persetujuan." };
    await db.deleteRows("Izin", rows.map((r) => r._row));
    await audit(
      me,
      "Hapus izin",
      rows.length === 1 ? `${rows[0].nama} ${rows[0].tgl_mulai}` : `${rows.length} data izin`,
      rows.map((r) => `${r.nama} ${r.jenis} ${r.tgl_mulai} ${r.status}`).join("; ").slice(0, 2000),
      null,
    );
    revalidatePath("/admin", "layout");
    return { ok: `${rows.length} data izin dihapus.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Gagal menghapus izin." };
  }
}
