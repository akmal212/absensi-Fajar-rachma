/** Kop surat dokumen PMB. Fungsi murni, dipakai pratinjau web, PDF, Word, dan form pengaturannya. */
import { z } from "zod";

export const zKop = z.object({
  tampil: z.boolean(),
  nama: z.string().trim().max(60, "Baris nama terlalu panjang"),
  sub: z.string().trim().max(70, "Baris kedua terlalu panjang"),
  keterangan: z.string().max(500, "Keterangan terlalu panjang"),
  warna: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Warna harus kode hex"),
  /** ID file logo unggahan; kosong = logo bawaan. */
  logo: z.string().max(100),
  /** lebar / tinggi gambar logo */
  rasio: z.number().min(0.1).max(10),
  lebarCm: z.number().min(1, "Lebar logo minimal 1 cm").max(3, "Lebar logo maksimal 3 cm"),
});
export type Kop = z.infer<typeof zKop>;

/** Sengaja kosong: identitas sekolah diisi lewat tab Kop Surat (tersimpan di Sheet dan Drive), tidak ditulis di repo. */
export const KOP_BAWAAN: Kop = {
  tampil: true,
  nama: "",
  sub: "",
  keterangan: "",
  warna: "#0C6418",
  logo: "",
  rasio: 1,
  lebarCm: 1.7,
};

export const MAKS_BARIS_KOP = 5;
export const barisKop = (k: Kop) => k.keterangan.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, MAKS_BARIS_KOP);

/** Ukuran logo (cm): selebar pengaturan, tetapi tingginya dibatasi supaya kop tidak memakan halaman. */
export function ukuranLogo(k: Kop) {
  const t = Math.min(3, k.lebarCm / k.rasio);
  return { lebar: t * k.rasio, tinggi: t };
}

export const urlLogo = (k: Kop) => (k.logo ? `/api/files/${encodeURIComponent(k.logo)}` : "");

/** Kop yang belum diisi apa pun tidak dicetak (supaya tidak muncul garis saja). */
export const adaKop = (k: Kop) => k.tampil && Boolean(k.nama || k.sub || k.logo || barisKop(k).length);
