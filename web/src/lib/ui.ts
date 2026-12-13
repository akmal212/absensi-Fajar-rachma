/** ID file Drive / lokal dari kolom sheet (bisa berupa link Drive lengkap atau ID). */
export function photoId(v: string) {
  if (!v) return "";
  const m = v.match(/\/d\/([\w-]+)/) || v.match(/[?&]id=([\w-]+)/);
  return m ? m[1] : v;
}

/** URL foto via proxy (cek login), dari link Drive / ID yang tersimpan di sheet. */
export const fileUrl = (v: string) => (v ? `/api/files/${encodeURIComponent(photoId(v))}` : "");

export const STATUS_TONE: Record<string, string> = {
  Tepat: "bg-emerald-50 text-emerald-700",
  Normal: "bg-emerald-50 text-emerald-700",
  Disetujui: "bg-emerald-50 text-emerald-700",
  "Sudah Ditransfer": "bg-emerald-50 text-emerald-700",
  Telat: "bg-amber-50 text-amber-700",
  "Pulang Cepat": "bg-amber-50 text-amber-700",
  Menunggu: "bg-sky-50 text-sky-700",
  "Belum Dibayar": "bg-slate-100 text-slate-700",
  "Perlu Review": "bg-violet-50 text-violet-700",
  Ditolak: "bg-red-50 text-red-700",
  Alpa: "bg-red-50 text-red-700",
  Izin: "bg-sky-50 text-sky-700",
  Sakit: "bg-sky-50 text-sky-700",
  Acara: "bg-violet-50 text-violet-700",
  Cuti: "bg-sky-50 text-sky-700",
  Libur: "bg-red-50 text-red-700",
};

/** Nama jenis pengajuan untuk ditampilkan ("Acara" → "Izin Acara"; data lama "Izin"/"Cuti" tetap). */
export const labelJenis = (j: string) => (j === "Acara" ? "Izin Acara" : j === "Sakit" ? "Izin Sakit" : j);
