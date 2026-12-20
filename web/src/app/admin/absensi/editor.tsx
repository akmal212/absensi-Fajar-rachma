"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { hapusAbsensi, simpanAbsensi } from "./actions";

type Rec = { id: string; pegawai_id: string; nama: string; tanggal: string; jam_masuk: string; jam_pulang: string; status_masuk: string; status_pulang: string; keterangan: string };

export function AbsensiEditor({ rec, pegawai, date }: { rec?: Rec; pegawai: { id: string; nama: string }[]; date: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(simpanAbsensi, null);
  const [hapusPending, startHapus] = useTransition();
  const [galatHapus, setGalatHapus] = useState("");
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);

  return (
    <>
      {rec ? (
        <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg hover:bg-brand-50" aria-label={`Koreksi absensi ${rec.nama}`}>
          <Pencil className="size-4" />
        </button>
      ) : (
        <button onClick={() => setOpen(true)} className={btnPrimary}>
          <Plus className="size-4" /> Tambah manual
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={rec ? `Koreksi: ${rec.nama}` : "Tambah absensi manual"}>
        <form action={action} className="space-y-3">
          {rec && <input type="hidden" name="id" value={rec.id} />}
          {rec ? (
            <input type="hidden" name="pegawai_id" value={rec.pegawai_id} />
          ) : (
            <Field label="Pegawai">
              <select name="pegawai_id" required className={inputCls} defaultValue="">
                <option value="" disabled>
                  Pilih…
                </option>
                {pegawai.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Tanggal">
            <input type="date" name="tanggal" defaultValue={rec?.tanggal ?? date} readOnly={!!rec} required className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jam masuk">
              <input type="time" step={1} name="jam_masuk" defaultValue={rec?.jam_masuk} required className={inputCls} />
            </Field>
            <Field label="Jam pulang">
              <input type="time" step={1} name="jam_pulang" defaultValue={rec?.jam_pulang} className={inputCls} />
            </Field>
            <Field label="Status masuk" hint="Kosong = hitung otomatis">
              <select name="status_masuk" defaultValue={rec ? rec.status_masuk : ""} className={inputCls}>
                <option value="">Otomatis</option>
                <option>Tepat</option>
                <option>Telat</option>
                <option>Perlu Review</option>
              </select>
            </Field>
            <Field label="Status pulang">
              <select name="status_pulang" defaultValue={rec ? rec.status_pulang : ""} className={inputCls}>
                <option value="">Otomatis</option>
                <option>Normal</option>
                <option>Pulang Cepat</option>
                <option>Perlu Review</option>
              </select>
            </Field>
          </div>
          <Field label="Keterangan (alasan koreksi)">
            <input name="keterangan" defaultValue={rec?.keterangan} className={inputCls} />
          </Field>
          <FormMsg state={state} />
          {galatHapus && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
              {galatHapus}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            <SubmitBtn pending={pending} className="flex-1">
              Simpan
            </SubmitBtn>
            {rec && (
              <button
                type="button"
                disabled={hapusPending}
                onClick={() => {
                  if (!confirm(`Hapus permanen absensi ${rec.nama} tanggal ${rec.tanggal}?`)) return;
                  setGalatHapus("");
                  startHapus(async () => {
                    const r = await hapusAbsensi([rec.id]);
                    if (r.error) return setGalatHapus(r.error);
                    toast.success(r.ok ?? "Terhapus");
                    setOpen(false);
                  });
                }}
                className={`${btnGhost} h-12 text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/15`}
              >
                {hapusPending ? "Menghapus…" : "Hapus"}
              </button>
            )}
          </div>
        </form>
      </Modal>
    </>
  );
}
