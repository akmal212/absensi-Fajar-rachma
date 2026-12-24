import { tahunSah } from "@/lib/pmb/aturan";
import { eksporTahun } from "@/lib/pmb/excel";
import { listBayar, listKas, listMurid } from "@/lib/repo/keuangan";
import { apiYayasan, handle, HttpError } from "@/lib/session";

export const runtime = "nodejs";

export const GET = handle(async (_req: Request, ctx: { params: Promise<{ tahun: string }> }) => {
  await apiYayasan();
  const { tahun } = await ctx.params;
  if (!tahunSah(tahun)) throw new HttpError(400, "Tahun tidak valid");
  const [m, b, k] = await Promise.all([listMurid({ tahun }), listBayar({ tahun }), listKas({ tahun })]);
  return new Response(new Uint8Array(await eksporTahun(tahun, m, b, k)), {
    headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="Laporan-Keuangan-PMB-${tahun}.xlsx"`, "Cache-Control": "private, no-store" },
  });
});
