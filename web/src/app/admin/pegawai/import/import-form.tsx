"use client";
import { useActionState, useRef, useState } from "react";
import { CheckCircle2, Download, FileUp } from "lucide-react";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { importPegawai } from "./actions";

const TONE = { baru: "Tepat", ubah: "Perlu Review", lewati: "Menunggu", error: "Ditolak" } as const;

export function ImportForm({ periode }: { periode: string }) {
  const [state, action, pending] = useActionState(importPegawai, null);
  const [confirm, setConfirm] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const rows = state?.rows ?? [];
  const n = { baru: rows.filter((r) => r.status === "baru").length, ubah: rows.filter((r) => r.status === "ubah").length, lewati: rows.filter((r) => r.status === "lewati").length, error: rows.filter((r) => r.status === "error").length };

  return (
    <div className="space-y-6">
      <form ref={form} action={action} className="card space-y-4 p-5">
        <input type="hidden" name="konfirmasi" value={confirm ? "1" : "0"} />
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            name="file"
            accept=".csv,.txt,text/csv"
            required
            onChange={() => setConfirm(false)}
            className="block text-sm file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:font-medium file:text-brand-700"
          />
          <label className="flex items-center gap-2 text-sm">
            Bulan gaji
            <input type="month" name="periode" defaultValue={periode} required className="h-10 rounded-lg border border-line bg-surface px-3 text-sm" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="perbarui" value="1" onChange={() => setConfirm(false)} className="size-4 accent-[var(--brand)]" />
            Perbarui pegawai yang ID-nya sudah ada
          </label>
          <button disabled={pending} onClick={() => setConfirm(false)} className={btnGhost}>
            <FileUp className="size-4" /> {pending && !confirm ? "Memeriksa…" : "Periksa file"}
          </button>
        </div>
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{state.error}</p>}

        {state?.done !== undefined && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="size-5" /> {state.done} pegawai ditambahkan{state.diubah ? `, ${state.diubah} diperbarui` : ""}{state.gaji ? `, ${state.gaji} baris gaji dibuat` : ""}. Password awal pegawai baru sama dengan ID.
          </p>
        )}

        {rows.length > 0 && state?.done === undefined && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 px-4 py-3">
            <p className="text-sm">
              <b>{n.baru}</b> akan ditambahkan · <b>{n.ubah}</b> diperbarui · <b>{n.lewati}</b> dilewati · <b className={n.error ? "text-red-600 dark:text-red-300" : ""}>{n.error}</b> bermasalah
            </p>
            <button
              disabled={pending || n.baru + n.ubah === 0}
              onClick={() => setConfirm(true)}
              className={btnPrimary}
              title={n.error ? "Baris bermasalah tidak ikut disimpan" : undefined}
            >
              {pending && confirm ? "Menyimpan…" : `Simpan ${n.baru + n.ubah} pegawai`}
            </button>
          </div>
        )}
      </form>

      {rows.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-3 py-2.5">Baris</th>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Nama</th>
                <th className="px-3 py-2.5">Jabatan</th>
                <th className="px-3 py-2.5">Role / unit</th>
                <th className="px-3 py-2.5">Gaji (pokok + tunjangan)</th>
                <th className="px-3 py-2.5">Rekening</th>
                <th className="px-3 py-2.5">Hasil</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.line} className={r.status === "error" ? "bg-red-50/60" : ""}>
                  <td className="px-3 py-2 tabular-nums text-muted">{r.line}</td>
                  <td className="px-3 py-2 tabular-nums">{r.data.id_login}</td>
                  <td className="px-3 py-2 font-medium">{r.data.nama}</td>
                  <td className="px-3 py-2 text-muted">{r.data.jabatan}</td>
                  <td className="px-3 py-2 text-xs">{r.data.role}{r.data.unit ? ` · ${r.data.unit}` : ""}</td>
                  <td className="px-3 py-2 text-xs tabular-nums">{r.data.gaji_pokok || r.data.tunjangan ? `${Number(r.data.gaji_pokok || 0).toLocaleString("id-ID")} + ${Number(r.data.tunjangan || 0).toLocaleString("id-ID")}` : "—"}</td>
                  <td className="px-3 py-2 text-xs">{r.data.no_rekening ? `${r.data.bank} ${r.data.no_rekening}` : "—"}</td>
                  <td className="px-3 py-2">
                    <Badge tone={TONE[r.status]}>{r.status === "baru" ? "Baru" : r.status === "ubah" ? "Perbarui" : r.status === "lewati" ? "Dilewati" : "Error"}</Badge>
                    {r.pesan && <span className="ml-2 text-xs text-muted">{r.pesan}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function TemplateLink() {
  return (
    <a href="/api/admin/pegawai/template" className={btnGhost}>
      <Download className="size-4" /> Unduh contoh CSV
    </a>
  );
}
