"use client";
import { useRef, useState } from "react";
import { ArrowRightLeft, Paperclip, Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { BilahPilih, PilihBaris, PilihProvider, PilihSemua } from "@/components/admin/pilih";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { Field, inputCls } from "@/components/ui/form";
import { compressImage } from "@/lib/image";
import { labelTahun, NAMA_POS, POS } from "@/lib/pmb/aturan";
import type { PosKas } from "@/lib/repo/keuangan";
import { formatTanggal, rupiah } from "@/lib/time";
import { hapusKas, pindahSaldo, simpanKas } from "../actions";
import { Galat, InputRp, useAksi } from "../bantu";

type Baris = { id: string; tanggal: string; jenis: "Masuk" | "Keluar"; kategori: string; keterangan: string; nominal: number; nota: string; pasangan: boolean };
const KATEGORI_KAS = ["Umum", "Daftar ulang", "Penjualan seragam", "Perbaikan & sarpras", "Kegiatan", "Bonus / SHU / THR", "Setoran bendahara"];
const k = "border border-line px-2 py-2";
const kep = `${k} bg-surface-2 text-xs font-semibold whitespace-nowrap`;

export function KasTabel({ tahun, daftarTahun, pos, hariIni, dariMurid, rows }: { tahun: string; daftarTahun: string[]; pos: PosKas; hariIni: string; dariMurid: { nama: string; nominal: number }[]; rows: Baris[] }) {
  const [edit, setEdit] = useState<Baris | "baru" | null>(null);
  const [pindah, setPindah] = useState(false);
  const titipan = pos === "spp" || pos === "adm";
  let saldo = 0;
  const awal = dariMurid.map((x) => ({ ...x, saldo: (saldo += x.nominal) }));
  const isi = rows.map((x) => ({ ...x, saldo: (saldo += x.jenis === "Masuk" ? x.nominal : -x.nominal) }));
  const masuk = dariMurid.reduce((a, x) => a + x.nominal, 0) + rows.reduce((a, x) => a + (x.jenis === "Masuk" ? x.nominal : 0), 0);

  return (
    <PilihProvider ids={rows.map((r) => r.id)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          Saldo {NAMA_POS[pos]}: <b className={`text-lg tabular-nums ${saldo < 0 ? "text-red-600 dark:text-red-300" : ""}`}>{rupiah(saldo)}</b>
          {titipan && <span className="text-muted"> belum disetor</span>}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setPindah(true)} className={btnGhost}>
            <ArrowRightLeft className="size-4" /> Pindah saldo
          </button>
          <button type="button" onClick={() => setEdit("baru")} className={btnPrimary}>
            <Plus className="size-4" /> Catat
          </button>
        </div>
      </div>
      <BilahPilih aksi={hapusKas} satuan="transaksi" />
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={`${kep} w-10`}>
                <PilihSemua />
              </th>
              <th className={`${kep} w-10`}>No</th>
              <th className={`${kep} w-40 text-left`}>Tgl</th>
              <th className={`${kep} text-left`}>Keterangan</th>
              <th className={`${kep} w-32 text-right`}>Masuk</th>
              <th className={`${kep} w-32 text-right`}>Keluar</th>
              <th className={`${kep} w-32 text-right`}>Saldo</th>
              <th className={`${kep} w-20`} aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {awal.map((x, i) => (
              <tr key={x.nama} className="bg-brand-50/50">
                <td className={k} />
                <td className={`${k} text-center text-muted`}>{i + 1}</td>
                <td className={`${k} text-muted`}>otomatis</td>
                <td className={k}>{x.nama}</td>
                <td className={`${k} text-right tabular-nums`}>{x.nominal.toLocaleString("id-ID")}</td>
                <td className={k} />
                <td className={`${k} text-right tabular-nums`}>{x.saldo.toLocaleString("id-ID")}</td>
                <td className={k} />
              </tr>
            ))}
            {isi.map((x, i) => (
              <tr key={x.id} className="hover:bg-brand-50/60">
                <td className={`${k} overflow-hidden py-0`}>
                  <PilihBaris id={x.id} label={x.keterangan} />
                </td>
                <td className={`${k} text-center text-muted tabular-nums`}>{awal.length + i + 1}</td>
                <td className={`${k} whitespace-nowrap`}>{x.tanggal ? formatTanggal(x.tanggal) : "-"}</td>
                <td className={k}>
                  {x.keterangan}
                  {x.kategori && x.kategori !== "Umum" && <span className="block text-xs text-muted">{x.kategori}</span>}
                </td>
                <td className={`${k} text-right tabular-nums`}>{x.jenis === "Masuk" && x.nominal.toLocaleString("id-ID")}</td>
                <td className={`${k} text-right tabular-nums`}>{x.jenis === "Keluar" && x.nominal.toLocaleString("id-ID")}</td>
                <td className={`${k} text-right tabular-nums ${x.saldo < 0 ? "text-red-600 dark:text-red-300" : ""}`}>{x.saldo.toLocaleString("id-ID")}</td>
                <td className={`${k} py-0`}>
                  <div className="flex justify-center">
                    {x.nota && (
                      <a href={x.nota} target="_blank" rel="noreferrer" aria-label={`Nota ${x.keterangan}`} className="grid size-9 place-items-center text-brand-700">
                        <Paperclip className="size-4" />
                      </a>
                    )}
                    {!x.pasangan && (
                      <button type="button" onClick={() => setEdit(x)} aria-label={`Ubah ${x.keterangan}`} className="grid size-9 place-items-center text-muted hover:text-ink">
                        <Pencil className="size-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            <tr className="bg-surface-2 font-semibold">
              <td className={k} colSpan={4}>
                Jumlah
              </td>
              <td className={`${k} text-right tabular-nums`}>{masuk.toLocaleString("id-ID")}</td>
              <td className={`${k} text-right tabular-nums`}>{(masuk - saldo).toLocaleString("id-ID")}</td>
              <td className={`${k} text-right tabular-nums`}>{saldo.toLocaleString("id-ID")}</td>
              <td className={k} />
            </tr>
          </tbody>
        </table>
      </div>
      {edit && <FormKas tahun={tahun} pos={pos} hariIni={hariIni} lama={edit === "baru" ? null : edit} onTutup={() => setEdit(null)} />}
      {pindah && <Pindah tahun={tahun} daftarTahun={daftarTahun} pos={pos} saldo={saldo} hariIni={hariIni} onTutup={() => setPindah(false)} />}
    </PilihProvider>
  );
}

function FormKas({ tahun, pos, hariIni, lama, onTutup }: { tahun: string; pos: PosKas; hariIni: string; lama: Baris | null; onTutup: () => void }) {
  const titipan = pos === "spp" || pos === "adm";
  const [jenis, setJenis] = useState<"Masuk" | "Keluar">(lama?.jenis ?? "Keluar");
  const [nominal, setNominal] = useState(lama?.nominal ?? 0);
  const [tersimpan, setTersimpan] = useState(0);
  const { pending, error, jalan, setError } = useAksi();
  const form = useRef<HTMLFormElement>(null);
  const lagi = useRef(false);
  return (
    <Modal open onClose={onTutup} title={lama ? "Ubah transaksi" : `Catat ${NAMA_POS[pos]} ${labelTahun(tahun)}`}>
      <form
        ref={form}
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          fd.set("nominal", String(nominal));
          jalan(
            async () => {
              const f = fd.get("nota");
              if (f instanceof File && f.size && f.type.startsWith("image/")) fd.set("nota", await compressImage(f, 1100, 0.65), "nota.jpg");
              return simpanKas(fd);
            },
            () => {
              if (!lagi.current) return onTutup();
              // Tetap di form untuk nota berikutnya; tanggal dan jenis dipertahankan.
              setNominal(0);
              setTersimpan((n) => n + 1);
              const el = form.current?.elements;
              (el?.namedItem("keterangan") as HTMLInputElement).value = "";
              (el?.namedItem("nota") as HTMLInputElement).value = "";
              (el?.namedItem("keterangan") as HTMLInputElement).focus();
            },
          );
        }}
      >
        <input type="hidden" name="id" value={lama?.id ?? ""} />
        <input type="hidden" name="tahun" value={tahun} />
        <input type="hidden" name="jenis" value={jenis} />
        <div className="flex gap-1 rounded-xl bg-surface-2 p-1">
          {(["Keluar", "Masuk"] as const).map((j) => (
            <button key={j} type="button" aria-pressed={jenis === j} onClick={() => setJenis(j)} className={`h-11 flex-1 rounded-lg text-sm font-semibold ${jenis === j ? "bg-surface shadow-xs" : "text-muted"}`}>
              Uang {j.toLowerCase()}
            </button>
          ))}
        </div>
        <Field label="Keterangan">
          <input name="keterangan" required minLength={2} maxLength={300} defaultValue={lama?.keterangan} placeholder={titipan ? "Contoh: SPP 20 anak disetor" : "Contoh: servis AC TK"} className={inputCls} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nominal (Rp)">
            <InputRp nilai={nominal} onUbah={setNominal} className={inputCls} />
          </Field>
          <Field label="Tanggal">
            <input type="date" name="tanggal" required defaultValue={lama ? lama.tanggal : hariIni} className={inputCls} />
          </Field>
          <Field label="Pos">
            <select name="pos" defaultValue={pos} className={inputCls}>
              {[...POS, ...(pos === "lain" ? (["lain"] as const) : [])].map((p) => (
                <option key={p} value={p}>
                  {NAMA_POS[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Jenis">
            <select name="kategori" defaultValue={KATEGORI_KAS.includes(lama?.kategori ?? "") ? lama!.kategori : titipan ? "Setoran bendahara" : "Umum"} className={inputCls}>
              {KATEGORI_KAS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Foto nota (boleh kosong)" hint={lama?.nota ? "Kosongkan bila nota lama tetap dipakai." : undefined}>
          <input type="file" name="nota" accept="image/*,application/pdf" className="block w-full rounded-xl border border-line p-3 text-sm" />
        </Field>
        <Galat>{error}</Galat>
        {tersimpan > 0 && <p className="text-sm text-brand-700">{tersimpan} transaksi sudah tersimpan.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onTutup} className={btnGhost}>
            {tersimpan ? "Selesai" : "Batal"}
          </button>
          {!lama && (
            <button disabled={pending || !nominal} onClick={() => ((lagi.current = true), setError(""))} className={btnGhost}>
              Simpan & catat lagi
            </button>
          )}
          <button disabled={pending || !nominal} onClick={() => (lagi.current = false)} className={btnPrimary}>
            {pending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Pindah({ tahun, daftarTahun, pos, saldo, hariIni, onTutup }: { tahun: string; daftarTahun: string[]; pos: PosKas; saldo: number; hariIni: string; onTutup: () => void }) {
  const [ke, setKe] = useState<PosKas>(pos === "formulir" ? "gedung" : "formulir");
  const [keTahun, setKeTahun] = useState(tahun);
  const [nominal, setNominal] = useState(0);
  const [tanggal, setTanggal] = useState(hariIni);
  const [ket, setKet] = useState("");
  const { pending, error, jalan } = useAksi();
  return (
    <Modal open onClose={onTutup} title={`Pindahkan saldo ${NAMA_POS[pos]}`}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          jalan(() => pindahSaldo({ tahun, ke_tahun: keTahun, tanggal, dari: pos, ke, nominal, keterangan: ket }), onTutup);
        }}
      >
        <p className="text-sm text-muted">Saldo sekarang {rupiah(saldo)}. Pindah saldo tidak dihitung sebagai pemasukan atau pengeluaran.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ke pos">
            <select value={ke} onChange={(e) => setKe(e.target.value as PosKas)} className={inputCls}>
              {POS.map((p) => (
                <option key={p} value={p}>
                  {NAMA_POS[p]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tahun ajaran">
            <select value={keTahun} onChange={(e) => setKeTahun(e.target.value)} className={inputCls}>
              {daftarTahun.map((t) => (
                <option key={t} value={t}>
                  {labelTahun(t)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nominal (Rp)">
            <InputRp nilai={nominal} onUbah={setNominal} className={inputCls} />
          </Field>
          <Field label="Tanggal">
            <input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={inputCls} />
          </Field>
        </div>
        <input value={ket} onChange={(e) => setKet(e.target.value)} placeholder="Keterangan (boleh kosong)" aria-label="Keterangan" className={`${inputSm} w-full`} />
        {nominal > saldo && <p className="text-sm text-amber-700 dark:text-amber-300">Nominal melebihi saldo, jadi saldo pos ini akan minus.</p>}
        <Galat>{error}</Galat>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onTutup} className={btnGhost}>
            Batal
          </button>
          <button disabled={pending || !nominal} className={btnPrimary}>
            {pending ? "Memindahkan…" : "Pindahkan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
