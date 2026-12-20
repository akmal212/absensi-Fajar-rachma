"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { btnGhost } from "@/components/admin/ui";
import { FormMsg, inputCls, SubmitBtn, type FormState } from "@/components/ui/form";
import { formatTanggal } from "@/lib/time";
import { hapusLibur, sinkronLiburAction, tambahLibur } from "./actions";

type L = { tanggal: string; keterangan: string; otomatis: boolean };

export function LiburPanel({ libur, today }: { libur: L[]; today: string }) {
  const [state, action, pending] = useActionState(tambahLibur, null);
  const [del, start] = useTransition();
  const [sync, mulaiSync] = useTransition();
  const [syncMsg, setSyncMsg] = useState<FormState>(null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  const depan = libur.filter((l) => l.tanggal >= today);
  const lewat = libur.filter((l) => l.tanggal < today).reverse();

  const Item = ({ l, redup }: { l: L; redup?: boolean }) => (
    <li className={`flex items-center justify-between gap-3 py-2 text-sm ${redup ? "opacity-50" : ""}`}>
      <span>
        <span className="font-medium tabular-nums">{formatTanggal(l.tanggal, true)}</span>
        <span className="text-muted"> · {l.keterangan}</span>
        {l.otomatis && <span className="ml-2 rounded-full bg-slate-100 dark:bg-slate-500/20 px-2 py-0.5 text-[11px] text-muted">otomatis</span>}
      </span>
      <button
        disabled={del}
        onClick={() => confirm(`Hapus libur ${l.keterangan} (${l.tanggal})?`) && start(async () => void (await hapusLibur(l.tanggal)))}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15 disabled:opacity-50"
        aria-label={`Hapus libur ${l.keterangan}`}
      >
        <Trash2 className="size-4" />
      </button>
    </li>
  );

  return (
    <section className="card mt-4 p-5">
      <h2 className="font-semibold">Libur nasional</h2>
      <p className="mt-0.5 text-sm text-muted">Tanggal merah dihitung libur (bukan alpa) di rekap dan dashboard. Sumber otomatis tidak resmi, cek tanggal hari raya dengan SKB resmi.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={sync}
          onClick={() => mulaiSync(async () => setSyncMsg(await sinkronLiburAction()))}
          className={btnGhost}
        >
          <RefreshCw className={`size-4 ${sync ? "animate-spin" : ""}`} /> {sync ? "Mengambil…" : "Sinkronkan dari internet"}
        </button>
        <span className="text-xs text-muted">Otomatis juga tiap tanggal 1. Hanya menambah tanggal baru, tidak mengubah yang sudah ada.</span>
      </div>
      <div className="mt-2">
        <FormMsg state={syncMsg} />
      </div>
      <form ref={ref} action={action} className="mt-4 grid gap-3 sm:grid-cols-[11rem_1fr_auto] sm:items-end">
        <label className="block text-sm font-medium">
          Tanggal
          <input type="date" name="tanggal" required className={`${inputCls} mt-1.5`} />
        </label>
        <label className="block text-sm font-medium">
          Keterangan
          <input name="keterangan" required maxLength={80} placeholder="Hari Raya Idulfitri" className={`${inputCls} mt-1.5`} />
        </label>
        <SubmitBtn pending={pending} className="sm:w-28">Tambah</SubmitBtn>
      </form>
      <div className="mt-2">
        <FormMsg state={state} />
      </div>
      <ul className="mt-3 divide-y divide-line">
        {depan.length === 0 && <li className="py-2 text-sm text-muted">Belum ada libur mendatang. Tambahkan di atas.</li>}
        {depan.map((l) => (
          <Item key={l.tanggal} l={l} />
        ))}
      </ul>
      {lewat.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-muted">Libur yang sudah lewat ({lewat.length})</summary>
          <ul className="mt-1 divide-y divide-line">
            {lewat.map((l) => (
              <Item key={l.tanggal} l={l} redup />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
