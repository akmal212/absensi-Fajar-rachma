"use client";
import { useState } from "react";
import Link from "next/link";
import { Paperclip, Plus, Search } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { Field, inputCls } from "@/components/ui/form";
import { labelTahun } from "@/lib/pmb/aturan";
import { formatTanggal } from "@/lib/time";
import { hapusNotulen, simpanNotulen } from "../actions";
import { Galat, useAksi } from "../bantu";

type N = { id: string; tanggal: string; judul: string; tempat: string; peserta: string; isi: string; keputusan: string; lampiran: string; oleh: string };
const area = `${inputCls} h-auto py-3 leading-relaxed`;

export function DaftarNotulen({ tahun, hariIni, rows }: { tahun: string; hariIni: string; rows: N[] }) {
  const [cari, setCari] = useState("");
  const [edit, setEdit] = useState<N | "baru" | null>(null);
  const [yakin, setYakin] = useState("");
  const { pending, error, jalan } = useAksi();
  const q = cari.toLowerCase().trim();
  const tampil = rows.filter((r) => !q || [r.judul, r.isi, r.keputusan, r.peserta, r.tempat].some((x) => x.toLowerCase().includes(q)));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="relative flex-1 sm:max-w-sm">
          <Search className="absolute top-3 left-3 size-4 text-muted" />
          <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari isi notulen" aria-label="Cari isi notulen" className={`${inputSm} w-full pl-9`} />
        </label>
        <button type="button" onClick={() => setEdit("baru")} className={btnPrimary}>
          <Plus className="size-4" /> Tambah notulen
        </button>
      </div>
      <Galat>{error}</Galat>
      {!tampil.length && <p className="card p-8 text-center text-sm text-muted">{rows.length ? "Tidak ada notulen yang cocok." : "Belum ada notulen di tahun ini."}</p>}
      <div className="space-y-3">
        {tampil.map((r) => (
          <details key={r.id} className="card group p-4">
            <summary className="cursor-pointer">
              <span className="font-semibold">{r.judul}</span>
              <span className="block text-sm text-muted">{[formatTanggal(r.tanggal, true), r.tempat].filter(Boolean).join(" · ")}</span>
            </summary>
            <div className="mt-3 max-w-prose space-y-3 text-sm">
              {r.peserta && (
                <p>
                  <b>Dihadiri:</b> {r.peserta}
                </p>
              )}
              {r.keputusan && (
                <div className="rounded-xl bg-brand-50 p-3">
                  <b>Keputusan</b>
                  <p className="mt-1 whitespace-pre-wrap">{r.keputusan}</p>
                  <Link href={`/admin/keuangan/pmb?t=${tahun}`} className="mt-2 inline-block font-semibold text-brand-700">
                    Terapkan di Aturan PMB
                  </Link>
                </div>
              )}
              {r.isi && <p className="leading-relaxed whitespace-pre-wrap">{r.isi}</p>}
              {r.lampiran && (
                <a href={r.lampiran} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700">
                  <Paperclip className="size-4" /> Buka lampiran
                </a>
              )}
              <div className="flex gap-2">
                <button type="button" onClick={() => setEdit(r)} className={btnGhost}>
                  Ubah
                </button>
                <button type="button" disabled={pending} onClick={() => (yakin === r.id ? jalan(() => hapusNotulen(r.id)) : setYakin(r.id))} className={`${btnGhost} text-red-600 dark:text-red-300`}>
                  {yakin === r.id ? "Yakin hapus?" : "Hapus"}
                </button>
              </div>
            </div>
          </details>
        ))}
      </div>
      {edit && <FormNotulen tahun={tahun} hariIni={hariIni} lama={edit === "baru" ? null : edit} onTutup={() => setEdit(null)} />}
    </>
  );
}

function FormNotulen({ tahun, hariIni, lama, onTutup }: { tahun: string; hariIni: string; lama: N | null; onTutup: () => void }) {
  const { pending, error, jalan } = useAksi();
  return (
    <Modal open onClose={onTutup} title={lama ? "Ubah notulen" : `Notulen baru ${labelTahun(tahun)}`} wide>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          jalan(() => simpanNotulen(fd), onTutup);
        }}
      >
        <input type="hidden" name="id" value={lama?.id ?? ""} />
        <input type="hidden" name="tahun" value={tahun} />
        <Field label="Judul rapat">
          <input name="judul" required minLength={3} maxLength={150} defaultValue={lama?.judul} placeholder="Contoh: Pembahasan PMB 2027/2028" className={inputCls} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tanggal">
            <input type="date" name="tanggal" required defaultValue={lama?.tanggal ?? hariIni} className={inputCls} />
          </Field>
          <Field label="Tempat">
            <input name="tempat" maxLength={150} defaultValue={lama?.tempat} className={inputCls} />
          </Field>
        </div>
        <Field label="Dihadiri">
          <input name="peserta" maxLength={1000} defaultValue={lama?.peserta} className={inputCls} />
        </Field>
        <Field label="Keputusan" hint="Ringkas saja, misalnya: SPP naik Rp10.000 menjadi Rp385.000.">
          <textarea name="keputusan" rows={3} maxLength={8000} defaultValue={lama?.keputusan} className={area} />
        </Field>
        <Field label="Isi rapat">
          <textarea name="isi" rows={10} maxLength={40000} defaultValue={lama?.isi} className={area} />
        </Field>
        <Field label="Lampiran (Word, PDF, atau foto)" hint={lama?.lampiran ? "Kosongkan bila lampiran lama tetap dipakai. Maksimal 3,5 MB." : "Maksimal 3,5 MB."}>
          <input type="file" name="lampiran" accept=".docx,.pdf,image/jpeg,image/png" className="block w-full rounded-xl border border-line p-3 text-sm" />
        </Field>
        <Galat>{error}</Galat>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onTutup} className={btnGhost}>
            Batal
          </button>
          <button disabled={pending} className={btnPrimary}>
            {pending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
