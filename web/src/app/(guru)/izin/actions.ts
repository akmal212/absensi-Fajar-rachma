"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { db, newId } from "@/lib/db";
import { driveLink, fileFromForm, saveFile } from "@/lib/files";
import { notify } from "@/lib/repo/notifikasi";
import { listPegawai } from "@/lib/repo/pegawai";
import { currentUser } from "@/lib/session";
import { formatTanggal, nowParts } from "@/lib/time";

const Izin = z
  .object({
    jenis: z.enum(["Izin", "Sakit", "Cuti"]),
    tgl_mulai: z.iso.date("Tanggal mulai tidak valid"),
    tgl_selesai: z.iso.date("Tanggal selesai tidak valid"),
    alasan: z.string().trim().min(3, "Tuliskan alasan").max(500),
  })
  .refine((v) => v.tgl_selesai >= v.tgl_mulai, "Tanggal selesai tidak boleh sebelum tanggal mulai");

export async function ajukanIzin(_: FormState, form: FormData): Promise<FormState> {
  const me = await currentUser();
  if (!me) return { error: "Sesi habis, login ulang." };
  const r = Izin.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };

  let lampiran = "";
  try {
    const f = await fileFromForm(form, "lampiran", 800);
    if (f) {
      const n = nowParts();
      const id = await saveFile({ ...f, name: `${r.data.tgl_mulai}_${me.nip}_${r.data.jenis}`, folder: ["Lampiran Izin", n.period] });
      lampiran = driveLink(id);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Lampiran gagal diunggah" };
  }

  const t = nowParts();
  await db.append("Izin", {
    id: newId("I"),
    pegawai_id: me.id,
    nama: me.nama,
    ...r.data,
    lampiran,
    status: "Menunggu",
    diajukan: `${t.date} ${t.time}`,
  });

  // Beri tahu semua admin.
  const admins = (await listPegawai()).filter((p) => p.role === "admin" && p.aktif && p.id !== me.id);
  await Promise.all(
    admins.map((a) =>
      notify(a, {
        judul: `Pengajuan ${r.data.jenis.toLowerCase()} baru`,
        isi: `${me.nama} mengajukan ${r.data.jenis.toLowerCase()} ${formatTanggal(r.data.tgl_mulai)}${r.data.tgl_selesai !== r.data.tgl_mulai ? ` s/d ${formatTanggal(r.data.tgl_selesai)}` : ""}: ${r.data.alasan}`,
        link: "/admin/izin",
      }),
    ),
  );
  redirect("/izin?terkirim=1");
}
