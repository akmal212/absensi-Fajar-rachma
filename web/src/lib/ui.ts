/** ID file Drive / lokal dari kolom sheet (bisa berupa link Drive lengkap atau ID). */
export function photoId(v: string) {
  if (!v) return "";
  const m = v.match(/\/d\/([\w-]+)/) || v.match(/[?&]id=([\w-]+)/);
  return m ? m[1] : v;
}

/** URL foto via proxy (cek login), dari link Drive / ID yang tersimpan di sheet. */
export const fileUrl = (v: string) => (v ? `/api/files/${encodeURIComponent(photoId(v))}` : "");

export const STATUS_TONE: Record<string, string> = {
  Tepat: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Normal: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Disetujui: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "Sudah Ditransfer": "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Telat: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300",
  "Pulang Cepat": "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300",
  Menunggu: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300",
  "Belum Dibayar": "bg-slate-100 dark:bg-slate-500/20 text-slate-700 dark:text-slate-300",
  "Perlu Review": "bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300",
  Ditolak: "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300",
  Alpa: "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300",
  Izin: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Sakit: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Acara: "bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300",
  Cuti: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300",
  Libur: "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300",
};

/** Nama jenis pengajuan untuk ditampilkan ("Acara" → "Izin Acara"; data lama "Izin"/"Cuti" tetap). */
export const labelJenis = (j: string) => (j === "Acara" ? "Izin Acara" : j === "Sakit" ? "Izin Sakit" : j);

/** Nama aplikasi; nama sekolah yang sudah diawali "Absensi" tidak diberi awalan lagi. */
export const namaApp = (nama: string) => (/^absensi\b/i.test(nama) ? nama : `Absensi ${nama}`);
