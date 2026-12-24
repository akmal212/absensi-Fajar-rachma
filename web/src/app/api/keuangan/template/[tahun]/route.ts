import { tahunSah } from "@/lib/pmb/aturan";
import { buatTemplate } from "@/lib/pmb/excel";
import { getTahun } from "@/lib/repo/keuangan";
import { apiYayasan, handle, HttpError } from "@/lib/session";

export const runtime = "nodejs";

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ tahun: string }> }) => {
  await apiYayasan();
  const { tahun } = await ctx.params;
  if (!tahunSah(tahun)) throw new HttpError(400, "Tahun tidak valid");
  const buf = await buatTemplate(tahun, (await getTahun(tahun))?.aturan ?? null);
  return new Response(new Uint8Array(buf), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="Template-Keuangan-PMB-${tahun}.xlsx"` },
  });
});
