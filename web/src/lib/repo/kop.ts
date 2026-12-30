import "server-only";
import { db } from "../db";
import { readFile } from "../files";
import { adaKop, KOP_BAWAAN, zKop, type Kop } from "../pmb/kop";
import { saveSettings } from "./settings";

const KUNCI = "kop_surat";

/** Kop disimpan sebagai JSON di tab Pengaturan. Kosong atau rusak (mis. teredit di Sheet) = bawaan. */
export async function getKop(o: { fresh?: boolean } = {}): Promise<Kop> {
  const r = (await db.all("Pengaturan", o)).find((x) => x.key === KUNCI);
  if (!r?.value) return KOP_BAWAAN;
  try {
    return zKop.parse(JSON.parse(r.value));
  } catch {
    return KOP_BAWAAN;
  }
}

export const saveKop = (k: Kop) => saveSettings({ [KUNCI]: JSON.stringify(k) });

export type LogoKop = { data: Buffer; format: "png" | "jpg" };
export type KopCetak = { kop: Kop; logo: LogoKop | null };

/** Kop siap cetak untuk PDF dan Word; null bila kop dimatikan atau belum diisi. */
export async function kopCetak(): Promise<KopCetak | null> {
  const kop = await getKop({ fresh: true });
  if (!adaKop(kop)) return null;
  // Logo yang tidak terbaca (mis. terhapus di Drive) dilewati supaya dokumen tetap bisa diunduh.
  const f = kop.logo ? await readFile(kop.logo) : null;
  const logo: LogoKop | null = f && (f.mime === "image/png" || f.mime === "image/jpeg") ? { data: f.data, format: f.mime === "image/png" ? "png" : "jpg" } : null;
  return { kop, logo };
}
