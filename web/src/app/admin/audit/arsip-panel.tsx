"use client";
import { useState, useTransition } from "react";
import { Archive, Loader2 } from "lucide-react";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { jalankanArsip, previewArsip } from "./actions";

export function ArsipPanel({ today, monthStart }: { today: string; monthStart: string }) {
  const [dari, setDari] = useState(monthStart);
  const [sampai, setSampai] = useState(today);
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  const reset = () => {
    setCounts(null);
    setMsg(null);
  };

  const cek = () =>
    start(async () => {
      setMsg(null);
      const r = await previewArsip(dari, sampai);
      if ("error" in r) setMsg({ error: r.error });
      else setCounts(r.counts);
    });

  const kirim = () =>
    start(async () => {
      const r = await jalankanArsip(dari, sampai);
      setCounts(null);
      setMsg("error" in r ? { error: r.error } : { ok: r.ok });
    });

  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <div className="card rise mb-4 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="block text-xs font-medium text-muted">Dari</span>
          <input type="date" value={dari} max={sampai} onChange={(e) => { setDari(e.target.value); reset(); }} className={`${inputSm} mt-1`} />
        </label>
        <label className="text-sm">
          <span className="block text-xs font-medium text-muted">Sampai</span>
          <input type="date" value={sampai} min={dari} max={today} onChange={(e) => { setSampai(e.target.value); reset(); }} className={`${inputSm} mt-1`} />
        </label>
        <button type="button" onClick={cek} disabled={pending || !dari || !sampai} className={btnPrimary}>
          {pending && !counts ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Archive className="size-4" aria-hidden />}
          Arsipkan bulan ini
        </button>
      </div>

      {counts && (
        <div role="alertdialog" aria-label="Konfirmasi arsip" className="pop-in mt-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-500/15 p-3 text-sm">
          <p className="font-medium text-amber-900">
            Kirim semua tab sebagai satu file Excel ke email admin, lalu kosongkan log periode {dari} s/d {sampai}?
          </p>
          <ul className="mt-1.5 text-amber-900/90">
            {Object.entries(counts).map(([t, n]) => (
              <li key={t}>{t}: <b>{n}</b> baris akan dihapus</li>
            ))}
          </ul>
          <p className="mt-1.5 text-xs text-amber-900/80">Data hanya dihapus setelah email berhasil terkirim. Pengaturan, Pegawai, Perangkat, Absensi, Izin, dan Gaji tidak dihapus.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={kirim} disabled={pending || total === 0} className={btnPrimary}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {total === 0 ? "Tidak ada yang dihapus" : "Ya, kirim & kosongkan"}
            </button>
            <button type="button" onClick={reset} disabled={pending} className={btnGhost}>Batal</button>
          </div>
        </div>
      )}

      {msg?.error && <p role="alert" className="pop-in mt-3 rounded-xl border border-red-100 bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{msg.error}</p>}
      {msg?.ok && <p role="status" className="pop-in mt-3 rounded-xl border border-emerald-100 bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">{msg.ok}</p>}
    </div>
  );
}
