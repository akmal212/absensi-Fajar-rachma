import { TEMPLATE_CSV } from "@/lib/import-pegawai";
import { apiAdmin, handle } from "@/lib/session";

export const GET = handle(async () => {
  await apiAdmin();
  return new Response(TEMPLATE_CSV, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="contoh-import-pegawai.csv"' },
  });
});
