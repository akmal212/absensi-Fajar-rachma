import type { Metadata } from "next";
import Link from "next/link";
import { Paperclip, Plus } from "lucide-react";
import { BackHeader } from "@/components/guru/back-header";
import { Badge } from "@/components/ui/badge";
import { hariIzin, listIzin } from "@/lib/repo/izin";
import { requireUser } from "@/lib/session";
import { formatTanggal } from "@/lib/time";
import { fileUrl, labelJenis } from "@/lib/ui";

export const metadata: Metadata = { title: "Izin" };

export default async function IzinPage({ searchParams }: { searchParams: Promise<{ terkirim?: string }> }) {
  const me = await requireUser();
  const [list, sp] = await Promise.all([listIzin({ pegawaiId: me.id }), searchParams]);

  return (
    <main>
      <BackHeader title="Izin" />
      <div className="space-y-4 px-4 pt-4">
        {sp.terkirim && <p className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">Pengajuan terkirim. Kamu akan mendapat notifikasi setelah diproses admin.</p>}
        <section className="card flex items-center gap-4 p-4">
          <div className="flex-1">
            <p className="text-sm text-muted">Pengajuan izin</p>
            <p className="text-base font-semibold text-brand-700">Izin sakit atau izin acara</p>
          </div>
          <Link href="/izin/ajukan" prefetch={false} className="pressable inline-flex h-12 items-center gap-1.5 rounded-xl bg-brand px-4 font-semibold text-white">
            <Plus className="size-5" /> Ajukan
          </Link>
        </section>

        <ul className="space-y-2">
          {list.length === 0 && <li className="card p-6 text-center text-sm text-muted">Belum pernah mengajukan izin.</li>}
          {list.map((i) => (
            <li key={i.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">
                  {labelJenis(i.jenis)} · {hariIzin(i)} hari
                </p>
                <Badge>{i.status}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-muted">
                {formatTanggal(i.tgl_mulai)}
                {i.tgl_selesai && i.tgl_selesai !== i.tgl_mulai && ` – ${formatTanggal(i.tgl_selesai)}`}
              </p>
              <p className="mt-2 text-sm">{i.alasan}</p>
              {i.catatan_admin && <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink/80">Catatan admin: {i.catatan_admin}</p>}
              {i.lampiran && (
                <a href={fileUrl(i.lampiran)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700">
                  <Paperclip className="size-4" /> Lampiran
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
