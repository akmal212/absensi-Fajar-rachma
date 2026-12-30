/**
 * Pembatas spam best-effort. Disimpan di memori instance, jadi di serverless hanya memperlambat
 * (bukan jaminan penuh). Banjir besar ditahan firewall Vercel, bukan di sini.
 */
// Lewat globalThis supaya form login dan route API dalam satu instance berbagi hitungan (pola db.ts).
const g = globalThis as unknown as { __batas?: Map<string, { n: number; sampai: number }> };
const catatan = (g.__batas ??= new Map());

const aktif = (kunci: string) => {
  const c = catatan.get(kunci);
  return c && c.sampai > Date.now() ? c : null;
};

export const penuh = (kunci: string, maks: number) => (aktif(kunci)?.n ?? 0) >= maks;
export const hapusBatas = (kunci: string) => void catatan.delete(kunci);

export function catat(kunci: string, jendelaMs: number) {
  const c = aktif(kunci);
  if (c) return void c.n++;
  if (catatan.size > 5000) for (const [k, v] of catatan) if (v.sampai <= Date.now()) catatan.delete(k);
  catatan.set(kunci, { n: 1, sampai: Date.now() + jendelaMs });
}

/** Hitung satu permintaan; true bila sudah melewati batas. */
export function lewatBatas(kunci: string, maks: number, jendelaMs: number) {
  if (penuh(kunci, maks)) return true;
  catat(kunci, jendelaMs);
  return false;
}

/** IP pemanggil. Di Vercel header ini diisi platform, tidak bisa dipalsukan klien. */
export const ipDari = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "lokal";
