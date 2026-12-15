"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Cpu, Fingerprint, Link2, Power, ShieldOff, X } from "lucide-react";
import { btn, btnGhost, btnPrimary } from "@/components/admin/ui";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { antreEnroll, batalkanPerintah, cabutPerangkat, klaimPerangkat, ubahStatusPerangkat } from "./actions";

export type DeviceView = {
  device_id: string;
  nama: string;
  lokasi: string;
  serial: string;
  status: string;
  online: boolean;
  terakhir: string;
  firmware: string;
  perintah: { id: string; cmd: string; nama?: string; finger_id?: number }[];
};

export function KlaimForm() {
  const [state, action, pending] = useActionState(klaimPerangkat, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="card space-y-3 p-5">
      <div className="flex items-center gap-2">
        <span className="grid size-10 place-items-center rounded-full bg-brand-50 text-brand-700">
          <Link2 className="size-5" />
        </span>
        <div>
          <h2 className="font-semibold">Hubungkan perangkat baru</h2>
          <p className="text-xs text-muted">Tekan tombol pairing di ESP32 → kode 6 angka muncul di LCD → masukkan di sini.</p>
        </div>
      </div>
      <Field label="Kode dari perangkat">
        <input name="kode" inputMode="numeric" maxLength={6} pattern="\d{6}" placeholder="123456" required autoComplete="off" className={`${inputCls} font-mono text-xl tracking-[0.4em]`} />
      </Field>
      <Field label="Nama perangkat">
        <input name="nama" placeholder="Mesin Gerbang Depan" required className={inputCls} />
      </Field>
      <Field label="Lokasi (opsional)">
        <input name="lokasi" placeholder="Pos satpam" className={inputCls} />
      </Field>
      <FormMsg state={state} />
      <SubmitBtn pending={pending}>Hubungkan</SubmitBtn>
    </form>
  );
}

export function DeviceCard({ d, pegawai }: { d: DeviceView; pegawai: { id: string; nama: string; finger_id: string }[] }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pid, setPid] = useState("");
  const run = (f: () => Promise<{ ok?: string; error?: string }>) => start(async () => setMsg(await f()));
  const aktif = d.status === "Aktif";

  return (
    <article className="card p-5">
      <div className="flex items-start gap-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${aktif && d.online ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-slate-100 dark:bg-slate-500/20 text-slate-500"}`}>
          <Cpu className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{d.nama}</h3>
          <p className="text-xs text-muted">
            {d.lokasi || "—"} · ID {d.device_id}
          </p>
        </div>
        {!aktif ? <Badge tone="Ditolak">Nonaktif</Badge> : d.online ? <Badge tone="Tepat">Online</Badge> : <Badge tone="Belum Dibayar">Offline</Badge>}
      </div>
      <p className="mt-2 text-xs text-muted">
        Terakhir terlihat: {d.terakhir || "belum pernah"}
        {d.firmware && ` · firmware ${d.firmware}`}
      </p>

      {aktif && (
        <div className="mt-4 rounded-xl bg-brand-50 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-medium">
            <Fingerprint className="size-4" /> Daftarkan sidik jari
          </p>
          <div className="flex gap-2">
            <select value={pid} onChange={(e) => setPid(e.target.value)} className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm">
              <option value="">Pilih pegawai…</option>
              {pegawai.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                  {p.finger_id ? ` (slot ${p.finger_id})` : ""}
                </option>
              ))}
            </select>
            <button disabled={!pid || pending} onClick={() => run(() => antreEnroll(d.device_id, pid))} className={btnPrimary}>
              Kirim
            </button>
          </div>
          {d.perintah.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs">
              {d.perintah.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded-lg bg-surface px-2 py-1.5">
                  <span>
                    Menunggu: {c.cmd} {c.nama} (slot {c.finger_id})
                  </span>
                  <button aria-label="Batalkan perintah" onClick={() => run(() => batalkanPerintah(d.device_id, c.id))}>
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button disabled={pending} onClick={() => run(() => ubahStatusPerangkat(d.device_id, aktif ? "Nonaktif" : "Aktif"))} className={btnGhost}>
          <Power className="size-4" /> {aktif ? "Nonaktifkan" : "Aktifkan"}
        </button>
        <button
          disabled={pending}
          onClick={() => confirm(`Cabut akses "${d.nama}"? Perangkat harus pairing ulang.`) && run(() => cabutPerangkat(d.device_id))}
          className={`${btn} border border-red-200 bg-surface text-red-600 dark:text-red-300`}
        >
          <ShieldOff className="size-4" /> Cabut akses
        </button>
      </div>
      {msg && <p className={`mt-3 rounded-xl px-3 py-2 text-sm ${msg.error ? "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300" : "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"}`}>{msg.error ?? msg.ok}</p>}
    </article>
  );
}
