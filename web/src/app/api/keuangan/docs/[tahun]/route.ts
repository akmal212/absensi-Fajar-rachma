import { labelTahun } from "@/lib/pmb/aturan";
import { BAGIAN, susunDokumen, type Bagian } from "@/lib/pmb/dokumen";
import { getTahun } from "@/lib/repo/keuangan";
import { kopCetak } from "@/lib/repo/kop";
import { apiYayasan, handle, HttpError } from "@/lib/session";

export const runtime = "nodejs";

/** Unduh docs PMB: ?format=pdf|docx&bagian=semua|brosur|daftar-ulang|pembayaran */
export const GET = handle(async (req: Request, ctx: { params: Promise<{ tahun: string }> }) => {
  await apiYayasan();
  const { tahun } = await ctx.params;
  const u = new URL(req.url).searchParams;
  const t = await getTahun(tahun);
  if (!t) throw new HttpError(404, "PMB tahun ini tidak ditemukan");
  const bagian = (u.get("bagian") ?? "semua") in BAGIAN ? ((u.get("bagian") ?? "semua") as Bagian) : "semua";
  const blok = susunDokumen(tahun, t.aturan, t.dokumen, bagian);
  const judul = `PMB ${labelTahun(tahun)}${bagian === "semua" ? "" : ` - ${BAGIAN[bagian]}`}`;
  const nama = `PMB-${tahun}${bagian === "semua" ? "" : `-${bagian}`}`;
  const kop = await kopCetak();
  if (u.get("format") === "docx") {
    const { buatWord } = await import("@/lib/pmb/word");
    return new Response(new Uint8Array(await buatWord(judul, blok, kop)), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="${nama}.docx"`, "Cache-Control": "private, no-store" },
    });
  }
  const { renderDokumenPmb } = await import("@/lib/pdf/keuangan");
  return new Response(new Uint8Array(await renderDokumenPmb(judul, blok, kop)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nama}.pdf"`, "Cache-Control": "private, no-store" },
  });
});
