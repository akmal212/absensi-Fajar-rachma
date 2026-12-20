import type { Metadata } from "next";
import { Paperclip } from "lucide-react";
import { BilahPilih, PilihBaris, PilihProvider, PilihSemua } from "@/components/admin/pilih";
import { PageHead, Table, td, th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { hariIzin, listIzin } from "@/lib/repo/izin";
import { formatTanggal } from "@/lib/time";
import { fileUrl, labelJenis } from "@/lib/ui";
import { requireStaff } from "@/lib/session";
import { hapusIzin } from "./actions";
import { ProsesIzin } from "./proses";

export const metadata: Metadata = { title: "Izin" };

const range = (a: string, b: string) => (b && b !== a ? `${formatTanggal(a)} – ${formatTanggal(b)}` : formatTanggal(a));

export default async function AdminIzin() {
  const me = await requireStaff();
  const bisaHapus = me.role === "yayasan";
  const all = await listIzin();
  const wait = all.filter((i) => i.status === "Menunggu");
  const done = all.filter((i) => i.status !== "Menunggu");

  return (
    <>
      <PageHead title="Izin Sakit & Izin Acara" desc="Guru menerima notifikasi (aplikasi + email jika ada) setelah pengajuan diproses." />

      <h2 className="mb-3 font-semibold">Menunggu persetujuan ({wait.length})</h2>
      {wait.length === 0 ? (
        <p className="card mb-8 p-6 text-sm text-muted">Tidak ada pengajuan yang menunggu.</p>
      ) : (
        <div className="mb-8 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {wait.map((i) => (
            <article key={i.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{i.nama}</p>
                  <p className="text-sm text-muted">
                    {range(i.tgl_mulai, i.tgl_selesai)} · {hariIzin(i)} hari
                  </p>
                </div>
                <Badge>{labelJenis(i.jenis)}</Badge>
              </div>
              <p className="mt-2 text-sm">{i.alasan}</p>
              {i.lampiran && (
                <a href={fileUrl(i.lampiran)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                  <Paperclip className="size-4" /> Lihat lampiran
                </a>
              )}
              <p className="mt-1 text-xs text-muted">Diajukan {i.diajukan}</p>
              <ProsesIzin id={i.id} />
            </article>
          ))}
        </div>
      )}

      <h2 className="mb-3 font-semibold">Riwayat</h2>
      <PilihProvider ids={bisaHapus ? done.map((i) => i.id) : []}>
      {bisaHapus && <BilahPilih aksi={hapusIzin} satuan="data izin" />}
      <Table empty={done.length === 0}>
        <thead>
          <tr>
            {bisaHapus && (
              <th className={`${th} w-12`}>
                <PilihSemua />
              </th>
            )}
            <th className={th}>Nama</th>
            <th className={th}>Jenis</th>
            <th className={th}>Tanggal</th>
            <th className={th}>Alasan</th>
            <th className={th}>Status</th>
            <th className={th}>Diproses</th>
          </tr>
        </thead>
        <tbody>
          {done.map((i) => (
            <tr key={i.id}>
              {bisaHapus && (
                <td className={`${td} w-12`}>
                  <PilihBaris id={i.id} label={`izin ${i.nama} ${i.tgl_mulai}`} />
                </td>
              )}
              <td className={`${td} font-medium`}>{i.nama}</td>
              <td className={td}>{labelJenis(i.jenis)}</td>
              <td className={`${td} whitespace-nowrap`}>{range(i.tgl_mulai, i.tgl_selesai)}</td>
              <td className={`${td} max-w-xs text-muted`}>
                {i.alasan}
                {i.lampiran && (
                  <a href={fileUrl(i.lampiran)} target="_blank" rel="noreferrer" className="ml-1 text-brand-700">
                    (lampiran)
                  </a>
                )}
              </td>
              <td className={td}>
                <Badge>{i.status}</Badge>
              </td>
              <td className={`${td} text-xs text-muted`}>
                {i.diproses_oleh}
                <br />
                {i.tgl_proses}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      </PilihProvider>
    </>
  );
}
