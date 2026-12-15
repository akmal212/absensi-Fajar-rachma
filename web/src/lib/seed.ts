import bcrypt from "bcryptjs";
import { DEFAULT_SETTINGS, TABS } from "./schema";

/** Data awal untuk database lokal (mode development tanpa Google Sheets). */
export async function seedLocalDb() {
  const data: Record<string, Record<string, string>[]> = {};
  for (const tab of Object.keys(TABS)) data[tab] = [];
  data.Pengaturan = DEFAULT_SETTINGS.map((s) => ({ ...s }));
  const blank = Object.fromEntries(TABS.Pegawai.map((c) => [c, ""]));
  data.Pegawai = [
    {
      ...blank,
      id: "ADMIN",
      id_login: "admin",
      nama: "Administrator",
      jabatan: "Tata Usaha",
      role: "yayasan",
      password_hash: await bcrypt.hash("admin123", 10),
      aktif: "Ya",
    },
    {
      ...blank,
      id: "G0001",
      id_login: "198701012010011001",
      nama: "Budi Santoso",
      jabatan: "Guru Matematika",
      role: "guru",
      aktif: "Ya",
    },
  ];
  return data;
}
