import type { Metadata } from "next";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { btnGhost, btnPrimary, PageHead } from "@/components/admin/ui";
import { geserTahun, jumlah, labelTahun, NOL } from "@/lib/pmb/aturan";
import { listBayar, listMurid, pilihanTahun, sudahBayar } from "@/lib/repo/keuangan";
import { requireYayasan } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { PilihTahun } from "../tab";
import { UnggahExcel } from "../unggah";
import { MuridGrid, type MuridBaris } from "./grid";
import { TambahMurid } from "./tambah";

export const metadata: Metadata = { title: "Murid PMB" };

export default async function MuridPmb({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await requireYayasan();
  const { daftar, dipilih, tahun } = await pilihanTahun((await searchParams).t);
  const [semua, bayar] = await Promise.all([listMurid(), listBayar({ tahun: dipilih })]);
  const lunas = sudahBayar(bayar);
  const aturan = tahun.find((t) => t.id === dipilih)?.aturan ?? null;
  const murid = semua.filter((m) => m.tahun === dipilih);
  const sudahLanjut = new Set(murid.map((m) => m.asal_id).filter(Boolean));
  const lalu = semua.filter((m) => m.tahun === geserTahun(dipilih, -1) && m.status === "Aktif" && !sudahLanjut.has(m.id)).map((m) => ({ id: m.id, nama: m.nama, kategori: m.kategori }));
  const rows: MuridBaris[] = murid.map((m) => ({
    id: m.id,
    nama: m.nama,
    kategori: m.kategori,
    tgl: m.tgl_daftar,
    gelombang: m.gelombang,
    cara: m.cara_bayar,
    keringanan: aturan?.keringanan.find((k) => k.kode === m.keringanan)?.nama ?? m.keringanan,
    kodeKeringanan: m.keringanan,
    tagihan: m.tagihan,
    total: m.total,
    dibayar: jumlah(lunas.get(m.id) ?? NOL),
    alasan: m.alasan,
    catatan: m.catatan,
    status: m.status,
    bayar: bayar.filter((b) => b.murid_id === m.id).map((b) => ({ id: b.id, no: b.no_kuitansi, tanggal: b.tanggal, total: b.total, metode: b.metode, status: b.status, alasan: b.alasan_batal })),
  }));

  return (
    <>
      <PageHead title="Murid PMB" desc={`Tahun ajaran ${labelTahun(dipilih)}. Klik angka atau nama di tabel untuk mengubah, seperti di Excel.`}>
        <PilihTahun daftar={daftar} dipilih={dipilih} />
        <UnggahExcel tahun={dipilih} />
        <a href={`/api/keuangan/ekspor/${dipilih}`} className={btnGhost}>
          <FileSpreadsheet className="size-4" /> Unduh Excel
        </a>
        {aturan && <TambahMurid key={dipilih} tahun={dipilih} aturan={aturan} lalu={lalu} hariIni={nowParts().date} />}
      </PageHead>
      {!aturan && (
        <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <p>Aturan PMB {labelTahun(dipilih)} belum dibuat, jadi murid baru belum bisa ditambahkan.</p>
          <Link href="/admin/keuangan/pmb" className={btnPrimary}>
            Buka Aturan & Docs
          </Link>
        </div>
      )}
      <MuridGrid key={dipilih} rows={rows} hariIni={nowParts().date} opsiKeringanan={aturan?.keringanan.map((k) => ({ kode: k.kode, nama: k.nama })) ?? []} />
    </>
  );
}
