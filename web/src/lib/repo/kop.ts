import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { db } from "../db";
import { readFile } from "../files";
import { KOP_BAWAAN, zKop, type Kop } from "../pmb/kop";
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
export type KopCetak = { kop: Kop; logo: LogoKop };

/** Kop siap cetak untuk PDF dan Word; null bila kop dimatikan. */
export async function kopCetak(): Promise<KopCetak | null> {
  const kop = await getKop({ fresh: true });
  if (!kop.tampil) return null;
  const f = kop.logo ? await readFile(kop.logo) : null;
  if (f && (f.mime === "image/png" || f.mime === "image/jpeg")) return { kop, logo: { data: f.data, format: f.mime === "image/png" ? "png" : "jpg" } };
  // Logo unggahan tidak terbaca (mis. terhapus di Drive): pakai bawaan supaya dokumen tetap bisa diunduh.
  return { kop: { ...kop, logo: "", rasio: KOP_BAWAAN.rasio }, logo: { data: await fs.readFile(path.join(process.cwd(), "public", "kop-logo.png")), format: "png" } };
}
