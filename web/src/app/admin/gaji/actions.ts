"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/ui/form";
import { db, newId } from "@/lib/db";
import { driveLink, fileFromForm, saveFile } from "@/lib/files";
import { audit } from "@/lib/repo/audit";
import { listGaji, money, totalGaji } from "@/lib/repo/gaji";
import { notify } from "@/lib/repo/notifikasi";
import { listPegawai, maskRekening } from "@/lib/repo/pegawai";
import { currentUser } from "@/lib/session";
import { formatPeriode, nowParts, rupiah } from "@/lib/time";

async function admin() {
  const p = await currentUser();
  if (!p || p.role !== "admin") throw new Error("Khusus admin");
  return p;
}

/** Buat baris gaji untuk semua pegawai aktif yang belum punya baris di periode ini. */
export async function buatDaftarGaji(periode: string) {
  const me = await admin();
  if (!/^\d{4}-\d{2}$/.test(periode)) return { error: "Periode tidak valid" };
  const [pegawai, semua] = await Promise.all([listPegawai({ fresh: true }), listGaji()]);
  const ada = new Set(semua.filter((g) => g.periode === periode).map((g) => g.pegawai_id));
  const baru = pegawai
    .filter((p) => p.aktif && !ada.has(p.id))
    .map((p) => {
      // Salin nominal dari bulan sebelumnya yang terakhir (jika ada).
      const prev = semua.find((g) => g.pegawai_id === p.id && g.periode < periode);
      const pokok = prev ? money(prev.gaji_pokok) : 0;
      const tunj = prev ? money(prev.tunjangan) : 0;
      return {
        id: newId("S"),
        periode,
        pegawai_id: p.id,
        nama: p.nama,
        gaji_pokok: pokok,
        tunjangan: tunj,
        potongan: 0,
        keterangan_potongan: "",
        total: pokok + tunj,
        bank: p.bank,
        no_rekening: p.no_rekening,
        nama_pemilik_rekening: p.nama_pemilik_rekening,
        status: "Belum Dibayar",
      };
    });
  if (!baru.length) return { ok: "Semua pegawai aktif sudah ada di daftar." };
  await db.append("Gaji", ...baru);
  await audit(me, "Buat daftar gaji", formatPeriode(periode), null, `${baru.length} pegawai`);
  revalidatePath("/admin/gaji");
  return { ok: `${baru.length} baris gaji dibuat.` };
}

const Edit = z.object({
  id: z.string(),
  gaji_pokok: z.string(),
  tunjangan: z.string(),
  potongan: z.string(),
  keterangan_potongan: z.string().max(200).default(""),
});

export async function simpanGaji(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const r = Edit.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const v = { ...r.data, gaji_pokok: money(r.data.gaji_pokok), tunjangan: money(r.data.tunjangan), potongan: money(r.data.potongan) };
  if ([v.gaji_pokok, v.tunjangan, v.potongan].some((x) => x < 0)) return { error: "Nominal tidak boleh negatif" };
  const row = (await db.all("Gaji", { fresh: true })).find((g) => g.id === v.id);
  if (!row) return { error: "Data tidak ditemukan" };
  const total = totalGaji({ gaji_pokok: String(v.gaji_pokok), tunjangan: String(v.tunjangan), potongan: String(v.potongan) });
  const patch = { gaji_pokok: v.gaji_pokok, tunjangan: v.tunjangan, potongan: v.potongan, keterangan_potongan: v.keterangan_potongan, total };
  await db.update("Gaji", row._row, patch);
  await audit(
    me,
    "Ubah nominal gaji",
    `${row.nama} ${row.periode}`,
    { pokok: row.gaji_pokok, tunjangan: row.tunjangan, potongan: row.potongan, total: row.total },
    { pokok: v.gaji_pokok, tunjangan: v.tunjangan, potongan: v.potongan, total },
  );
  revalidatePath("/admin/gaji");
  return { ok: "Tersimpan" };
}

/** Tandai sudah ditransfer (satu atau banyak), lalu kirim notifikasi ke masing-masing pegawai. */
export async function tandaiTransfer(_: FormState, form: FormData): Promise<FormState> {
  const me = await admin();
  const ids = String(form.get("ids") ?? "")
    .split(",")
    .filter(Boolean);
  if (!ids.length) return { error: "Pilih minimal satu pegawai" };

  let bukti = "";
  try {
    const f = await fileFromForm(form, "bukti", 800);
    if (f) bukti = driveLink(await saveFile({ ...f, name: `bukti_${Date.now()}`, folder: ["Bukti Transfer", nowParts().period] }));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Bukti gagal diunggah" };
  }

  const t = nowParts();
  const [rows, pegawai] = await Promise.all([db.all("Gaji", { fresh: true }), listPegawai({ fresh: true })]);
  let n = 0;
  for (const id of ids) {
    const row = rows.find((g) => g.id === id);
    if (!row || row.status === "Sudah Ditransfer") continue;
    const p = pegawai.find((x) => x.id === row.pegawai_id);
    const patch = {
      status: "Sudah Ditransfer",
      tgl_transfer: `${t.date} ${t.time}`,
      ditandai_oleh: me.nama,
      ...(bukti ? { bukti_transfer: bukti } : {}),
      // Rekening dipastikan sesuai data terbaru jika sebelumnya kosong.
      ...(!row.no_rekening && p?.no_rekening ? { bank: p.bank, no_rekening: p.no_rekening, nama_pemilik_rekening: p.nama_pemilik_rekening } : {}),
    };
    await db.update("Gaji", row._row, patch);
    await audit(me, "Tandai gaji sudah ditransfer", `${row.nama} ${row.periode}`, "Belum Dibayar", `${rupiah(money(row.total))} ke ${row.bank || p?.bank} ${maskRekening(row.no_rekening || p?.no_rekening || "")}`);
    if (p)
      await notify(p, {
        judul: `Gaji ${formatPeriode(row.periode)} sudah ditransfer`,
        isi: `Gaji ${formatPeriode(row.periode)} sebesar ${rupiah(money(row.total))} sudah ditransfer ke rekening ${row.bank || p.bank} ${maskRekening(row.no_rekening || p.no_rekening)}. Slip gaji bisa diunduh di aplikasi.`,
        link: "/gaji",
      });
    n++;
  }
  revalidatePath("/admin/gaji");
  return { ok: `${n} gaji ditandai sudah ditransfer & notifikasi terkirim.` };
}

export async function batalTransfer(id: string) {
  const me = await admin();
  const row = (await db.all("Gaji", { fresh: true })).find((g) => g.id === id);
  if (!row) return { error: "Data tidak ditemukan" };
  await db.update("Gaji", row._row, { status: "Belum Dibayar", tgl_transfer: "", ditandai_oleh: "" });
  await audit(me, "Batalkan tanda transfer", `${row.nama} ${row.periode}`, row.status, "Belum Dibayar");
  revalidatePath("/admin/gaji");
  return { ok: "Dibatalkan" };
}
