"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, newId, type Row, type RowInput } from "@/lib/db";
import { MAKS_HARI, samaAcara, tanggalSah, type Acara, type Jenis } from "@/lib/kalender";
import { sinkronLibur } from "@/lib/libur-sync";
import { audit } from "@/lib/repo/audit";
import { actionStaff } from "@/lib/session";

const Hari = z.string().refine(tanggalSah, "Tanggal tidak valid.");
const SkemaAcara = z.object({
  jenis: z.enum(["libur", "agenda"]),
  judul: z.string().trim().min(1, "Isi judulnya dulu.").max(200),
  tanggal: z.array(Hari).min(1).max(MAKS_HARI, `Paling panjang ${MAKS_HARI} hari.`),
  api: z.array(Hari).max(MAKS_HARI).default([]),
});

export type HasilUbah = { error: string } | { ok: string; lama: Acara | null; baru: Acara | null };

const BERUBAH = "Data kalender sudah berubah. Muat ulang halaman lalu coba lagi.";
const TAB = { libur: "Libur", agenda: "Agenda" } as const;
const judulDari = (jenis: Jenis, r: Row) => jenis === "libur" ? (r.keterangan ?? "").trim() || "Libur" : (r.judul ?? "").trim();
const aktif = (jenis: Jenis, r: Row) => jenis === "agenda" || r.sumber !== "dihapus";
/** Baris libur yang berasal dari internet (atau menggantikannya) tidak boleh dibuang, supaya sinkron tidak memunculkannya lagi. */
const dariApi = (sumber: string) => sumber === "api" || sumber === "manual+api";
const ringkas = (a: Acara) => `${a.jenis}: ${a.judul} (${a.tanggal[0]}${a.tanggal.length > 1 ? ` s.d. ${a.tanggal[a.tanggal.length - 1]}` : ""})`;

/**
 * Satu pintu untuk tambah (lama = null), hapus (baru = null), pindah, ubah panjang, dan ubah judul.
 * Mengembalikan keadaan sebelum dan sesudah yang benar-benar tersimpan, sehingga "Urungkan" cukup membaliknya.
 */
export async function ubahAcara(lamaIn: Acara | null, baruIn: Acara | null): Promise<HasilUbah> {
  const me = await actionStaff();
  const a = SkemaAcara.nullable().safeParse(lamaIn);
  const b = SkemaAcara.nullable().safeParse(baruIn);
  if (!a.success) return { error: a.error.issues[0].message };
  if (!b.success) return { error: b.error.issues[0].message };
  const lama = a.data;
  const baru = b.data;
  if (!lama && !baru) return { error: "Tidak ada yang diubah." };
  if (lama && baru && samaAcara(lama, baru)) return { ok: "Tidak ada yang diubah.", lama, baru };

  const tabs = [...new Set([lama?.jenis, baru?.jenis].filter(Boolean))] as Jenis[];
  const data = new Map<Jenis, Row[]>();
  for (const j of tabs) data.set(j, await db.all(TAB[j], { fresh: true }));
  const cari = (j: Jenis, tanggal: string, judul?: string) =>
    data.get(j)!.find((r) => r.tanggal === tanggal && aktif(j, r) && (judul === undefined || judulDari(j, r) === judul));

  // Semua diperiksa dulu, baru ditulis: perubahan tidak boleh tersimpan setengah.
  const asal = new Map<string, Row>();
  for (const d of lama?.tanggal ?? []) {
    const r = cari(lama!.jenis, d, lama!.judul);
    if (!r) return { error: BERUBAH };
    asal.set(d, r);
  }

  const punyaAsal = (r: Row) => [...asal.values()].some((x) => x._row === r._row) && lama!.jenis === baru!.jenis;
  const tulis: string[] = [];
  let dilewati = 0;
  for (const d of new Set(baru?.tanggal ?? [])) {
    const ada = baru!.jenis === "libur" ? cari("libur", d) : cari("agenda", d, baru!.judul);
    if (ada && !punyaAsal(ada)) {
      if (lama && baru!.jenis === "libur") return { error: `Tanggal ${d} sudah libur (${judulDari("libur", ada)}).` };
      dilewati++; // tambah baru: tanggal yang sudah terisi dibiarkan
      continue;
    }
    tulis.push(d);
  }
  tulis.sort();
  if (baru && !tulis.length && !lama) return { error: baru.jenis === "libur" ? "Tanggal itu sudah libur." : "Agenda itu sudah ada." };

  // Tujuan ditulis lebih dulu, asal dibuang belakangan: bila gagal di tengah, datanya tidak hilang.
  const tambah: RowInput[] = [];
  const dipakai = new Set<number>();
  for (const d of tulis) {
    const j = baru!.jenis;
    const lamaDiTanggalIni = lama?.jenis === j ? asal.get(d) : undefined;
    if (lamaDiTanggalIni) {
      dipakai.add(lamaDiTanggalIni._row);
      if (lama!.judul !== baru!.judul) await db.update(TAB[j], lamaDiTanggalIni._row, j === "libur" ? { keterangan: baru!.judul } : { judul: baru!.judul });
      continue;
    }
    if (j === "agenda") {
      tambah.push({ id: newId("G"), tanggal: d, judul: baru!.judul });
      continue;
    }
    const api = baru!.api.includes(d);
    const bekas = data.get("libur")!.find((r) => r.tanggal === d && r.sumber === "dihapus");
    if (bekas) await db.update("Libur", bekas._row, { keterangan: baru!.judul, sumber: api ? "api" : "manual+api" });
    else tambah.push({ tanggal: d, keterangan: baru!.judul, sumber: api ? "api" : "manual" });
  }
  if (tambah.length) await db.append(TAB[baru!.jenis], ...tambah);

  if (lama) {
    const buang: number[] = [];
    for (const r of asal.values()) {
      if (dipakai.has(r._row)) continue;
      if (lama.jenis === "libur" && dariApi(r.sumber)) await db.update("Libur", r._row, { sumber: "dihapus" });
      else buang.push(r._row);
    }
    if (buang.length) await db.deleteRows(TAB[lama.jenis], buang);
  }

  const hasil = baru && tulis.length ? { ...baru, tanggal: tulis, api: baru.api.filter((d) => tulis.includes(d)) } : null;
  const aksi = !lama ? "Tambah" : !baru ? "Hapus" : "Ubah";
  await audit(me, `${aksi} kalender`, ringkas(hasil ?? lama!), lama ? ringkas(lama) : null, hasil ? ringkas(hasil) : null);
  revalidatePath("/", "layout");
  const catatan = dilewati ? ` ${dilewati} tanggal dilewati karena sudah terisi.` : "";
  return { ok: (!lama ? "Ditambahkan." : !baru ? "Dihapus." : "Disimpan.") + catatan, lama, baru: hasil };
}

export async function sinkronLiburAction(): Promise<{ ok?: string; error?: string }> {
  const me = await actionStaff();
  const r = await sinkronLibur(me);
  if (!r.ok) return { error: r.error };
  revalidatePath("/", "layout");
  return { ok: r.pesan };
}
