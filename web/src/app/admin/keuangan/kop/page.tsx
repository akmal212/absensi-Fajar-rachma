import type { Metadata } from "next";
import { PageHead } from "@/components/admin/ui";
import { getKop } from "@/lib/repo/kop";
import { requireYayasan } from "@/lib/session";
import { FormKop } from "./form";

export const metadata: Metadata = { title: "Kop Surat" };

export default async function KopPage() {
  await requireYayasan();
  const kop = await getKop({ fresh: true });
  return (
    <>
      <PageHead title="Kop Surat" desc="Muncul di semua halaman dokumen PMB (pratinjau, PDF, dan Word), untuk semua tahun ajaran." />
      <FormKop awal={kop} />
    </>
  );
}
