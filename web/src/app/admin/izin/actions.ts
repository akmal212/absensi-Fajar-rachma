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
