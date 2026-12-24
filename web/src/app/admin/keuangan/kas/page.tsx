import type { Metadata } from "next";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { btnGhost, PageHead } from "@/components/admin/ui";
import { KATEGORI, labelTahun, NAMA_KATEGORI, NAMA_POS, POS } from "@/lib/pmb/aturan";
import { listBayar, listKas, listMurid, pilihanTahun, type PosKas } from "@/lib/repo/keuangan";
import { requireYayasan } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { fileUrl } from "@/lib/ui";
import { PilihTahun } from "../tab";
import { UnggahExcel } from "../unggah";
import { KasTabel } from "./tabel";

export const metadata: Metadata = { title: "Kas" };

export default async function KasPage({ searchParams }: { searchParams: Promise<{ t?: string; pos?: string }> }) {
  await requireYayasan();
  const sp = await searchParams;
  const { daftar, dipilih } = await pilihanTahun(sp.t);
  const [semuaKas, bayar, murid] = await Promise.all([listKas({ tahun: dipilih }), listBayar({ tahun: dipilih }), listMurid({ tahun: dipilih })]);
  const adaLain = semuaKas.some((k) => k.pos === "lain");
  const daftarPos: PosKas[] = [...POS, ...(adaLain ? (["lain"] as const) : [])];
  const pos = daftarPos.find((p) => p === sp.pos) ?? "formulir";
  // Pembayaran murid diringkas per kategori, sama seperti baris "TK Baru 20 anak @ ..." di Excel lama.
  const dariMurid =
    pos === "lain"
      ? []
      : KATEGORI.map((k) => {
          const id = new Set(murid.filter((m) => m.kategori === k).map((m) => m.id));
          const b = bayar.filter((x) => x.status === "Sah" && id.has(x.murid_id) && x.nominal[pos] > 0);
          return { nama: `${NAMA_KATEGORI[k]}, ${new Set(b.map((x) => x.murid_id)).size} anak`, nominal: b.reduce((a, x) => a + x.nominal[pos], 0) };
        }).filter((x) => x.nominal);

  return (
    <>
      <PageHead title="Kas" desc={`Tahun ajaran ${labelTahun(dipilih)}. Pembayaran murid masuk otomatis, di sini cukup mencatat yang lain.`}>
        <PilihTahun daftar={daftar} dipilih={dipilih} />
        <UnggahExcel tahun={dipilih} />
        <a href={`/api/keuangan/ekspor/${dipilih}`} className={btnGhost}>
          <FileSpreadsheet className="size-4" /> Unduh Excel
        </a>
      </PageHead>
      <nav aria-label="Pos" className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {daftarPos.map((p) => (
          <Link key={p} href={`/admin/keuangan/kas?t=${dipilih}&pos=${p}`} prefetch={false} aria-current={p === pos ? "page" : undefined} className={`pressable inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${p === pos ? "border-brand bg-brand text-white" : "border-line bg-surface hover:bg-surface-2"}`}>
            {NAMA_POS[p]}
          </Link>
        ))}
      </nav>
      <KasTabel
        key={`${dipilih}${pos}`}
        tahun={dipilih}
        daftarTahun={daftar}
        pos={pos}
        hariIni={nowParts().date}
        dariMurid={dariMurid}
        rows={semuaKas.filter((k) => k.pos === pos).map((k) => ({ id: k.id, tanggal: k.tanggal, jenis: k.jenis, kategori: k.kategori, keterangan: k.keterangan, nominal: k.nominal, nota: k.nota ? fileUrl(k.nota) : "", pasangan: Boolean(k.pasangan_id) }))}
      />
    </>
  );
}
