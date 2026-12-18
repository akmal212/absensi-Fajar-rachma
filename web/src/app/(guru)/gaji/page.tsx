import type { Metadata } from "next";
import Link from "next/link";
import { Download, Landmark, Lock } from "lucide-react";
import { BackHeader } from "@/components/guru/back-header";
import { Badge } from "@/components/ui/badge";
import { gajiTerkirim, listGaji, money } from "@/lib/repo/gaji";
import { maskRekening } from "@/lib/repo/pegawai";
import { requireUser } from "@/lib/session";
import { formatPeriode, formatTanggal, rupiah } from "@/lib/time";

export const metadata: Metadata = { title: "Gaji" };

export default async function GajiPage() {
  const me = await requireUser();
  const list = await listGaji({ pegawaiId: me.id });

  return (
    <main>
      <BackHeader title="Gaji" />
      <div className="space-y-4 px-4 pt-4">
        <Link href="/profil" prefetch={false} className="card flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-full bg-brand-50 text-brand-700">
            <Landmark className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">Rekening penerima</p>
            {me.no_rekening ? (
              <p className="truncate font-semibold">
                {me.bank} {maskRekening(me.no_rekening)}
              </p>
            ) : (
              <p className="font-semibold text-amber-700 dark:text-amber-300">Belum diisi, ketuk untuk mengisi</p>
            )}
          </div>
          <span className="text-muted">›</span>
        </Link>

        <ul className="space-y-2">
          {list.length === 0 && <li className="card p-6 text-center text-sm text-muted">Belum ada data gaji.</li>}
          {list.map((g) => !gajiTerkirim(g) ? (
            <li key={g.id} className="card flex items-center gap-3 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
                <Lock className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{formatPeriode(g.periode)}</p>
                <p className="text-xs text-muted">Gaji akan tampil setelah dikirim yayasan.</p>
              </div>
              <Badge>Belum dikirim</Badge>
            </li>
          ) : (
            <li key={g.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{formatPeriode(g.periode)}</p>
                <Badge>{g.status || "Belum Dibayar"}</Badge>
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums text-brand-700">{rupiah(money(g.total))}</p>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-muted">Pokok</dt>
                  <dd className="font-medium tabular-nums">{rupiah(money(g.gaji_pokok))}</dd>
                </div>
                <div>
                  <dt className="text-muted">Tunjangan</dt>
                  <dd className="font-medium tabular-nums">{rupiah(money(g.tunjangan))}</dd>
                </div>
                <div>
                  <dt className="text-muted">Potongan</dt>
                  <dd className="font-medium tabular-nums">{rupiah(money(g.potongan))}</dd>
                </div>
              </dl>
              {g.tgl_transfer && <p className="mt-2 text-xs text-muted">Ditransfer {formatTanggal(g.tgl_transfer.slice(0, 10))}</p>}
              <a href={`/api/gaji/${g.id}/slip`} target="_blank" rel="noreferrer" className="pressable mt-3 flex h-11 items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 text-sm font-semibold text-brand-700">
                <Download className="size-4" /> Slip gaji (PDF)
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
