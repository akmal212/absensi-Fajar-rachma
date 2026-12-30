"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { FileDown, Plus, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { KopSurat } from "@/components/admin/kop-surat";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { DAFTAR_ULANG, isiPenanda, jumlah, KATEGORI, NAMA_KATEGORI, NAMA_POS, periksaAturan, POS, type Aturan, type Dokumen, type Kategori, type Pos, type Potongan } from "@/lib/pmb/aturan";
import { BAGIAN, susunDokumen, totalRincian, type Bagian, type Blok } from "@/lib/pmb/dokumen";
import type { Kop } from "@/lib/pmb/kop";
import { simpanTahun } from "../../actions";
import { Galat, InputRp, useAksi } from "../../bantu";

const TAB = ["Tarif", "Gelombang", "Keringanan & cicilan", "Isi dokumen", "Pratinjau & unduh"] as const;
const k = "border border-line p-0";
const kep = "border border-line bg-surface-2 px-2 py-2 text-xs font-semibold whitespace-nowrap";
const sel = "h-10 w-full bg-transparent px-2 text-sm outline-none focus:bg-brand-50 focus:ring-2 focus:ring-inset focus:ring-brand";
const PMB = KATEGORI.filter((x) => !DAFTAR_ULANG.includes(x));

export function EditorPmb({ tahun, aturanAwal, dokumenAwal, kop }: { tahun: string; aturanAwal: Aturan; dokumenAwal: Dokumen; kop: Kop }) {
  const [a, setA] = useState(aturanAwal);
  const [d, setD] = useState(dokumenAwal);
  const [simpanan, setSimpanan] = useState(() => JSON.stringify([aturanAwal, dokumenAwal]));
  const [tab, setTab] = useState<(typeof TAB)[number]>("Tarif");
  const { pending, error, jalan } = useAksi();
  const kini = JSON.stringify([a, d]);
  const berubah = kini !== simpanan;
  const masalah = useMemo(() => periksaAturan(a), [a]);

  useEffect(() => {
    if (!berubah) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [berubah]);

  /** Ubah salinan aturan. */
  const ubah = (fn: (x: Aturan) => void) => setA((s) => (fn((s = structuredClone(s))), s));

  return (
    <>
      <div role="tablist" className="mb-4 flex gap-4 overflow-x-auto border-b border-line">
        {TAB.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`h-11 shrink-0 border-b-2 text-sm font-semibold ${tab === t ? "border-brand text-brand-700" : "border-transparent text-muted hover:text-ink"}`}>
            {t}
          </button>
        ))}
      </div>
      {masalah.length > 0 && tab !== "Isi dokumen" && (
        <div className="mb-4 flex gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <ul>
            {masalah.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {tab === "Tarif" && (
        <div className="space-y-6">
          <Tabel judul="Tarif per jenjang" ket="Jumlah dan terbilang di dokumen dihitung dari tabel ini.">
            <thead>
              <tr>
                <th className={`${kep} min-w-40 text-left`}>Jenjang</th>
                {POS.map((p) => (
                  <th key={p} className={`${kep} min-w-24 text-right`}>
                    {NAMA_POS[p]}
                  </th>
                ))}
                <th className={`${kep} text-right`}>Tanpa formulir</th>
                <th className={kep}>Kuota</th>
              </tr>
            </thead>
            <tbody>
              {KATEGORI.map((x) => (
                <tr key={x}>
                  <td className={`${k} px-2 font-medium whitespace-nowrap`}>{NAMA_KATEGORI[x]}</td>
                  {POS.map((p) => (
                    <td key={p} className={k}>
                      <InputRp aria-label={`${NAMA_POS[p]} ${NAMA_KATEGORI[x]}`} nilai={a.kategori[x].tarif[p]} kosong="-" onUbah={(v) => ubah((s) => void (s.kategori[x].tarif[p] = v))} className={sel} />
                    </td>
                  ))}
                  <td className={`${k} px-2 text-right font-semibold tabular-nums`}>{(jumlah(a.kategori[x].tarif) - a.kategori[x].tarif.formulir).toLocaleString("id-ID")}</td>
                  <td className={`${k} w-20`}>{DAFTAR_ULANG.includes(x) ? null : <InputRp aria-label={`Kuota ${NAMA_KATEGORI[x]}`} nilai={a.kategori[x].kuota} kosong="-" onUbah={(v) => ubah((s) => void (s.kategori[x].kuota = Math.min(v, 1000)))} className={sel} />}</td>
                </tr>
              ))}
            </tbody>
          </Tabel>
          <Tabel judul="Rincian SPP per bulan">
            <thead>
              <tr>
                <th className={`${kep} text-left`}>Rincian</th>
                <th className={`${kep} text-right`}>TK</th>
                <th className={`${kep} text-right`}>KB</th>
                <th className={`${kep} text-right`}>Toddler</th>
                <th className={`${kep} w-12`} aria-label="Hapus" />
              </tr>
            </thead>
            <tbody>
              {a.rincianSpp.map((r, i) => (
                <tr key={i}>
                  <td className={k}>
                    <input aria-label={`Nama rincian ${i + 1}`} value={r.nama} onChange={(e) => ubah((s) => void (s.rincianSpp[i].nama = e.target.value))} className={sel} />
                  </td>
                  {(["tk", "kb", "toddler"] as const).map((u) => (
                    <td key={u} className={k}>
                      <InputRp aria-label={`${r.nama} ${u}`} nilai={r[u]} kosong="-" onUbah={(v) => ubah((s) => void (s.rincianSpp[i][u] = v))} className={sel} />
                    </td>
                  ))}
                  <td className={k}>
                    <Hapus nama={r.nama} onClick={() => ubah((s) => void s.rincianSpp.splice(i, 1))} />
                  </td>
                </tr>
              ))}
              <tr className="bg-surface-2 font-semibold">
                <td className={`${k} px-2 py-2`}>Jumlah</td>
                {(["tk", "kb", "toddler"] as const).map((u) => (
                  <td key={u} className={`${k} px-2 text-right tabular-nums`}>
                    {a.rincianSpp.reduce((x, r) => x + r[u], 0).toLocaleString("id-ID")}
                  </td>
                ))}
                <td className={k} />
              </tr>
            </tbody>
          </Tabel>
          <button type="button" onClick={() => ubah((s) => void s.rincianSpp.push({ nama: "", tk: 0, kb: 0, toddler: 0 }))} className={btnGhost}>
            <Plus className="size-4" /> Tambah rincian SPP
          </button>
        </div>
      )}

      {tab === "Gelombang" && (
        <div className="space-y-6">
          {a.gelombang.map((g, i) => (
            <section key={i} className="card space-y-3 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <Kecil label="Nama">
                  <input value={g.nama} onChange={(e) => ubah((s) => void (s.gelombang[i].nama = e.target.value))} className={inputSm} />
                </Kecil>
                <Kecil label="Mulai">
                  <input type="date" value={g.mulai} onChange={(e) => ubah((s) => void (s.gelombang[i].mulai = e.target.value))} className={inputSm} />
                </Kecil>
                <Kecil label="Selesai">
                  <input type="date" value={g.selesai} onChange={(e) => ubah((s) => void (s.gelombang[i].selesai = e.target.value))} className={inputSm} />
                </Kecil>
                <Hapus nama={g.nama} onClick={() => ubah((s) => void s.gelombang.splice(i, 1))} />
              </div>
              <Tabel>
                <thead>
                  <tr>
                    <th className={`${kep} text-left`}>Jenjang</th>
                    <th className={kep}>Potongan bila tunai</th>
                    <th className={kep}>Potongan bila dicicil</th>
                  </tr>
                </thead>
                <tbody>
                  {PMB.map((x) => (
                    <tr key={x}>
                      <td className={`${k} px-2 font-medium whitespace-nowrap`}>{NAMA_KATEGORI[x]}</td>
                      {(["tunai", "cicil"] as const).map((c) => (
                        <td key={c} className={k}>
                          <InputPotongan label={`${g.nama} ${NAMA_KATEGORI[x]} ${c}`} p={g.potongan[x][c]} onUbah={(p) => ubah((s) => void (s.gelombang[i].potongan[x][c] = p))} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </Tabel>
            </section>
          ))}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={a.gelombang.length >= 8}
              onClick={() =>
                ubah((s) => {
                  const nol = { tunai: { tipe: "rp", nilai: 0 }, cicil: { tipe: "rp", nilai: 0 } } as const;
                  s.gelombang.push({ nama: `Gelombang ${s.gelombang.length + 1}`, mulai: "", selesai: "", potongan: Object.fromEntries(KATEGORI.map((x) => [x, structuredClone(nol)])) as Aturan["gelombang"][number]["potongan"] });
                })
              }
              className={btnGhost}
            >
              <Plus className="size-4" /> Tambah gelombang
            </button>
            <label className="flex items-center gap-2 text-sm">
              Bila kuota penuh, potongan persen maksimal
              <InputRp nilai={a.kuotaPenuhPersen} onUbah={(v) => ubah((s) => void (s.kuotaPenuhPersen = Math.min(100, v)))} className={`${inputSm} w-16`} />%
            </label>
          </div>
        </div>
      )}

      {tab === "Keringanan & cicilan" && (
        <div className="space-y-4">
          <p className="text-sm text-muted">Keringanan menggantikan potongan gelombang, tidak digabung. Centang pos yang dibebaskan.</p>
          {a.keringanan.map((r, i) => (
            <section key={r.kode} className="card space-y-3 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <Kecil label="Nama">
                  <input value={r.nama} onChange={(e) => ubah((s) => void (s.keringanan[i].nama = e.target.value))} className={`${inputSm} w-64`} />
                </Kecil>
                <Kecil label="Diskon bila lunas (%)">
                  <InputRp nilai={r.persenTunai} onUbah={(v) => ubah((s) => void (s.keringanan[i].persenTunai = Math.min(100, v)))} className={`${inputSm} w-24`} />
                </Kecil>
                <Hapus nama={r.nama} onClick={() => ubah((s) => void s.keringanan.splice(i, 1))} />
              </div>
              <CentangPos nama={r.nama} pilih={r.bebas} onUbah={(v) => ubah((s) => void (s.keringanan[i].bebas = v))} />
              <Kecil label="Catatan di dokumen">
                <input value={r.catatan} maxLength={400} onChange={(e) => ubah((s) => void (s.keringanan[i].catatan = e.target.value))} className={`${inputSm} w-full`} />
              </Kecil>
            </section>
          ))}
          <button type="button" disabled={a.keringanan.length >= 20} onClick={() => ubah((s) => void s.keringanan.push({ kode: `K${Date.now().toString(36).toUpperCase()}`, nama: "Keringanan baru", bebas: [], persenTunai: 0, catatan: "" }))} className={btnGhost}>
            <Plus className="size-4" /> Tambah keringanan
          </button>
          <section className="card space-y-3 p-4">
            <h2 className="font-semibold">Urutan pelunasan cicilan</h2>
            <p className="text-sm text-muted">Uang cicilan dibagi ke pos di cicilan 1 dulu, lalu cicilan 2. Formulir selalu paling awal.</p>
            {a.cicilan.tahap.map((t, i) => (
              <div key={i}>
                <p className="mb-1 text-sm font-medium">Cicilan {i + 1}</p>
                <CentangPos nama={`cicilan ${i + 1}`} pilih={t} onUbah={(v) => ubah((s) => void (s.cicilan.tahap = s.cicilan.tahap.map((x, j) => (j === i ? v : x.filter((p) => !v.includes(p))))))} />
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === "Isi dokumen" && (
        <>
          <p className="mb-3 text-sm text-muted">
            Ketik langsung di lembar. Awali baris dengan tanda - untuk poin. <code>{"{{tahun}}"}</code>, <code>{"{{tahun_lalu}}"}</code>, dan <code>{"{{tahun_awal}}"}</code> otomatis menjadi tahun ajaran, jadi tidak perlu diganti saat disalin. Angka tarif diubah di tab Tarif.
          </p>
          <Kertas>
            <Sub>Penerimaan Murid Baru, Tahun Ajaran {isiPenanda("{{tahun}}", tahun)}</Sub>
            <Baris label="Penanggung jawab" v={d.penanggungJawab} on={(v) => setD({ ...d, penanggungJawab: v })} />
            <Baris label="Kesekretariatan dan bendahara" v={d.sekretariat} on={(v) => setD({ ...d, sekretariat: v })} />
            <Baris label="Tempat dan tanggal surat" v={d.tanggalSurat} on={(v) => setD({ ...d, tanggalSurat: v })} />
            <Teks judul="Peraturan pelaksana" v={d.peraturan} on={(v) => setD({ ...d, peraturan: v })} />
            {PMB.map((x) => (
              <Teks key={x} judul={`Syarat pendaftaran ${NAMA_KATEGORI[x]}`} v={a.kategori[x].syarat} on={(v) => ubah((s) => void (s.kategori[x as Kategori].syarat = v))} />
            ))}
            <Teks judul="Surat daftar ulang TK ([RINCIAN] = tempat tabel biaya)" v={d.suratTk} on={(v) => setD({ ...d, suratTk: v })} />
            <Teks judul="Surat daftar ulang KB" v={d.suratKb} on={(v) => setD({ ...d, suratKb: v })} />
            <Teks judul="Surat daftar ulang Toddler" v={d.suratToddler} on={(v) => setD({ ...d, suratToddler: v })} />
            <Teks judul="Tambahan sistem pembayaran" v={d.sistemTambahan} on={(v) => setD({ ...d, sistemTambahan: v })} />
            <Teks judul="Pengantar keringanan" v={d.keringanan} on={(v) => setD({ ...d, keringanan: v })} />
            <Teks judul="Seragam" v={d.seragam} on={(v) => setD({ ...d, seragam: v })} />
            <Teks judul="Paket buku" v={d.paket} on={(v) => setD({ ...d, paket: v })} />
            <Teks judul="Teks tambahan di akhir" v={d.tambahan} on={(v) => setD({ ...d, tambahan: v })} />
          </Kertas>
        </>
      )}

      {tab === "Pratinjau & unduh" && <PratinjauDokumen tahun={tahun} a={a} d={d} kop={kop} berubah={berubah} />}

      {(berubah || error) && (
        <div className="sticky bottom-3 z-20 mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-lg">
          <span className="text-sm font-medium">Ada perubahan yang belum disimpan</span>
          <Galat>{error}</Galat>
          <button
            type="button"
            className={`${btnGhost} ml-auto`}
            onClick={() => {
              const [x, y] = JSON.parse(simpanan);
              setA(x);
              setD(y);
            }}
          >
            Batalkan
          </button>
          <button type="button" disabled={pending} onClick={() => jalan(() => simpanTahun(tahun, a, d), () => setSimpanan(kini))} className={btnPrimary}>
            {pending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      )}
    </>
  );
}

const Tabel = ({ judul, ket, children }: { judul?: string; ket?: string; children: React.ReactNode }) => (
  <section>
    {judul && <h2 className="font-semibold">{judul}</h2>}
    {ket && <p className="text-sm text-muted">{ket}</p>}
    <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  </section>
);
const Kecil = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex flex-col gap-1 text-sm font-medium">
    {label}
    {children}
  </label>
);
const Hapus = ({ nama, onClick }: { nama: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label={`Hapus ${nama}`} className="grid size-10 place-items-center rounded-xl text-muted hover:text-red-600 dark:hover:text-red-300">
    <Trash2 className="size-4" />
  </button>
);
function CentangPos({ nama, pilih, onUbah }: { nama: string; pilih: Pos[]; onUbah: (p: Pos[]) => void }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {POS.map((p) => (
        <label key={p} className="flex min-h-9 items-center gap-1.5 text-sm">
          <input type="checkbox" aria-label={`${NAMA_POS[p]} untuk ${nama}`} checked={pilih.includes(p)} onChange={(e) => onUbah(POS.filter((x) => (x === p ? e.target.checked : pilih.includes(x))))} className="size-[18px] accent-[var(--brand)]" />
          {NAMA_POS[p]}
        </label>
      ))}
    </div>
  );
}
function InputPotongan({ label, p, onUbah }: { label: string; p: Potongan; onUbah: (p: Potongan) => void }) {
  return (
    <div className="flex">
      <InputRp aria-label={`Potongan ${label}`} nilai={p.nilai} kosong="Tidak ada" onUbah={(v) => onUbah({ ...p, nilai: p.tipe === "persen" ? Math.min(100, v) : v })} className={sel} />
      <select aria-label={`Satuan ${label}`} value={p.tipe} onChange={(e) => onUbah({ tipe: e.target.value as Potongan["tipe"], nilai: 0 })} className="h-10 border-l border-line bg-surface px-2 text-sm">
        <option value="rp">Rp</option>
        <option value="persen">%</option>
      </select>
    </div>
  );
}

/* Lembar kertas selalu putih, seperti Word, walau tema gelap. */
const Kertas = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-[800px] space-y-4 rounded-sm bg-white px-5 py-8 text-[15px] leading-relaxed text-neutral-900 shadow-md ring-1 ring-black/10 [color-scheme:light] sm:px-14 sm:py-12">{children}</div>;
const Sub = ({ children }: { children: React.ReactNode }) => <h2 className="text-center text-lg font-bold">{children}</h2>;
const isianKertas = "w-full rounded border border-transparent bg-transparent px-1.5 py-0.5 outline-none hover:border-neutral-300 focus:border-neutral-400 focus:bg-neutral-50";
const Baris = ({ label, v, on }: { label: string; v: string; on: (v: string) => void }) => (
  <label className="flex flex-wrap items-center gap-x-2">
    <span className="font-semibold">{label}:</span>
    <input value={v} maxLength={200} onChange={(e) => on(e.target.value)} placeholder="ketik di sini" className={`${isianKertas} min-w-40 flex-1`} />
  </label>
);
function Teks({ judul, v, on }: { judul: string; v: string; on: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [v]);
  return (
    <label className="block">
      <span className="font-bold">{judul}</span>
      <textarea ref={ref} value={v} maxLength={6000} rows={2} onChange={(e) => on(e.target.value)} placeholder="ketik di sini" className={`${isianKertas} mt-1 block resize-none overflow-hidden`} />
    </label>
  );
}

function PratinjauDokumen({ tahun, a, d, kop, berubah }: { tahun: string; a: Aturan; d: Dokumen; kop: Kop; berubah: boolean }) {
  const [bagian, setBagian] = useState<Bagian>("semua");
  const halaman = useMemo(() => {
    const out: Blok[][] = [[]];
    let blok: Blok[] = [];
    try {
      blok = susunDokumen(tahun, a, d, bagian);
    } catch {
      blok = [{ t: "p", teks: "Lengkapi tanggal gelombang dulu untuk melihat pratinjau." }];
    }
    for (const b of blok) {
      if (b.t === "halaman") out.push([]);
      else out[out.length - 1].push(b);
    }
    return out.filter((h) => h.length);
  }, [tahun, a, d, bagian]);
  const url = (f: string) => `/api/keuangan/docs/${tahun}?format=${f}&bagian=${bagian}`;
  const mati = berubah ? "pointer-events-none opacity-50" : "";
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select aria-label="Bagian dokumen" value={bagian} onChange={(e) => setBagian(e.target.value as Bagian)} className={inputSm}>
          {Object.entries(BAGIAN).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <a href={url("pdf")} target="_blank" rel="noreferrer" aria-disabled={berubah} tabIndex={berubah ? -1 : 0} className={`${btnPrimary} ${mati}`}>
          <FileDown className="size-4" /> Unduh PDF
        </a>
        <a href={url("docx")} aria-disabled={berubah} tabIndex={berubah ? -1 : 0} className={`${btnGhost} ${mati}`}>
          <FileDown className="size-4" /> Unduh Word
        </a>
        {berubah && <span className="text-sm text-muted">Simpan dulu sebelum mengunduh.</span>}
        <Link href="/admin/keuangan/kop" className="ml-auto text-sm font-semibold text-brand-700">
          Atur kop surat
        </Link>
      </div>
      <div className="space-y-6">
        {halaman.map((h, i) => (
          <Kertas key={i}>
            {kop.tampil && <KopSurat kop={kop} />}
            {h.map((b, j) => (
              <BlokWeb key={j} b={b} />
            ))}
          </Kertas>
        ))}
      </div>
    </>
  );
}

function BlokWeb({ b }: { b: Blok }) {
  if (b.t === "judul")
    return (
      <div className="text-center text-lg font-bold">
        {b.baris.map((x) => (
          <p key={x}>{x}</p>
        ))}
      </div>
    );
  if (b.t === "sub") return <p className="font-bold">{b.teks}</p>;
  if (b.t === "p") return <p>{b.teks}</p>;
  if (b.t === "li") return <p className="!mt-1 pl-5 -indent-3">- {b.teks}</p>;
  if (b.t === "rincian") {
    const t = totalRincian(b.baris);
    return (
      <div className="max-w-md sm:ml-6">
        {b.baris.map(([x, v], i) => (
          <p key={x} className="flex justify-between gap-4">
            <span>
              {i + 1}. {x}
            </span>
            <span className="whitespace-nowrap tabular-nums">Rp {v.toLocaleString("id-ID")}</span>
          </p>
        ))}
        <p className="mt-1 flex justify-between border-t border-black pt-1 font-bold">
          <span>Jumlah</span>
          <span className="tabular-nums">{t.teks}</span>
        </p>
        <p>( {t.terbilang} )</p>
      </div>
    );
  }
  if (b.t === "tabel")
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {[b.kepala, ...b.baris].map((r, i) => (
              <tr key={i} className={i ? "" : "bg-neutral-100 font-bold"}>
                {r.map((c, j) => (
                  <td key={j} className="border border-neutral-500 px-2 py-1" style={{ width: `${b.lebar[j]}%` }}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (b.t === "ttd")
    return (
      <div className="flex justify-between gap-4 pt-4">
        {[b.kiri, b.kanan].map((x, i) => (
          <div key={i}>
            {x.map((y) => (
              <p key={y}>{y}</p>
            ))}
            {x.length > 0 && <p className="mt-14">( .............................. )</p>}
          </div>
        ))}
      </div>
    );
  if (b.t === "potong") return <p className="border-t border-dashed border-neutral-500 text-center text-xs">potong di sini dan dikumpulkan</p>;
  return null;
}
