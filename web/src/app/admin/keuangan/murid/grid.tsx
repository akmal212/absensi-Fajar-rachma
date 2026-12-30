"use client";
import { useMemo, useState } from "react";
import { Banknote, Search } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { BilahPilih, PilihBaris, PilihProvider } from "@/components/admin/pilih";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { Field, inputCls } from "@/components/ui/form";
import { jumlah, KATEGORI, NAMA_KATEGORI, NAMA_POS, POS, type Kategori, type Nominal, type Pos } from "@/lib/pmb/aturan";
import { formatTanggal, rupiah } from "@/lib/time";
import { batalkanBayar, catatBayar, hapusMurid, statusMurid, ubahMurid } from "../actions";
import { Galat, InputRp, useAksi } from "../bantu";
import { InputSel, KepalaKolom, useLebarKolom, useLembar, type Kolom } from "../lembar";

export type MuridBaris = {
  id: string;
  nama: string;
  kategori: Kategori;
  tgl: string;
  gelombang: string;
  cara: string;
  keringanan: string;
  kodeKeringanan: string;
  tagihan: Nominal;
  total: number;
  dibayar: number;
  alasan: string;
  catatan: string;
  status: "Aktif" | "Mundur";
  bayar: { id: string; no: string; tanggal: string; total: number; metode: string; status: string; alasan: string }[];
};

const KOLOM: Kolom[] = [{ kunci: "nama", jenis: "teks" }, ...POS.map((p) => ({ kunci: p, jenis: "angka" as const }))];
const kotak = "border border-line p-0";
const kepala = `border border-line bg-surface-2 px-1.5 py-2 text-xs font-semibold whitespace-nowrap`;

type Opsi = { kode: string; nama: string }[];

export function MuridGrid({ rows, hariIni, opsiKeringanan }: { rows: MuridBaris[]; hariIni: string; opsiKeringanan: Opsi }) {
  const [cari, setCari] = useState("");
  const [belum, setBelum] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [buka, setBuka] = useState("");
  const { pending, error, jalan, setError } = useAksi();

  const tampil = useMemo(() => rows.filter((m) => m.nama.toLowerCase().includes(cari.toLowerCase().trim()) && (!belum || (m.status === "Aktif" && m.dibayar < m.total))), [rows, cari, belum]);
  const detail = rows.find((m) => m.id === buka);
  const perId = useMemo(() => new Map(rows.map((m) => [m.id, m])), [rows]);
  const l = useLembar({
    baris: useMemo(() => KATEGORI.flatMap((k) => tampil.filter((m) => m.kategori === k).map((m) => m.id)), [tampil]),
    kolom: KOLOM,
    asli: (id, kol) => {
      const m = perId.get(id);
      return m && (kol === "nama" ? m.nama : String(m.tagihan[kol as Pos]));
    },
  });
  // Lebar awal kolom nama mengikuti nama terpanjang (kira-kira 7px per huruf).
  const k = useLebarKolom("lebar-murid-pmb", { pilih: 36, no: 32, nama: Math.min(340, Math.max(120, 22 + 7 * Math.max(...rows.map((m) => m.nama.length)))), ...Object.fromEntries(POS.map((p) => [p, 84])), jumlah: 90, sisa: 84, aksi: 60 }, l.wadah);
  const ubahan = Object.entries(l.ubah).filter(([id]) => perId.has(id));
  const n = ubahan.length;
  const adaNominal = ubahan.some(([, u]) => POS.some((p) => u[p] !== undefined));
  const tagihan = (m: MuridBaris) => Object.fromEntries(POS.map((p) => [p, Number(l.nilai(m.id, p))])) as Nominal;


  const simpan = () =>
    jalan(
      () => ubahMurid({
          perubahan: ubahan.map(([id, u]) => {
            const nominal = Object.fromEntries(POS.filter((p) => u[p] !== undefined).map((p) => [p, Number(u[p])])) as Partial<Nominal>;
            return { id, nama: u.nama, nominal: Object.keys(nominal).length ? nominal : undefined };
          }),
          alasan,
        }),
      () => {
        l.kosongkan();
        setAlasan("");
      },
    );

  if (!rows.length) return <p className="card p-8 text-center text-sm text-muted">Belum ada murid di tahun ini. Klik Tambah murid untuk mulai.</p>;

  return (
    <PilihProvider ids={tampil.map((m) => m.id)}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="relative flex-1 sm:max-w-xs">
          <Search className="absolute top-3 left-3 size-4 text-muted" />
          <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama anak" aria-label="Cari nama anak" className={`${inputSm} w-full pl-9`} />
        </label>
        <label className="flex h-10 items-center gap-2 text-sm">
          <input type="checkbox" checked={belum} onChange={(e) => setBelum(e.target.checked)} className="size-[18px] accent-[var(--brand)]" /> Belum lunas saja
        </label>
      </div>
      <BilahPilih aksi={hapusMurid} satuan="murid" />

      {/* Layar lebar: tabel mirip Excel */}
      <div ref={l.wadah} {...l.acara} className="hidden space-y-6 lg:block">
        {KATEGORI.map((kat) => {
          const isi = tampil.filter((m) => m.kategori === kat);
          if (!isi.length) return null;
          const aktif = isi.filter((m) => m.status === "Aktif");
          return (
            <section key={kat}>
              <h2 className="mb-2 font-semibold">
                {NAMA_KATEGORI[kat]} <span className="font-normal text-muted">({aktif.length} anak)</span>
              </h2>
              <div className="w-fit max-w-full overflow-x-auto rounded-xl border border-line bg-surface">
                <table className="table-fixed border-collapse text-[13px]" style={{ width: k.total }}>
                  <colgroup>
                    {["pilih", "no", "nama", ...POS, "jumlah", "sisa", "aksi"].map((x) => (
                      <col key={x} style={{ width: k.lebar(x) }} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr>
                      <th className={kepala} aria-label="Pilih" />
                      <th className={kepala}>No</th>
                      <KepalaKolom k={k} kol="nama" className={`${kepala} text-left`}>
                        Nama
                      </KepalaKolom>
                      {POS.map((p) => (
                        <KepalaKolom key={p} k={k} kol={p} className={`${kepala} text-right`}>
                          {NAMA_POS[p].replace("Administrasi", "Adm").replace("Pengembangan", "Pengemb.")}
                        </KepalaKolom>
                      ))}
                      <KepalaKolom k={k} kol="jumlah" className={`${kepala} text-right`}>
                        Jumlah
                      </KepalaKolom>
                      <KepalaKolom k={k} kol="sisa" className={`${kepala} text-right`}>
                        Sisa
                      </KepalaKolom>
                      <th className={`${kepala} sticky right-0 z-20`}>Bayar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isi.map((m, i) => {
                      const t = tagihan(m);
                      const nama = l.sel(m.id, "nama");
                      const sisa = jumlah(t) - m.dibayar;
                      return (
                        <tr key={m.id} className={m.status === "Mundur" ? "opacity-50" : ""}>
                          <td className={`${kotak} text-center`}>
                            <div className="grid place-items-center overflow-hidden">
                              <PilihBaris id={m.id} label={m.nama} />
                            </div>
                          </td>
                          <td className={`${kotak} text-center text-muted tabular-nums`}>{i + 1}</td>
                          <td {...nama} className={`${kotak} ${nama.className}`} title={[m.gelombang, m.keringanan, m.alasan, m.catatan].filter(Boolean).join(" · ")}>
                            <InputSel l={l} id={m.id} kol="nama" label={`Nama ${m.nama}`} className="font-medium" />
                          </td>
                          {POS.map((p) => {
                            const x = l.sel(m.id, p);
                            return (
                              <td key={p} {...x} className={`${kotak} ${x.className}`}>
                                <InputSel l={l} id={m.id} kol={p} label={`${NAMA_POS[p]} ${m.nama}`} kosong="-" />
                              </td>
                            );
                          })}
                          <td className={`${kotak} px-1.5 text-right font-semibold tabular-nums`} data-ukur="jumlah">{jumlah(t).toLocaleString("id-ID")}</td>
                          <td className={`${kotak} px-1.5 text-right tabular-nums ${sisa > 0 ? "text-amber-700 dark:text-amber-300" : "text-muted"}`} data-ukur="sisa">{sisa > 0 ? sisa.toLocaleString("id-ID") : "Lunas"}</td>
                          <td className={`${kotak} sticky right-0 z-20 bg-surface text-center`}>
                            <button type="button" onClick={() => setBuka(m.id)} className="h-9 px-2 text-sm font-semibold text-brand-700 hover:underline" aria-label={`Pembayaran ${m.nama}`}>
                              {sisa > 0 && m.status === "Aktif" ? "Bayar" : "Lihat"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-surface-2 font-semibold">
                      <td className={kotak} />
                      <td className={kotak} />
                      <td className={`${kotak} px-2 py-2`}>Jumlah</td>
                      {POS.map((p) => (
                        <td key={p} data-ukur={p} className={`${kotak} px-1.5 text-right tabular-nums`}>
                          {aktif.reduce((a, m) => a + Number(l.nilai(m.id, p)), 0).toLocaleString("id-ID")}
                        </td>
                      ))}
                      <td className={`${kotak} px-1.5 text-right tabular-nums`} data-ukur="jumlah">{aktif.reduce((a, m) => a + jumlah(tagihan(m)), 0).toLocaleString("id-ID")}</td>
                      <td className={`${kotak} px-1.5 text-right tabular-nums`} data-ukur="sisa">{aktif.reduce((a, m) => a + Math.max(0, jumlah(tagihan(m)) - m.dibayar), 0).toLocaleString("id-ID")}</td>
                      <td className={kotak} />
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>

      {/* HP: daftar, detail dibuka satu per satu */}
      <ul className="card divide-y divide-line lg:hidden">
        {tampil.map((m) => (
          <li key={m.id} className="flex items-center gap-2 pl-3">
            <PilihBaris id={m.id} label={m.nama} />
            <button type="button" onClick={() => setBuka(m.id)} className={`flex min-w-0 flex-1 items-center justify-between gap-2 py-3 pr-4 text-left ${m.status === "Mundur" ? "opacity-50" : ""}`}>
              <span className="min-w-0">
                <span className="block truncate font-medium">{m.nama}</span>
                <span className="text-xs text-muted">{NAMA_KATEGORI[m.kategori]}</span>
              </span>
              <span className="shrink-0 text-right text-sm tabular-nums">
                {rupiah(m.total)}
                <span className={`block text-xs ${m.dibayar < m.total ? "text-amber-700 dark:text-amber-300" : "text-muted"}`}>{m.status === "Mundur" ? "Mundur" : m.dibayar < m.total ? `Sisa ${rupiah(m.total - m.dibayar)}` : "Lunas"}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!tampil.length && <p className="card p-8 text-center text-sm text-muted">Tidak ada murid yang cocok.</p>}

      {n > 0 && (
        <div className="sticky bottom-3 z-20 mt-4 rounded-2xl border border-line bg-surface p-3 shadow-lg">
          <Galat>{error}</Galat>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <b className="text-sm">{n} murid diubah</b>
            <input value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder={adaNominal ? "Alasan perubahan nominal (wajib)" : "Alasan (boleh kosong)"} aria-label="Alasan perubahan" className={`${inputSm} min-w-52 flex-1`} />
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
            <button type="button" disabled={pending || (adaNominal && alasan.trim().length < 3)} onClick={simpan} className={btnPrimary}>
              {pending ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      )}
      {detail && <Detail key={detail.id} m={detail} hariIni={hariIni} opsiKeringanan={opsiKeringanan} onTutup={() => setBuka("")} />}
    </PilihProvider>
  );
}

function Detail({ m, hariIni, opsiKeringanan, onTutup }: { m: MuridBaris; hariIni: string; opsiKeringanan: Opsi; onTutup: () => void }) {
  const sisa = m.total - m.dibayar;
  // Bawaan mengikuti sisa terbaru, tetapi angka yang sudah diketik tidak boleh ikut berubah.
  const [ketik, setUang] = useState<number | null>(null);
  const uang = ketik ?? Math.max(0, sisa);
  const [tanggal, setTanggal] = useState(hariIni);
  const [metode, setMetode] = useState<"Tunai" | "Transfer">("Tunai");
  const [catatan, setCatatan] = useState("");
  const [batal, setBatal] = useState("");
  const [sebab, setSebab] = useState("");
  const [edit, setEdit] = useState<Nominal | null>(null);
  const [alasan, setAlasan] = useState("");
  const { pending, error, jalan } = useAksi();
  return (
    <Modal open onClose={onTutup} title={m.nama} wide>
      <div className="space-y-4">
        <p className="text-sm text-muted">{[NAMA_KATEGORI[m.kategori], m.tgl && `daftar ${formatTanggal(m.tgl)}`, m.gelombang, m.cara && (m.cara === "cicil" ? "dicicil" : "tunai"), m.keringanan].filter(Boolean).join(" · ")}</p>
        {opsiKeringanan.length > 0 && (
          <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
            Status siswa (keringanan)
            <select
              value={m.kodeKeringanan}
              disabled={pending}
              onChange={(e) => jalan(() => ubahMurid({ perubahan: [{ id: m.id, keringanan: e.target.value }], alasan: "" }))}
              className={inputSm}
            >
              <option value="">Tanpa keringanan</option>
              {opsiKeringanan.map((k) => (
                <option key={k.kode} value={k.kode}>
                  {k.nama}
                </option>
              ))}
              {m.kodeKeringanan && !opsiKeringanan.some((k) => k.kode === m.kodeKeringanan) && <option value={m.kodeKeringanan}>{m.kodeKeringanan}</option>}
            </select>
            <span className="text-xs font-normal text-muted">Nominal tagihan tidak ikut berubah.</span>
          </label>
        )}
        {(m.alasan || m.catatan) && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">{[m.alasan, m.catatan].filter(Boolean).join(". ")}</p>}
        <dl className="grid grid-cols-1 gap-x-6 min-[480px]:grid-cols-2 gap-y-1 text-sm">
          {POS.filter((p) => edit || m.tagihan[p]).map((p) => (
            <div key={p} className="flex items-center justify-between gap-2 border-b border-line py-1">
              <dt className="text-muted">{NAMA_POS[p]}</dt>
              <dd className="tabular-nums">{edit ? <InputRp aria-label={NAMA_POS[p]} nilai={edit[p]} onUbah={(v) => setEdit({ ...edit, [p]: v })} className={`${inputSm} w-28`} /> : m.tagihan[p].toLocaleString("id-ID")}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap justify-between gap-2 font-semibold">
          <span>Tagihan {rupiah(edit ? jumlah(edit) : m.total)}</span>
          <span className={sisa > 0 ? "text-amber-700 dark:text-amber-300" : "text-brand-700"}>{sisa > 0 ? `Sisa ${rupiah(sisa)}` : "Lunas"}</span>
        </div>
        {edit && (
          <div className="flex flex-wrap gap-2">
            <input value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Alasan perubahan (wajib)" aria-label="Alasan perubahan" className={`${inputSm} min-w-40 flex-1`} />
            <button type="button" className={btnGhost} onClick={() => setEdit(null)}>
              Batal
            </button>
            <button type="button" className={btnPrimary} disabled={pending || alasan.trim().length < 3} onClick={() => jalan(() => ubahMurid({ perubahan: [{ id: m.id, nominal: edit }], alasan }), onTutup)}>
              Simpan tagihan
            </button>
          </div>
        )}

        {m.bayar.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line text-sm">
            {m.bayar.map((b) => (
              <li key={b.id} className="px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {formatTanggal(b.tanggal)} · {b.metode}
                    <span className="block text-xs text-muted">{b.no}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <b className={`tabular-nums ${b.status === "Batal" ? "line-through opacity-60" : ""}`}>{rupiah(b.total)}</b>
                    <a href={`/api/keuangan/kuitansi/${b.id}`} target="_blank" rel="noreferrer" className="font-semibold text-brand-700">
                      Kuitansi
                    </a>
                    {b.status === "Batal" ? (
                      <Badge tone="Ditolak">Batal</Badge>
                    ) : (
                      <button type="button" onClick={() => setBatal(batal === b.id ? "" : b.id)} className="font-semibold text-red-600 dark:text-red-300">
                        Batalkan
                      </button>
                    )}
                  </span>
                </div>
                {batal === b.id && (
                  <div className="mt-2 flex gap-2">
                    <input value={sebab} onChange={(e) => setSebab(e.target.value)} placeholder="Alasan pembatalan" aria-label="Alasan pembatalan" className={`${inputSm} min-w-0 flex-1`} />
                    <button type="button" disabled={pending || sebab.trim().length < 3} onClick={() => jalan(() => batalkanBayar(b.id, sebab), onTutup)} className={btnGhost}>
                      Ya, batalkan
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {sisa > 0 && m.status === "Aktif" && !edit && (
          <form
            className="space-y-3 rounded-xl bg-surface-2 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              jalan(() => catatBayar({ murid_id: m.id, tanggal, uang, metode, catatan }), onTutup);
            }}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Uang diterima">
                <InputRp nilai={uang} onUbah={setUang} className={inputCls} />
              </Field>
              <Field label="Tanggal">
                <input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={inputCls} />
              </Field>
              <Field label="Metode">
                <select value={metode} onChange={(e) => setMetode(e.target.value as "Tunai")} className={inputCls}>
                  <option>Tunai</option>
                  <option>Transfer</option>
                </select>
              </Field>
            </div>
            <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Catatan (boleh kosong)" aria-label="Catatan" className={inputCls} />
            <button disabled={pending || uang <= 0 || uang > sisa} className={`${btnPrimary} h-12 w-full`}>
              <Banknote className="size-5" /> {pending ? "Menyimpan…" : uang > sisa ? "Melebihi sisa tagihan" : `Catat bayar ${rupiah(uang)}`}
            </button>
          </form>
        )}
        <Galat>{error}</Galat>
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {!edit && (
            <button type="button" className={btnGhost} onClick={() => setEdit({ ...m.tagihan })}>
              Ubah tagihan
            </button>
          )}
          <button type="button" disabled={pending} className={btnGhost} onClick={() => jalan(() => statusMurid(m.id, m.status === "Aktif" ? "Mundur" : "Aktif"), onTutup)}>
            {m.status === "Aktif" ? "Tandai mundur" : "Aktifkan lagi"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
