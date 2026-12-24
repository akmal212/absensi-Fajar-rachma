import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { geserTahun, jumlah, KATEGORI, labelTahun, NAMA_KATEGORI, DAFTAR_ULANG } from "@/lib/pmb/aturan";
import { TAHUN_BAWAAN } from "@/lib/pmb/bawaan";
import { listMurid, listTahun } from "@/lib/repo/keuangan";
import { requireYayasan } from "@/lib/session";
import { rupiah } from "@/lib/time";
import { AksiTahun, BuatTahun } from "./aksi";

export const metadata: Metadata = { title: "Aturan & Docs PMB" };

export default async function PmbPage() {
  await requireYayasan();
  const [tahun, murid] = await Promise.all([listTahun(), listMurid()]);
  return (
    <>
      <PageHead title="Aturan & Docs PMB" desc="Tarif, gelombang, dan keringanan tiap tahun. Angka di sini dipakai untuk menghitung tagihan murid dan isi dokumen.">
        {tahun.length > 0 && <BuatTahun asal={tahun.map((t) => t.id)} saran={geserTahun(tahun[0].id, 1)} />}
      </PageHead>
      {!tahun.length && (
        <div className="card space-y-3 p-6">
          <h2 className="font-semibold">Mulai dari PMB {labelTahun(TAHUN_BAWAAN)}</h2>
          <p className="max-w-prose text-sm text-muted">Isi awalnya sudah disiapkan sesuai brosur {labelTahun(TAHUN_BAWAAN)}. Setelah dibuat, semuanya bisa diedit, dan tahun berikutnya tinggal disalin.</p>
          <BuatTahun asal={[]} saran={TAHUN_BAWAAN} />
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tahun.map((t) => (
          <article key={t.id} className="card flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{labelTahun(t.id)}</h2>
              <Badge tone={t.status === "Aktif" ? "Disetujui" : t.status === "Draf" ? "Telat" : ""}>{t.status}</Badge>
            </div>
            <dl className="text-sm">
              {KATEGORI.filter((k) => !DAFTAR_ULANG.includes(k)).map((k) => (
                <div key={k} className="flex justify-between py-0.5">
                  <dt className="text-muted">{NAMA_KATEGORI[k]}</dt>
                  <dd className="tabular-nums">{rupiah(jumlah(t.aturan.kategori[k].tarif) - t.aturan.kategori[k].tarif.formulir)}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-muted">
              Diubah {t.diubah} oleh {t.diubah_oleh}
            </p>
            <div className="mt-auto flex flex-wrap gap-2">
              <Link href={`/admin/keuangan/pmb/${t.id}`} className="pressable inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-600">
                Buka & edit
              </Link>
              <AksiTahun id={t.id} status={t.status} bisaHapus={t.status === "Draf" && !murid.some((m) => m.tahun === t.id)} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
