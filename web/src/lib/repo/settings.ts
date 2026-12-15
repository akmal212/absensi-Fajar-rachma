import "server-only";
import { db } from "../db";
import { DEFAULT_SETTINGS } from "../schema";

export type Settings = {
  nama_sekolah: string;
  logo_file_id: string;
  login_bg_file_id: string;
  warna_utama: string;
  lat: number;
  lng: number;
  radius_meter: number;
  batas_akurasi_gps: number;
  di_luar_radius: "tolak" | "review";
  jam_masuk: string;
  toleransi_telat_menit: number;
  jam_pulang: string;
  hari_kerja: number[];
  zona_waktu: string;
  /** tanggal (YYYY-MM-DD) → keterangan libur nasional */
  libur: Record<string, string>;
  /** tanggal libur yang berasal dari sinkron internet (bukan input manual) */
  libur_otomatis: string[];
};

/** Hari kerja = termasuk hari kerja mingguan DAN bukan tanggal libur nasional. */
export const isHariKerja = (s: Pick<Settings, "hari_kerja" | "libur">, date: string, isoDay: number) =>
  s.hari_kerja.includes(isoDay) && !(date in s.libur);

const num = (v: string, d: number) => (Number.isFinite(parseFloat(v)) ? parseFloat(String(v).replace(",", ".")) : d);

export async function getSettings(): Promise<Settings> {
  const rows = await db.all("Pengaturan");
  const raw: Record<string, string> = Object.fromEntries(DEFAULT_SETTINGS.map((s) => [s.key, s.value]));
  for (const r of rows) if (r.key) raw[r.key] = r.value ?? "";
  const libur: Record<string, string> = {};
  const liburOtomatis: string[] = [];
  try {
    for (const r of await db.all("Libur")) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.tanggal ?? "") || r.sumber === "dihapus") continue; // "dihapus" = penanda agar sinkron tidak menambah lagi
      libur[r.tanggal] = r.keterangan ?? "";
      if (r.sumber === "api") liburOtomatis.push(r.tanggal);
    }
  } catch {
    // Tab "Libur" belum dibuat (jalankan npm run setup:sheet): anggap tidak ada libur nasional.
  }
  const color = /^#[0-9a-f]{6}$/i.test(raw.warna_utama) ? raw.warna_utama : "#01AF67";
  return {
    nama_sekolah: raw.nama_sekolah || "Fajar Rachma",
    logo_file_id: raw.logo_file_id,
    login_bg_file_id: raw.login_bg_file_id ?? "",
    warna_utama: color,
    lat: num(raw.lat, 0),
    lng: num(raw.lng, 0),
    radius_meter: num(raw.radius_meter, 100),
    batas_akurasi_gps: num(raw.batas_akurasi_gps, 150),
    di_luar_radius: raw.di_luar_radius === "review" ? "review" : "tolak",
    jam_masuk: raw.jam_masuk || "07:00",
    toleransi_telat_menit: num(raw.toleransi_telat_menit, 0),
    jam_pulang: raw.jam_pulang || "14:00",
    hari_kerja: (raw.hari_kerja || "1,2,3,4,5,6")
      .split(",")
      .map((x) => parseInt(x))
      .filter((x) => x >= 1 && x <= 7),
    zona_waktu: raw.zona_waktu || "Asia/Jakarta",
    libur,
    libur_otomatis: liburOtomatis,
  };
}

export async function saveSettings(patch: Partial<Record<string, string>>) {
  const rows = await db.all("Pengaturan", { fresh: true });
  const add: { key: string; value: string; keterangan: string }[] = [];
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const row = rows.find((r) => r.key === key);
    if (row) await db.update("Pengaturan", row._row, { value });
    else
      add.push({
        key,
        value,
        keterangan: DEFAULT_SETTINGS.find((s) => s.key === key)?.keterangan ?? "",
      });
  }
  if (add.length) await db.append("Pengaturan", ...add);
}

/** Data publik untuk branding (dipakai di layout). */
export async function getBranding() {
  try {
    const s = await getSettings();
    return {
      name: s.nama_sekolah,
      color: s.warna_utama,
      logo: s.logo_file_id ? `/api/branding/logo?v=${s.logo_file_id}` : "/logo.png",
      loginBg: s.login_bg_file_id ? `/api/branding/login-bg?v=${s.login_bg_file_id}` : null,
    };
  } catch {
    return { name: "Fajar Rachma", color: "#01AF67", logo: "/logo.png", loginBg: null };
  }
}
