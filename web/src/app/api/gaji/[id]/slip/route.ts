import { promises as fs } from "fs";
import path from "path";
import { readFile } from "@/lib/files";
import { renderSlip } from "@/lib/pdf/slip";
import { gajiTerkirim, listGaji, rekeningGaji } from "@/lib/repo/gaji";
import { getPegawai } from "@/lib/repo/pegawai";
import { getSettings, listUnit, settingsFor } from "@/lib/repo/settings";
import { apiUser, handle, hasGajiAccess, HttpError, isStaff } from "@/lib/session";

export const runtime = "nodejs";

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await apiUser();
  const { id } = await ctx.params;
  const g = (await listGaji()).find((x) => x.id === id);
  if (!g) throw new HttpError(404, "Data gaji tidak ditemukan");
  if (g.pegawai_id === me.id) {
    if (!gajiTerkirim(g)) throw new HttpError(403, "Gaji belum dikirim yayasan");
  } else {
    if (!isStaff(me)) throw new HttpError(403, "Bukan slip milikmu");
    if (!(await hasGajiAccess(me))) throw new HttpError(403, "Bagian gaji terkunci. Masukkan password yayasan di halaman Gaji.");
  }

  const [s, p] = await Promise.all([getSettings(), getPegawai(g.pegawai_id)]);
  let logo: Buffer | undefined;
  const custom = s.logo_file_id ? await readFile(s.logo_file_id) : null;
  if (custom && /png|jpe?g/.test(custom.mime)) logo = custom.data;
  else logo = await fs.readFile(path.join(process.cwd(), "public", "logo.png")).catch(() => undefined);

  const pdf = await renderSlip({ ...g, ...rekeningGaji(g, p) }, { school: s.nama_sekolah, color: settingsFor(s, await listUnit(s), p?.unit ?? "").warna_utama, logo, id_login: p?.id_login ?? "", jabatan: p?.jabatan ?? "" });
  const name = `Slip-Gaji-${g.periode}-${g.nama.replace(/[^\w]+/g, "-")}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}"`, "Cache-Control": "private, no-store" },
  });
});
