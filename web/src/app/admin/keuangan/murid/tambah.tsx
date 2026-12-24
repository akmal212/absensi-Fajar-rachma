"use client";
import { useMemo, useState } from "react";
import { UserPlus } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { Field, inputCls } from "@/components/ui/form";
import { ASAL_KATEGORI, geserTahun, hitungTagihan, KATEGORI, labelTahun, NAMA_KATEGORI, NAMA_POS, POS, type Aturan, type Kategori } from "@/lib/pmb/aturan";
import { rupiah } from "@/lib/time";
import { tambahMurid } from "../actions";
import { Galat, useAksi } from "../bantu";

type Lalu = { id: string; nama: string; kategori: Kategori };

export function TambahMurid({ tahun, aturan, lalu, hariIni }: { tahun: string; aturan: Aturan; lalu: Lalu[]; hariIni: string }) {
  const [open, setOpen] = useState(false);
  const [kategori, setKategori] = useState<Kategori>("TK_BARU");
  const [tanggal, setTanggal] = useState(hariIni);
  const [cara, setCara] = useState<"tunai" | "cicil">("tunai");
  const [kuotaPenuh, setKuotaPenuh] = useState(false);
  const [keringanan, setKeringanan] = useState("");
  const [teks, setTeks] = useState("");
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [lunas, setLunas] = useState(false);
  const [metode, setMetode] = useState<"Tunai" | "Transfer">("Tunai");
  const { pending, error, jalan, setError } = useAksi();

  const calon = useMemo(() => lalu.filter((m) => ASAL_KATEGORI[kategori]?.includes(m.kategori)), [lalu, kategori]);
  // Tempelan dari Excel/WA: buang nomor urut di depan dan kolom lain setelah tab.
  const nama = teks
    .split("\n")
    .map((x) => x.replace(/^\s*(\d+\s*[.)\t]|[-•*])\s*/, "").split("\t")[0].trim())
    .filter(Boolean);
  const murid = [...calon.filter((m) => pilih.has(m.id)).map((m) => ({ nama: m.nama, asal_id: m.id })), ...nama.map((n) => ({ nama: n, asal_id: "" }))];
  const h = tanggal ? hitungTagihan(aturan, { kategori, tanggal, cara, kuotaPenuh, keringanan }) : null;
  const persen = aturan.gelombang.find((g) => tanggal >= g.mulai && tanggal <= g.selesai)?.potongan[kategori][cara].tipe === "persen";

  const tutup = () => {
    setOpen(false);
    setTeks("");
    setPilih(new Set());
    // Jangan terbawa ke kelompok berikutnya: murid cicilan bisa tercatat lunas.
    setLunas(false);
    setKeringanan("");
    setKuotaPenuh(false);
    setError("");
  };
  const segmen = (aktif: boolean) => `h-11 flex-1 rounded-lg text-sm font-semibold ${aktif ? "bg-surface shadow-xs" : "text-muted"}`;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
        <UserPlus className="size-4" /> Tambah murid
      </button>
      <Modal open={open} onClose={tutup} title={`Tambah murid ${labelTahun(tahun)}`} wide>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            jalan(() => tambahMurid({ tahun, kategori, tanggal, cara, kuotaPenuh, keringanan, murid, lunas, metode }), tutup);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Kategori">
              <select
                value={kategori}
                onChange={(e) => {
                  setKategori(e.target.value as Kategori);
                  setPilih(new Set());
                }}
                className={inputCls}
              >
                {KATEGORI.map((k) => (
                  <option key={k} value={k}>
                    {NAMA_KATEGORI[k]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tanggal daftar">
              <input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={inputCls} />
            </Field>
            <div>
              <span className="text-sm font-medium">Cara bayar</span>
              <div className="mt-1.5 flex gap-1 rounded-xl bg-surface-2 p-1">
                {(["tunai", "cicil"] as const).map((c) => (
                  <button key={c} type="button" aria-pressed={cara === c} onClick={() => setCara(c)} className={segmen(cara === c)}>
                    {c === "tunai" ? "Tunai" : "Dicicil"}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Keringanan">
              <select value={keringanan} onChange={(e) => setKeringanan(e.target.value)} className={inputCls}>
                <option value="">Tidak ada</option>
                {aturan.keringanan.map((k) => (
                  <option key={k.kode} value={k.kode}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {persen && !keringanan && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={kuotaPenuh} onChange={(e) => setKuotaPenuh(e.target.checked)} className="size-[18px] accent-[var(--brand)]" />
              Kuota sudah penuh (diskon hanya {aturan.kuotaPenuhPersen}%)
            </label>
          )}

          {calon.length > 0 && (
            <fieldset>
              <legend className="mb-1.5 flex w-full items-center justify-between text-sm font-medium">
                <span>Dari tahun {labelTahun(geserTahun(tahun, -1))} (centang yang lanjut)</span>
                <button type="button" className="font-semibold text-brand-700" onClick={() => setPilih(pilih.size === calon.length ? new Set() : new Set(calon.map((c) => c.id)))}>
                  {pilih.size === calon.length ? "Kosongkan" : "Pilih semua"}
                </button>
              </legend>
              <div className="grid max-h-52 grid-cols-1 overflow-y-auto rounded-xl border border-line p-1 sm:grid-cols-2">
                {calon.map((m) => (
                  <label key={m.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-brand-50">
                    <input
                      type="checkbox"
                      checked={pilih.has(m.id)}
                      onChange={() => {
                        const n = new Set(pilih);
                        if (!n.delete(m.id)) n.add(m.id);
                        setPilih(n);
                      }}
                      className="size-[18px] accent-[var(--brand)]"
                    />
                    {m.nama}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <Field label={calon.length ? "Nama lain yang belum ada di atas" : "Nama anak"} hint="Satu nama per baris. Bisa menempel daftar nama dari Excel atau WA.">
            <textarea rows={calon.length ? 2 : 5} value={teks} onChange={(e) => setTeks(e.target.value)} className={`${inputCls} h-auto py-3`} placeholder={"Nama anak pertama\nNama anak kedua"} />
          </Field>

          {h && (
            <div className="rounded-xl bg-surface-2 p-3 text-sm">
              <div className="flex justify-between font-semibold">
                <span>Tagihan per anak</span>
                <span className="tabular-nums">{rupiah(h.total)}</span>
              </div>
              <ul className="mt-1 text-muted">
                {h.penjelasan.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">
                {POS.filter((p) => h.nominal[p])
                  .map((p) => `${NAMA_POS[p]} ${h.nominal[p].toLocaleString("id-ID")}`)
                  .join(" · ")}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={lunas} onChange={(e) => setLunas(e.target.checked)} className="size-[18px] accent-[var(--brand)]" />
              Sudah dibayar lunas pada tanggal daftar
            </label>
            {lunas && (
              <select aria-label="Metode bayar" value={metode} onChange={(e) => setMetode(e.target.value as "Tunai")} className="h-10 rounded-xl border border-line bg-surface px-3">
                <option>Tunai</option>
                <option>Transfer</option>
              </select>
            )}
          </div>
          <Galat>{error}</Galat>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={tutup} className={btnGhost}>
              Batal
            </button>
            <button disabled={pending || !murid.length} className={btnPrimary}>
              {pending ? "Menyimpan…" : `Simpan ${murid.length || ""} murid`}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
