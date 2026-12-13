import "server-only";
import { db } from "./db";
import { audit } from "./repo/audit";
import { nowParts } from "./time";

/** Sumber data libur nasional (tidak resmi, tanpa API key). Tanggalnya tidak diberi nol di depan ("2026-01-1"). */
const SUMBER = "https://api-harilibur.vercel.app/api?year=";

type Item = { holiday_date?: unknown; holiday_name?: unknown; is_national_holiday?: unknown };
export type SinkronHasil = { ok: true; ditambah: number; pesan: string } | { ok: false; error: string };

/** "2026-1-5" → "2026-01-05"; tidak valid → null. */
export function normalTanggal(v: unknown) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(v ?? "").trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

async function ambilTahun(year: number): Promise<{ tanggal: string; keterangan: string }[]> {
  const res = await fetch(SUMBER + year, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  if (!Array.isArray(data)) return []; // mis. {"message":"Data tidak tersedia."}
  const out: { tanggal: string; keterangan: string }[] = [];
  for (const x of data as Item[]) {
    if (x?.is_national_holiday !== true) continue; // cuti bersama / libur lokal tidak dipakai
    const tanggal = normalTanggal(x.holiday_date);
    const keterangan = String(x.holiday_name ?? "").trim().slice(0, 80);
    if (tanggal && keterangan) out.push({ tanggal, keterangan });
  }
  return out;
}

/**
 * Tambahkan libur nasional dari internet. Aman dijalankan berulang:
 * hanya menambah tanggal (hari ini ke depan) yang belum ada di tab "Libur" (termasuk yang sengaja dihapus admin).
 * Tidak pernah mengubah atau menghapus baris yang ada.
 */
export async function sinkronLibur(by: { nama: string; id: string }): Promise<SinkronHasil> {
  const today = nowParts().date;
  const year = Number(today.slice(0, 4));
  const baru = new Map<string, string>();
  let gagal = 0;
  for (const y of [year, year + 1]) {
    try {
      for (const l of await ambilTahun(y)) if (l.tanggal >= today) baru.set(l.tanggal, l.keterangan);
    } catch {
      gagal++;
    }
  }
  if (gagal === 2) return { ok: false, error: "Sumber data libur tidak bisa dihubungi. Tidak ada yang diubah." };

  const ada = new Set((await db.all("Libur", { fresh: true })).map((r) => r.tanggal));
  const tambah = [...baru].filter(([t]) => !ada.has(t)).sort(([a], [b]) => a.localeCompare(b));
  if (tambah.length) {
    await db.append("Libur", ...tambah.map(([tanggal, keterangan]) => ({ tanggal, keterangan, sumber: "api" })));
    await audit(by, "Sinkron libur nasional", `${tambah.length} tanggal`, null, tambah.map(([t, k]) => `${t} ${k}`).join("; "));
  }
  const catatan = gagal ? " (sebagian tahun gagal diambil)" : "";
  return {
    ok: true,
    ditambah: tambah.length,
    pesan: tambah.length ? `${tambah.length} libur baru ditambahkan${catatan}.` : `Tidak ada libur baru dari sumber${catatan}.`,
  };
}
