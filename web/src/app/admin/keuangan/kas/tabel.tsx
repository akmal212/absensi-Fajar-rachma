"use client";
import { useMemo, useRef, useState } from "react";
import { ArrowRightLeft, Paperclip, Pencil, Plus } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { BilahPilih, PilihBaris, PilihProvider, PilihSemua } from "@/components/admin/pilih";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { Field, inputCls } from "@/components/ui/form";
import { compressImage } from "@/lib/image";
import { labelTahun, NAMA_POS, POS } from "@/lib/pmb/aturan";
import type { PosKas } from "@/lib/repo/keuangan";
import { formatTanggal, rupiah } from "@/lib/time";
import { hapusKas, pindahSaldo, simpanKas, ubahKas } from "../actions";
import { Galat, InputRp, useAksi } from "../bantu";
import { InputSel, KepalaKolom, useLebarKolom, useLembar, type Kolom } from "../lembar";
import { bacaTanggal, tulisTanggal } from "../lembar-util";

type Baris = { id: string; tanggal: string; jenis: "Masuk" | "Keluar"; kategori: string; keterangan: string; nominal: number; nota: string; pasangan: boolean };
const KATEGORI_KAS = ["Umum", "Daftar ulang", "Penjualan seragam", "Perbaikan & sarpras", "Kegiatan", "Bonus / SHU / THR", "Setoran bendahara"];
const k = "border border-line px-2 py-2";
const KOLOM: Kolom[] = [
  { kunci: "tanggal", jenis: "tanggal" },
  { kunci: "keterangan", jenis: "teks" },
  { kunci: "masuk", jenis: "angka" },
  { kunci: "keluar", jenis: "angka" },
];
const LEBAR = { pilih: 40, no: 40, tanggal: 100, keterangan: 420, masuk: 116, keluar: 116, saldo: 120, aksi: 84 };
/** Mengisi Masuk mengosongkan Keluar, dan sebaliknya. */
const gandeng = (kol: string, nilai: string) => (Number(nilai) && kol === "masuk" ? { kol: "keluar", nilai: "0" } : Number(nilai) && kol === "keluar" ? { kol: "masuk", nilai: "0" } : null);
const kep = `${k} bg-surface-2 text-xs font-semibold whitespace-nowrap`;

export function KasTabel({ tahun, daftarTahun, pos, hariIni, dariMurid, rows }: { tahun: string; daftarTahun: string[]; pos: PosKas; hariIni: string; dariMurid: { nama: string; nominal: number }[]; rows: Baris[] }) {
  const [edit, setEdit] = useState<Baris | "baru" | null>(null);
  const [pindah, setPindah] = useState(false);
  const titipan = pos === "spp" || pos === "adm";
  const { pending, error, jalan, setError } = useAksi();
  const perId = useMemo(() => new Map(rows.map((x) => [x.id, x])), [rows]);
  const l = useLembar({
    baris: useMemo(() => rows.map((x) => x.id), [rows]),
    kolom: KOLOM,
    terkunci: (id) => Boolean(perId.get(id)?.pasangan),
    gandeng,
    asli: (id, kol) => {
      const x = perId.get(id);
      if (!x) return undefined;
      return kol === "tanggal" ? tulisTanggal(x.tanggal) : kol === "keterangan" ? x.keterangan : String((kol === "masuk") === (x.jenis === "Masuk") ? x.nominal : 0);
    },
  });
  const lb = useLebarKolom("lebar-kas-pmb", LEBAR, l.wadah);
  const angka = (id: string, kol: "masuk" | "keluar") => Number(l.nilai(id, kol));
  const ubahan = Object.entries(l.ubah).filter(([id]) => perId.has(id));

  function simpan() {
    const perubahan: Parameters<typeof ubahKas>[0] = [];
    for (const [id, u] of ubahan) {
      const ket = l.nilai(id, "keterangan").trim();
      const nama = ket || perId.get(id)!.keterangan;
      const [m, x] = [angka(id, "masuk"), angka(id, "keluar")];
      const tanggal = u.tanggal === undefined ? undefined : bacaTanggal(u.tanggal);
      if (tanggal === "") return setError(`${nama}: tanggal "${u.tanggal}" tidak valid. Tulis seperti 05/07/2026.`);
      if (ket.length < 2) return setError(`${nama}: keterangan tidak boleh kosong.`);
      if (!m && !x) return setError(`${nama}: isi Masuk atau Keluar. Untuk menghapus transaksi, centang barisnya lalu Hapus.`);
      perubahan.push({ id, tanggal, keterangan: ket, jenis: m ? "Masuk" : "Keluar", nominal: m || x });
    }
    jalan(() => ubahKas(perubahan), l.kosongkan);
  }

  let saldo = 0;
  const awal = dariMurid.map((x) => ({ ...x, saldo: (saldo += x.nominal) }));
  const isi = rows.map((x) => ({ ...x, saldo: (saldo += angka(x.id, "masuk") - angka(x.id, "keluar")) }));
  const masuk = dariMurid.reduce((a, x) => a + x.nominal, 0) + rows.reduce((a, x) => a + angka(x.id, "masuk"), 0);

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
      <div ref={l.wadah} {...l.acara} className="max-w-full overflow-x-auto rounded-xl border border-line bg-surface lg:w-fit">
        <table className="border-collapse text-sm max-lg:w-full! max-lg:min-w-[760px] lg:table-fixed" style={{ width: lb.total }}>
          <colgroup className="max-lg:hidden">
            {Object.keys(LEBAR).map((x) => (
              <col key={x} style={{ width: lb.lebar(x) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className={`${kep} w-10`}>
                <PilihSemua />
              </th>
              <th className={`${kep} w-10`}>No</th>
              <KepalaKolom k={lb} kol="tanggal" className={`${kep} w-40 text-left`}>
                Tgl
              </KepalaKolom>
              <KepalaKolom k={lb} kol="keterangan" className={`${kep} text-left`}>
                Keterangan
              </KepalaKolom>
              <KepalaKolom k={lb} kol="masuk" className={`${kep} w-32 text-right`}>
                Masuk
              </KepalaKolom>
              <KepalaKolom k={lb} kol="keluar" className={`${kep} w-32 text-right`}>
                Keluar
              </KepalaKolom>
              <KepalaKolom k={lb} kol="saldo" className={`${kep} w-32 text-right`}>
                Saldo
              </KepalaKolom>
              <th className={`${kep} w-20`} aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {awal.map((x, i) => (
              <tr key={x.nama} className="bg-brand-50/50">
                <td className={k} />
                <td className={`${k} text-center text-muted`}>{i + 1}</td>
                <td className={`${k} text-muted`}>otomatis</td>
                <td data-ukur="keterangan" className={k}>
                  {x.nama}
                </td>
                <td data-ukur="masuk" className={`${k} text-right tabular-nums`}>{x.nominal.toLocaleString("id-ID")}</td>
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
                {(
                  [
                    ["tanggal", x.tanggal ? formatTanggal(x.tanggal) : "-"],
                    ["keterangan", x.keterangan],
                    ["masuk", x.jenis === "Masuk" && x.nominal.toLocaleString("id-ID")],
                    ["keluar", x.jenis === "Keluar" && x.nominal.toLocaleString("id-ID")],
                  ] as const
                ).map(([kol, teks]) => {
                  const s = l.sel(x.id, kol);
                  const rata = kol === "masuk" || kol === "keluar" ? "text-right tabular-nums" : kol === "tanggal" ? "whitespace-nowrap" : "";
                  return (
                    <td key={kol} {...s} className={`${k} ${rata} ${s.className} ${x.pasangan ? "" : "lg:p-0"}`}>
                      <span className={x.pasangan ? "text-[13px]" : "lg:hidden"}>{teks}</span>
                      {!x.pasangan && (
                        <div className="hidden lg:block">
                          <InputSel l={l} id={x.id} kol={kol} label={`${kol} ${x.keterangan}`} kosong={kol === "tanggal" ? "-" : ""} />
                        </div>
                      )}
                      {kol === "keterangan" && x.kategori && x.kategori !== "Umum" && <span className={`block text-xs text-muted ${x.pasangan ? "" : "lg:px-1.5 lg:pb-1"}`}>{x.kategori}</span>}
                    </td>
                  );
                })}
                <td data-ukur="saldo" className={`${k} text-right tabular-nums ${x.saldo < 0 ? "text-red-600 dark:text-red-300" : ""}`}>{x.saldo.toLocaleString("id-ID")}</td>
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
              <td data-ukur="masuk" className={`${k} text-right tabular-nums`}>{masuk.toLocaleString("id-ID")}</td>
              <td data-ukur="keluar" className={`${k} text-right tabular-nums`}>{(masuk - saldo).toLocaleString("id-ID")}</td>
              <td data-ukur="saldo" className={`${k} text-right tabular-nums`}>{saldo.toLocaleString("id-ID")}</td>
              <td className={k} />
            </tr>
          </tbody>
        </table>
      </div>
      {ubahan.length > 0 && (
        <div className="sticky bottom-3 z-20 mt-4 rounded-2xl border border-line bg-surface p-3 shadow-lg">
          <Galat>{error}</Galat>
          <div className="mt-1 flex flex-wrap items-center justify-end gap-2">
            <b className="mr-auto text-sm">{ubahan.length} transaksi diubah</b>
            <button
              type="button"
              onClick={() => {
                l.kosongkan();
                setError("");
              }}
              className={btnGhost}
            >
              Batal
            </button>
            <button type="button" disabled={pending} onClick={simpan} className={btnPrimary}>
              {pending ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      )}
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
