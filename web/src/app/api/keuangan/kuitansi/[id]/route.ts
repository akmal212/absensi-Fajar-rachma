import { promises as fs } from "fs";
import path from "path";
import { readFile } from "@/lib/files";
import { renderKuitansi } from "@/lib/pdf/keuangan";
import { jumlah, NOL } from "@/lib/pmb/aturan";
import { listBayar, listMurid, sudahBayar } from "@/lib/repo/keuangan";
import { getSettings } from "@/lib/repo/settings";
import { apiYayasan, handle, HttpError } from "@/lib/session";

export const runtime = "nodejs";

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await apiYayasan();
  const { id } = await ctx.params;
  const semua = await listBayar();
  const b = semua.find((x) => x.id === id);
  if (!b) throw new HttpError(404, "Kuitansi tidak ditemukan");
  const m = (await listMurid({ tahun: b.tahun })).find((x) => x.id === b.murid_id);
  // Sisa dihitung sampai kuitansi ini, supaya cetak ulang kuitansi lama tidak berubah.
  const sampai = semua.slice(0, semua.indexOf(b) + 1);
  const sisa = m ? m.total - jumlah(sudahBayar(sampai).get(m.id) ?? NOL) : 0;
  const s = await getSettings();
  const custom = s.logo_file_id ? await readFile(s.logo_file_id) : null;
  const logo = custom && /png|jpe?g/.test(custom.mime) ? custom.data : await fs.readFile(path.join(process.cwd(), "public", "logo.png")).catch(() => undefined);
  const pdf = await renderKuitansi(b, m, { school: s.nama_sekolah, color: s.warna_utama, logo, sisa });
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${b.no_kuitansi}.pdf"`, "Cache-Control": "private, no-store" } });
});
