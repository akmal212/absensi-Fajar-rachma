import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { PageHead } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { labelTahun } from "@/lib/pmb/aturan";
import { getTahun } from "@/lib/repo/keuangan";
import { getKop } from "@/lib/repo/kop";
import { requireYayasan } from "@/lib/session";
import { AksiTahun } from "../aksi";
import { EditorPmb } from "./editor";

export async function generateMetadata({ params }: { params: Promise<{ tahun: string }> }): Promise<Metadata> {
  return { title: `PMB ${labelTahun((await params).tahun)}` };
}

export default async function EditPmb({ params }: { params: Promise<{ tahun: string }> }) {
  await requireYayasan();
  const [t, kop] = await Promise.all([getTahun((await params).tahun, { fresh: true }), getKop({ fresh: true })]);
  if (!t) notFound();
  return (
    <>
      <Link href="/admin/keuangan/pmb" className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700">
        <ChevronLeft className="size-4" /> Semua tahun
      </Link>
      <PageHead title={`PMB ${labelTahun(t.id)}`} desc={t.status === "Aktif" ? "Tahun ini sedang aktif." : "Setelah selesai dicek, klik Aktifkan."}>
        <Badge tone={t.status === "Aktif" ? "Disetujui" : t.status === "Draf" ? "Telat" : ""}>{t.status}</Badge>
        <AksiTahun id={t.id} status={t.status} bisaHapus={false} />
      </PageHead>
      <EditorPmb key={t.id} tahun={t.id} aturanAwal={t.aturan} dokumenAwal={t.dokumen} kop={kop} />
    </>
  );
}
