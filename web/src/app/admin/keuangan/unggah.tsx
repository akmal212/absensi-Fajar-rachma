"use client";
import { useState } from "react";
import { FileUp } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { jumlah, labelTahun, NAMA_KATEGORI, NAMA_POS } from "@/lib/pmb/aturan";
import { formatTanggal, rupiah } from "@/lib/time";
import { bacaExcel, simpanExcel, type Pratinjau } from "./actions";
import { Galat, useAksi } from "./bantu";

/** Cadangan saat internet mati: isi template Excel, unggah, periksa, baru simpan. */
export function UnggahExcel({ tahun }: { tahun: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Pratinjau | null>(null);
  const [baca, setBaca] = useState(false);
  const { pending, error, jalan } = useAksi();
  const tutup = () => {
    setOpen(false);
    setData(null);
  };
  const total = data ? data.murid.length + data.kas.length : 0;
  const n = data ? [...data.murid, ...data.kas].filter((x) => !x.ada).length : 0;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btnGhost}>
        <FileUp className="size-4" /> Unggah Excel
      </button>
      <Modal open={open} onClose={tutup} title={`Unggah Excel ${labelTahun(tahun)}`} wide>
        <div className="space-y-4 text-sm">
          <p>
            Pakai template dari sistem.{" "}
            <a href={`/api/keuangan/template/${tahun}`} className="font-semibold text-brand-700">
              Unduh template
            </a>
          </p>
          <input
            type="file"
            accept=".xlsx"
            aria-label="File Excel"
            disabled={baca}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBaca(true);
              const fd = new FormData();
              fd.set("file", f);
              setData(await bacaExcel(tahun, fd).catch(() => ({ error: "Gagal mengirim file. Coba lagi.", murid: [], kas: [], masalah: [] })));
              setBaca(false);
            }}
            className="block w-full rounded-xl border border-line p-3"
          />
          {baca && <p className="text-muted">Membaca file…</p>}
          <Galat>{data?.error || error}</Galat>
          {data && data.masalah.length > 0 && (
            <div className="rounded-xl bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
              <b>Baris yang tidak akan disimpan:</b>
              <ul className="max-h-32 list-disc overflow-y-auto pl-5">
                {data.masalah.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          )}
          {total > 0 && (
            <ul className="max-h-64 divide-y divide-line overflow-y-auto rounded-xl border border-line">
              {data!.murid.map((m, i) => (
                <li key={`m${i}`} className={`flex justify-between gap-3 px-3 py-2 ${m.ada ? "opacity-60" : ""}`}>
                  <span>
                    {m.nama}
                    <span className="block text-xs text-muted">
                      {[NAMA_KATEGORI[m.kategori], m.status, m.cara === "cicil" ? "dicicil" : m.cara, m.lunas && "lunas", m.tanggal ? formatTanggal(m.tanggal) : "tanpa tanggal"].filter(Boolean).join(", ")}
                    </span>
                    {m.ada ? <span className="block text-xs font-semibold">Sudah ada, dilewati</span> : m.beda && <span className="block text-xs font-semibold text-amber-700 dark:text-amber-300">{m.beda}</span>}
                  </span>
                  <span className="shrink-0 tabular-nums">{rupiah(jumlah(m.nominal))}</span>
                </li>
              ))}
              {data!.kas.map((k, i) => (
                <li key={`k${i}`} className={`flex justify-between gap-3 px-3 py-2 ${k.ada ? "opacity-60" : ""}`}>
                  <span>
                    {k.keterangan}
                    <span className="block text-xs text-muted">
                      {NAMA_POS[k.pos]}, {formatTanggal(k.tanggal)}
                    </span>
                    {k.ada && <span className="block text-xs font-semibold">Sudah ada, dilewati</span>}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {k.jenis} {rupiah(k.nominal)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={tutup} className={btnGhost}>
              Batal
            </button>
            <button type="button" disabled={!n || pending} onClick={() => jalan(() => simpanExcel(tahun, { murid: data!.murid, kas: data!.kas }), tutup)} className={btnPrimary}>
              {pending ? "Menyimpan…" : `Simpan ${n || ""} baris`}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
