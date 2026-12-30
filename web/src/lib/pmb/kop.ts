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

/** Sesuai file "Kop Surat Yayasan Fajar Rachma A4.docx". */
export const KOP_BAWAAN: Kop = {
  tampil: true,
  nama: "YAYASAN “FAJAR RACHMA”",
  sub: "PERUM PADEPOKAN  GANESA II",
  keterangan: "Jl. Padepokan Ganesa II  Blok A Pandean Lamper - Semarang\nTELP. (024)  6723683 - 6732686 - 6731254\nKelompok Bermain / Play Group, Taman Kanak - Kanak & Taman Pendidikan Al - Qur’an",
  warna: "#0C6418",
  logo: "",
  rasio: 615087 / 756000,
  lebarCm: 1.7,
};

export const MAKS_BARIS_KOP = 5;
export const barisKop = (k: Kop) => k.keterangan.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, MAKS_BARIS_KOP);

/** Ukuran logo (cm): selebar pengaturan, tetapi tingginya dibatasi supaya kop tidak memakan halaman. */
export function ukuranLogo(k: Kop) {
  const t = Math.min(3, k.lebarCm / k.rasio);
  return { lebar: t * k.rasio, tinggi: t };
}

export const urlLogo = (k: Kop) => (k.logo ? `/api/files/${encodeURIComponent(k.logo)}` : "/kop-logo.png");
