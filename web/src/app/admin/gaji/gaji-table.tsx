"use client";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { Check, Copy, FileDown, Pencil, Search, Undo2, X } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary, td, th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { UnitBadge } from "@/components/ui/unit-badge";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { compressImage } from "@/lib/image";
import { batalTransfer, simpanGaji, tandaiTransfer } from "./actions";

export type GajiRow = {
  id: string;
  nama: string;
  unit: string;
  jabatan: string;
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
  const [q, setQ] = useState("");
  const kunci = q.trim().toLowerCase().replace(/\s+/g, " ");
  const tampil = useMemo(
    () => (kunci ? rows.filter((r) => `${r.nama} ${r.jabatan} ${r.unit} ${r.bank} ${r.no_rekening}`.toLowerCase().includes(kunci)) : rows),
    [rows, kunci],
  );
  const belum = tampil.filter((r) => r.status !== "Sudah Ditransfer");
  const allSel = belum.length > 0 && belum.every((r) => sel.has(r.id));
  const selRows = useMemo(() => rows.filter((r) => sel.has(r.id)), [rows, sel]);
  const totalSel = selRows.reduce((a, r) => a + r.total, 0);
  const tampilIds = new Set(tampil.map((r) => r.id));
  const tersembunyi = selRows.filter((r) => !tampilIds.has(r.id)).length;
  const subtotal = useMemo(() => {
    const m = new Map<string, { n: number; total: number }>();
    for (const r of rows) {
      const k = r.unit || "—";
      const v = m.get(k) ?? { n: 0, total: 0 };
      m.set(k, { n: v.n + 1, total: v.total + r.total });
    }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [rows]);

  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  // Hanya menyentuh baris yang sedang tampil; pilihan lain (tersembunyi oleh pencarian) tidak berubah.
  const toggleAll = () =>
    setSel((s) => {
      const n = new Set(s);
      for (const r of belum) {
        if (allSel) n.delete(r.id);
        else n.add(r.id);
      }
      return n;
    });

  return (
    <>
      {subtotal.length > 1 && (
        <ul className="mb-3 flex gap-2 overflow-x-auto pb-1" aria-label="Total per unit">
          {subtotal.map(([u, v]) => (
            <li key={u} className="card shrink-0 px-4 py-2.5 text-sm">
              <span className="mr-2">{u === "—" ? <span className="text-muted">Tanpa unit</span> : <UnitBadge kode={u} />}</span>
              <b className="tabular-nums">{rp(v.total)}</b> <span className="text-xs text-muted">· {v.n} orang</span>
            </li>
          ))}
        </ul>
      )}

      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama, jabatan, atau unit"
          aria-label="Cari pegawai"
          enterKeyHint="search"
          autoComplete="off"
          className={`${inputCls} h-12 pl-10 pr-11 md:h-10 [&::-webkit-search-cancel-button]:hidden`}
        />
        {q && (
          <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-brand-50 md:size-8">
            <X className="size-4" />
          </button>
        )}
      </div>
      {kunci && (
        <p className="mb-2 text-xs text-muted" role="status">
          Menampilkan {tampil.length} dari {rows.length}
        </p>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button onClick={toggleAll} disabled={!belum.length} className={`${btnGhost} h-12 md:h-10`}>
          {allSel ? "Batal pilih semua" : `Pilih semua belum dibayar (${belum.length})`}
        </button>
        <button disabled={!sel.size} onClick={() => setPay([...sel])} className={`${btnPrimary} hidden md:inline-flex`}>
          <Check className="size-4" /> Tandai sudah dibayar ({sel.size})
        </button>
        {sel.size > 0 && (
          <span className="hidden text-sm text-muted md:inline">
            Total dipilih: {rp(totalSel)}
            {tersembunyi > 0 && ` (${tersembunyi} tersembunyi oleh pencarian)`}
          </span>
        )}
      </div>

      {kunci && tampil.length === 0 && (
        <div className="card p-6 text-center text-sm text-muted">
          Tidak ada hasil untuk “{q.trim()}”.{" "}
          <button type="button" onClick={() => setQ("")} className="font-semibold text-brand-700 underline">
            Hapus pencarian
          </button>
        </div>
      )}

      {/* HP: kartu besar, mudah disentuh */}
      <ul className={`space-y-3 md:hidden ${sel.size ? "pb-32" : ""}`}>
        {tampil.map((r) => {
          const done = r.status === "Sudah Ditransfer";
          const dipilih = sel.has(r.id);
          return (
            <li key={r.id} className={`card overflow-hidden ${dipilih ? "ring-2 ring-brand" : ""}`}>
              <div className="flex items-stretch">
                {done ? (
                  <div className="grid w-14 shrink-0 place-items-center bg-brand-50 text-brand-700" aria-hidden>
                    <Check className="size-6" />
                  </div>
                ) : (
                  <label className="grid w-14 shrink-0 cursor-pointer place-items-center bg-surface-2" aria-label={`Pilih ${r.nama}`}>
                    <input type="checkbox" checked={dipilih} onChange={() => toggle(r.id)} className="size-8 accent-[var(--brand)]" />
                  </label>
                )}
                <div className="min-w-0 flex-1 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-base font-semibold leading-snug">{r.nama}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        {r.unit && <UnitBadge kode={r.unit} />} {r.jabatan}
                      </p>
                    </div>
                    <p className="shrink-0 text-lg font-bold tabular-nums">{rp(r.total)}</p>
                  </div>
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    Pokok {rp(r.gaji_pokok)} + Tunjangan {rp(r.tunjangan)}
                    {r.potongan ? ` − Potongan ${rp(r.potongan)}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge>{r.status || "Belum Dibayar"}</Badge>
                    {r.tgl_transfer && <span className="text-[11px] text-muted">{r.tgl_transfer.slice(0, 16)}</span>}
                  </div>
                </div>
              </div>
              <div className="flex divide-x divide-line border-t border-line text-sm font-semibold">
                {!done && (
                  <button onClick={() => setEdit(r)} className="flex h-12 flex-1 items-center justify-center gap-1.5 hover:bg-brand-50">
                    <Pencil className="size-4" /> Ubah
                  </button>
                )}
                <a href={`/api/gaji/${r.id}/slip`} target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center gap-1.5 hover:bg-brand-50">
                  <FileDown className="size-4" /> Slip
                </a>
                {done && <UndoBtn id={r.id} nama={r.nama} wide />}
              </div>
            </li>
          );
        })}
      </ul>

      {/* HP: bilah aksi tetap di bawah layar */}
      {sel.size > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:hidden">
          <p className="mb-2 text-center text-sm">
            <b>{sel.size}</b> dipilih · Total <b className="tabular-nums">{rp(totalSel)}</b>
            {tersembunyi > 0 && <span className="block text-xs text-muted">{tersembunyi} tersembunyi oleh pencarian</span>}
          </p>
          <button onClick={() => setPay([...sel])} className={`${btnPrimary} h-14 w-full text-base`}>
            <Check className="size-5" /> Tandai sudah dibayar
          </button>
        </div>
      )}

      {/* PC: tabel */}
      <div className={`card hidden overflow-x-auto ${tampil.length ? "md:block" : ""}`}>
        <table className="w-full min-w-[900px] text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
          <thead>
            <tr>
              <th className={`${th} w-12`}>
                <input type="checkbox" aria-label="Pilih semua yang belum dibayar" checked={allSel} onChange={toggleAll} className="size-5 accent-[var(--brand)]" />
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
            {tampil.map((r) => {
              const done = r.status === "Sudah Ditransfer";
              return (
                <tr key={r.id} className={sel.has(r.id) ? "bg-brand-50" : ""}>
                  <td className={`${td} py-3`}>
                    {!done && <input type="checkbox" aria-label={`Pilih ${r.nama}`} checked={sel.has(r.id)} onChange={() => toggle(r.id)} className="size-5 accent-[var(--brand)]" />}
                  </td>
                  <td className={`${td} py-3`}>
                    <p className="font-medium">{r.nama}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      {r.unit && <UnitBadge kode={r.unit} />} {r.info}
                    </p>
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
                      <span className="text-xs text-muted">Tunai (amplop)</span>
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
  return (
    <Modal open={!!ids} onClose={() => onClose(false)} title="Tandai sudah dibayar">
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
          <button type="button" onClick={() => onClose(false)} className={`${btnGhost} h-14 flex-1 text-base md:h-12`}>
            Batal
          </button>
          <SubmitBtn pending={pending} className="h-14 flex-[2] text-base md:h-12">
            Ya, sudah dibayar
          </SubmitBtn>
        </div>
      </form>
    </Modal>
  );
}

function UndoBtn({ id, nama, wide = false }: { id: string; nama: string; wide?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm(`Batalkan tanda transfer untuk ${nama}?`) && start(async () => void (await batalTransfer(id)))}
      className={wide ? "flex h-12 flex-1 items-center justify-center gap-1.5 text-muted hover:bg-surface-2" : "grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2"}
      title="Batalkan tanda transfer"
      aria-label={`Batalkan tanda transfer ${nama}`}
    >
      <Undo2 className="size-4" /> {wide && "Batalkan"}
    </button>
  );
}
