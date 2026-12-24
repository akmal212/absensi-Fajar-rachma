import type { Metadata } from "next";
import { PageHead } from "@/components/admin/ui";
import { labelTahun } from "@/lib/pmb/aturan";
import { listNotulen, pilihanTahun } from "@/lib/repo/keuangan";
import { requireYayasan } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { fileUrl } from "@/lib/ui";
import { PilihTahun } from "../tab";
import { DaftarNotulen } from "./daftar";

export const metadata: Metadata = { title: "Notulen" };

export default async function NotulenPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await requireYayasan();
  const { daftar, dipilih } = await pilihanTahun((await searchParams).t);
  const rows = await listNotulen({ tahun: dipilih });
  return (
    <>
      <PageHead title="Notulen rapat" desc={`Tahun ajaran ${labelTahun(dipilih)}. Keputusan di sini tidak otomatis mengubah aturan PMB.`}>
        <PilihTahun daftar={daftar} dipilih={dipilih} />
      </PageHead>
      <DaftarNotulen key={dipilih} tahun={dipilih} hariIni={nowParts().date} rows={rows.map((r) => ({ id: r.id, tanggal: r.tanggal, judul: r.judul, tempat: r.tempat, peserta: r.peserta, isi: r.isi, keputusan: r.keputusan, lampiran: r.lampiran ? fileUrl(r.lampiran) : "", oleh: r.dibuat_oleh }))} />
    </>
  );
}
