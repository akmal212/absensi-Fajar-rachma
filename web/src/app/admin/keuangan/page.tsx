import type { Metadata } from "next";
import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { btnGhost, PageHead, Stat, Table, td, th } from "@/components/admin/ui";
import { KATEGORI, labelTahun, NAMA_KATEGORI, NAMA_POS } from "@/lib/pmb/aturan";
import { listBayar, listKas, listMurid, pilihanTahun, rekapTahun, type SaldoPos } from "@/lib/repo/keuangan";
import { requireYayasan } from "@/lib/session";
import { formatPeriode, rupiah } from "@/lib/time";
import { GrafikBatang } from "./grafik";
import { PilihTahun } from "./tab";

export const metadata: Metadata = { title: "Keuangan" };

const Uang = ({ n }: { n: number }) => <span className="text-xl sm:text-2xl">{rupiah(n)}</span>;
const minus = "text-red-600 dark:text-red-300";

export default async function Keuangan({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await requireYayasan();
  const { daftar, dipilih } = await pilihanTahun((await searchParams).t);
  const [murid, bayar, kas] = await Promise.all([listMurid(), listBayar(), listKas()]);
  const r = rekapTahun(dipilih, murid, bayar, kas);
  const semua = daftar.map((t) => (t === dipilih ? r : rekapTahun(t, murid, bayar, kas))).filter((x) => x.masuk || x.keluar || x.jumlahMurid);
  const lalu = semua.find((x) => x.tahun < dipilih);
  const naik = lalu?.masuk ? Math.round(((r.masuk - lalu.masuk) / lalu.masuk) * 100) : null;

  const baris = (x: SaldoPos) => (
    <tr key={x.pos}>
      <td className={`${td} font-medium`}>
        <Link href={`/admin/keuangan/kas?t=${dipilih}&pos=${x.pos}`} className="hover:text-brand-700">
          {NAMA_POS[x.pos]}
        </Link>
      </td>
      <td className={`${td} text-right tabular-nums`}>{rupiah(x.masuk)}</td>
      <td className={`${td} text-right tabular-nums`}>{rupiah(x.keluar)}</td>
      <td className={`${td} text-right font-semibold tabular-nums ${x.saldo < 0 ? minus : ""}`}>{rupiah(x.saldo)}</td>
    </tr>
  );
  const kepala = (judul: string) => (
    <thead>
      <tr>
        <th className={th}>{judul}</th>
        <th className={`${th} !text-right`}>Masuk</th>
        <th className={`${th} !text-right`}>Keluar</th>
        <th className={`${th} !text-right`}>Saldo</th>
      </tr>
    </thead>
  );

  return (
    <>
      <PageHead title="Keuangan PMB" desc={`Tahun ajaran ${labelTahun(dipilih)}. Semua angka dihitung dari transaksi yang tercatat.`}>
        <PilihTahun daftar={daftar} dipilih={dipilih} />
        <a href={`/api/keuangan/ekspor/${dipilih}`} className={btnGhost}>
          <FileSpreadsheet className="size-4" /> Unduh Excel
        </a>
      </PageHead>

      <div className="stagger grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <Stat label="Pemasukan" value={<Uang n={r.masuk} />} sub={naik === null ? "Belum ada pembanding" : naik === 0 ? `Hampir sama dengan ${labelTahun(lalu!.tahun)}` : `${naik > 0 ? "Naik" : "Turun"} ${Math.abs(naik)}% dari ${labelTahun(lalu!.tahun)}`} />
        <Stat label="Pengeluaran" value={<Uang n={r.keluar} />} sub={r.masuk ? `${Math.round((r.keluar / r.masuk) * 100)}% dari pemasukan` : undefined} />
        <Stat label="Saldo 6 pos" value={<Uang n={r.saldo} />} tone={r.saldo < 0 ? minus : "text-brand-700"} sub="Tanpa SPP & administrasi" />
        <Link href={`/admin/keuangan/murid?t=${dipilih}`} className="contents">
          <Stat label="Belum lunas" value={r.belumLunas} tone={r.belumLunas ? "text-amber-600 dark:text-amber-300" : "text-ink"} sub={r.belumLunas ? `Sisa tagihan ${rupiah(r.tagihan - r.terbayar)}` : `${r.jumlahMurid} murid, semua lunas`} />
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <GrafikBatang catatan={r.tanpaTanggal.masuk || r.tanpaTanggal.keluar ? `Belum termasuk transaksi tanpa tanggal: masuk ${rupiah(r.tanpaTanggal.masuk)}, keluar ${rupiah(r.tanpaTanggal.keluar)}.` : undefined} judul={`Per bulan, ${labelTahun(dipilih)}`} data={r.perBulan.map((b) => ({ label: `${formatPeriode(b.bulan).slice(0, 3)} ${b.bulan.slice(2, 4)}`, panjang: formatPeriode(b.bulan), masuk: b.masuk, keluar: b.keluar }))} />
        <GrafikBatang judul="Pertumbuhan antar tahun" data={[...semua].reverse().map((x) => ({ label: `${x.tahun.slice(2, 4)}/${x.tahun.slice(7)}`, panjang: labelTahun(x.tahun), masuk: x.masuk, keluar: x.keluar }))} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 space-y-4">
          <h2 className="font-semibold">Saldo per pos</h2>
          <Table>
            {kepala("Pos")}
            <tbody>
              {r.perPos.map(baris)}
              <tr className="font-bold">
                <td className={td}>Jumlah</td>
                <td className={`${td} text-right tabular-nums`}>{rupiah(r.perPos.reduce((a, x) => a + x.masuk, 0))}</td>
                <td className={`${td} text-right tabular-nums`}>{rupiah(r.perPos.reduce((a, x) => a + x.keluar, 0))}</td>
                <td className={`${td} text-right tabular-nums`}>{rupiah(r.perPos.reduce((a, x) => a + x.saldo, 0))}</td>
              </tr>
            </tbody>
          </Table>
          <h2 className="pt-2 font-semibold">Titipan untuk bendahara</h2>
          <p className="-mt-3 text-sm text-muted">SPP Juli dan administrasi. Saldo berarti uang yang belum disetor.</p>
          <Table>
            {kepala("Titipan")}
            <tbody>{r.titipan.map(baris)}</tbody>
          </Table>
        </section>
        <section>
          <h2 className="mb-4 font-semibold">Jumlah murid ({r.jumlahMurid})</h2>
          <ul className="card divide-y divide-line">
            {KATEGORI.map((k) => (
              <li key={k} className="flex justify-between px-4 py-2.5 text-sm">
                <span>{NAMA_KATEGORI[k]}</span>
                <b className="tabular-nums">{r.murid[k]}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
