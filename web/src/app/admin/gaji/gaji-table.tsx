"use client";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { Check, Copy, FileDown, Pencil, Undo2 } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary, td, th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { compressImage } from "@/lib/image";
import { batalTransfer, simpanGaji, tandaiTransfer } from "./actions";

export type GajiRow = {
  id: string;
  nama: string;
  gaji_pokok: number;
  tunjangan: number;
  potongan: number;
  keterangan_potongan: string;
  total: number;
  bank: string;
  no_rekening: string;
  nama_pemilik_rekening: string;
  status: string;
  tgl_transfer: string;
  bukti: string;
  info: string;
};

const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export function GajiTable({ rows }: { rows: GajiRow[] }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<GajiRow | null>(null);
  const [pay, setPay] = useState<string[] | null>(null);
  const belum = rows.filter((r) => r.status !== "Sudah Ditransfer");
  const allSel = belum.length > 0 && belum.every((r) => sel.has(r.id));
  const selRows = useMemo(() => rows.filter((r) => sel.has(r.id)), [rows, sel]);

  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button disabled={!sel.size} onClick={() => setPay([...sel])} className={btnPrimary}>
          <Check className="size-4" /> Tandai sudah ditransfer ({sel.size})
        </button>
        {sel.size > 0 && <span className="text-sm text-muted">Total dipilih: {rp(selRows.reduce((a, r) => a + r.total, 0))}</span>}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
          <thead>
            <tr>
              <th className={`${th} w-10`}>
                <input
                  type="checkbox"
                  aria-label="Pilih semua yang belum dibayar"
                  checked={allSel}
                  onChange={() => setSel(allSel ? new Set() : new Set(belum.map((r) => r.id)))}
                  className="size-4 accent-[var(--brand)]"
                />
              </th>
              <th className={th}>Nama</th>
              <th className={th}>Rekening</th>
              <th className={`${th} text-right`}>Pokok</th>
              <th className={`${th} text-right`}>Tunjangan</th>
              <th className={`${th} text-right`}>Potongan</th>
              <th className={`${th} text-right`}>Total</th>
              <th className={th}>Status</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const done = r.status === "Sudah Ditransfer";
              return (
                <tr key={r.id} className={sel.has(r.id) ? "bg-brand-50" : ""}>
                  <td className={td}>
                    {!done && <input type="checkbox" aria-label={`Pilih ${r.nama}`} checked={sel.has(r.id)} onChange={() => toggle(r.id)} className="size-4 accent-[var(--brand)]" />}
                  </td>
                  <td className={td}>
                    <p className="font-medium">{r.nama}</p>
                    <p className="text-xs text-muted">{r.info}</p>
                  </td>
                  <td className={td}>
                    {r.no_rekening ? (
                      <div className="flex items-center gap-1.5">
                        <div>
                          <p className="text-xs text-muted">{r.bank}</p>
                          <p className="font-mono tabular-nums">{r.no_rekening}</p>
                          <p className="text-xs text-muted">a.n. {r.nama_pemilik_rekening}</p>
                        </div>
                        <button onClick={() => navigator.clipboard?.writeText(r.no_rekening)} className="grid size-8 place-items-center rounded-lg hover:bg-brand-50" title="Salin no. rekening" aria-label="Salin nomor rekening">
                          <Copy className="size-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-amber-700 dark:text-amber-300">Belum isi rekening</span>
                    )}
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{rp(r.gaji_pokok)}</td>
                  <td className={`${td} text-right tabular-nums`}>{rp(r.tunjangan)}</td>
                  <td className={`${td} text-right tabular-nums`} title={r.keterangan_potongan}>
                    {r.potongan ? `-${rp(r.potongan)}` : "—"}
                  </td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{rp(r.total)}</td>
                  <td className={td}>
                    <Badge>{r.status || "Belum Dibayar"}</Badge>
                    {r.tgl_transfer && <p className="mt-0.5 text-[11px] text-muted">{r.tgl_transfer.slice(0, 16)}</p>}
                    {r.bukti && (
                      <a href={r.bukti} target="_blank" rel="noreferrer" className="text-[11px] text-brand-700">
                        bukti
                      </a>
                    )}
                  </td>
                  <td className={td}>
                    <div className="flex">
                      {!done && (
                        <button onClick={() => setEdit(r)} className="grid size-9 place-items-center rounded-lg hover:bg-brand-50" aria-label={`Edit gaji ${r.nama}`}>
                          <Pencil className="size-4" />
                        </button>
                      )}
                      {!done && (
                        <button onClick={() => setPay([r.id])} className="grid size-9 place-items-center rounded-lg text-brand-700 hover:bg-brand-50" title="Tandai sudah ditransfer" aria-label={`Tandai ${r.nama} sudah ditransfer`}>
                          <Check className="size-4" />
                        </button>
                      )}
                      {done && <UndoBtn id={r.id} nama={r.nama} />}
                      <a href={`/api/gaji/${r.id}/slip`} target="_blank" rel="noreferrer" className="grid size-9 place-items-center rounded-lg hover:bg-brand-50" title="Slip PDF" aria-label={`Slip gaji ${r.nama}`}>
                        <FileDown className="size-4" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <EditModal row={edit} onClose={() => setEdit(null)} />
      <PayModal ids={pay} rows={rows} onClose={(done) => {
        setPay(null);
        if (done) setSel(new Set());
      }} />
    </>
  );
}

function EditModal({ row, onClose }: { row: GajiRow | null; onClose: () => void }) {
  const [state, action, pending] = useActionState(simpanGaji, null);
  const [v, setV] = useState({ p: 0, t: 0, k: 0 });
  useEffect(() => {
    if (row) setV({ p: row.gaji_pokok, t: row.tunjangan, k: row.potongan });
  }, [row]);
  useEffect(() => {
    if (state?.ok) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const num = (s: string) => Number(s.replace(/\D/g, "")) || 0;
  return (
    <Modal open={!!row} onClose={onClose} title={`Gaji ${row?.nama ?? ""}`}>
      {row && (
        <form action={action} className="space-y-3">
          <input type="hidden" name="id" value={row.id} />
          <Field label="Gaji pokok (Rp)">
            <input name="gaji_pokok" inputMode="numeric" value={v.p.toLocaleString("id-ID")} onChange={(e) => setV({ ...v, p: num(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Tunjangan (Rp)">
            <input name="tunjangan" inputMode="numeric" value={v.t.toLocaleString("id-ID")} onChange={(e) => setV({ ...v, t: num(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Potongan (Rp)">
            <input name="potongan" inputMode="numeric" value={v.k.toLocaleString("id-ID")} onChange={(e) => setV({ ...v, k: num(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Keterangan potongan">
            <input name="keterangan_potongan" defaultValue={row.keterangan_potongan} placeholder="Contoh: kasbon, BPJS" className={inputCls} />
          </Field>
          <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm">
            Total: <b>{rp(v.p + v.t - v.k)}</b>
          </p>
          <FormMsg state={state} />
          <SubmitBtn pending={pending}>Simpan</SubmitBtn>
        </form>
      )}
    </Modal>
  );
}

function PayModal({ ids, rows, onClose }: { ids: string[] | null; rows: GajiRow[]; onClose: (done: boolean) => void }) {
  const [state, action, pending] = useActionState(tandaiTransfer, null);
  const [bukti, setBukti] = useState<Blob | null>(null);
  useEffect(() => {
    if (state?.ok) {
      setBukti(null);
      onClose(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const list = rows.filter((r) => ids?.includes(r.id));
  const noRek = list.filter((r) => !r.no_rekening);
  return (
    <Modal open={!!ids} onClose={() => onClose(false)} title="Tandai sudah ditransfer">
      <form
        action={(fd) => {
          if (bukti) fd.set("bukti", bukti, "bukti.jpg");
          return action(fd);
        }}
        className="space-y-3"
      >
        <input type="hidden" name="ids" value={ids?.join(",") ?? ""} />
        <ul className="max-h-56 divide-y divide-line overflow-y-auto rounded-xl border border-line text-sm">
          {list.map((r) => (
            <li key={r.id} className="flex justify-between gap-2 px-3 py-2">
              <span>{r.nama}</span>
              <span className="font-semibold tabular-nums">{rp(r.total)}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          Total: <b>{rp(list.reduce((a, r) => a + r.total, 0))}</b>
        </p>
        {noRek.length > 0 && <p className="rounded-xl bg-amber-50 dark:bg-amber-500/15 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">{noRek.length} pegawai belum mengisi rekening.</p>}
        <Field label="Bukti transfer (opsional)" hint="Foto akan dikompres otomatis.">
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              setBukti(f ? (f.type.startsWith("image/") ? await compressImage(f, 1280, 0.65) : f) : null);
            }}
            className="block w-full text-sm file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:font-medium file:text-brand-700"
          />
        </Field>
        <p className="text-xs text-muted">Setelah disimpan, setiap pegawai menerima notifikasi di aplikasi, dan email jika punya email terdaftar.</p>
        <FormMsg state={state} />
        <div className="flex gap-2">
          <button type="button" onClick={() => onClose(false)} className={`${btnGhost} h-12 flex-1`}>
            Batal
          </button>
          <SubmitBtn pending={pending} className="flex-[2]">
            Ya, sudah ditransfer
          </SubmitBtn>
        </div>
      </form>
    </Modal>
  );
}

function UndoBtn({ id, nama }: { id: string; nama: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm(`Batalkan tanda transfer untuk ${nama}?`) && start(async () => void (await batalTransfer(id)))}
      className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2"
      title="Batalkan tanda transfer"
      aria-label={`Batalkan tanda transfer ${nama}`}
    >
      <Undo2 className="size-4" />
    </button>
  );
}
