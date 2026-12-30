"use client";
import { useEffect, useState } from "react";
import { KopSurat } from "@/components/admin/kop-surat";
import { btnGhost, btnPrimary, inputSm } from "@/components/admin/ui";
import { compressLogo } from "@/lib/image";
import { KOP_BAWAAN, MAKS_BARIS_KOP, urlLogo, type Kop } from "@/lib/pmb/kop";
import { Galat, useAksi } from "../bantu";
import { simpanKop } from "./actions";

export function FormKop({ awal }: { awal: Kop }) {
  const [k, setK] = useState(awal);
  const [simpanan, setSimpanan] = useState(() => JSON.stringify(awal));
  /** Logo baru yang dipilih tetapi belum disimpan. */
  const [logo, setLogo] = useState<{ blob: Blob; url: string } | null>(null);
  const { pending, error, setError, jalan } = useAksi();
  const berubah = Boolean(logo) || JSON.stringify(k) !== simpanan;
  const ubah = (x: Partial<Kop>) => setK((s) => ({ ...s, ...x }));

  useEffect(() => () => void (logo && URL.revokeObjectURL(logo.url)), [logo]);

  const simpan = () => {
    const fd = new FormData();
    fd.set("kop", JSON.stringify(k));
    if (logo) fd.set("logo", logo.blob, "logo.png");
    jalan(
      () => simpanKop(fd),
      // Muat ulang penuh supaya ID logo baru dari server ikut terbaca.
      () => (logo ? window.location.reload() : setSimpanan(JSON.stringify(k))),
    );
  };

  return (
    <div className="space-y-5">
      <section aria-label="Pratinjau kop" className="mx-auto max-w-[800px] rounded-sm bg-white px-5 py-6 shadow-md ring-1 ring-black/10 [color-scheme:light] sm:px-14">
        {k.tampil ? <KopSurat kop={k} logo={logo?.url} /> : <p className="py-4 text-center text-sm text-neutral-500">Kop dimatikan. Dokumen dicetak tanpa kop.</p>}
      </section>

      <form
        className="card mx-auto max-w-[800px] space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          simpan();
        }}
      >
        <label className="flex min-h-10 items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={k.tampil} onChange={(e) => ubah({ tampil: e.target.checked })} className="size-[18px] accent-[var(--brand)]" />
          Tampilkan kop di dokumen PMB
        </label>

        <div className="flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo?.url ?? urlLogo(k)} alt="Logo kop saat ini" className="size-20 rounded-2xl border border-line bg-white object-contain p-1" />
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <label className={`${btnGhost} cursor-pointer`}>
                Ganti logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    try {
                      const { blob, rasio } = await compressLogo(f);
                      setError("");
                      setLogo({ blob, url: URL.createObjectURL(blob) });
                      ubah({ rasio });
                    } catch {
                      setError("Gambar tidak bisa dibaca. Pakai file PNG atau JPG.");
                    }
                  }}
                />
              </label>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  setLogo(null);
                  ubah({ logo: "", rasio: KOP_BAWAAN.rasio });
                }}
              >
                Pakai logo bawaan
              </button>
            </div>
            <label className="flex items-center gap-2 text-sm">
              Lebar logo
              <input type="range" min={1} max={3} step={0.1} value={k.lebarCm} onChange={(e) => ubah({ lebarCm: Number(e.target.value) })} className="accent-[var(--brand)]" />
              <span className="tabular-nums text-muted">{k.lebarCm.toLocaleString("id-ID")} cm</span>
            </label>
          </div>
        </div>

        <label className="block text-sm font-medium">
          Baris nama (paling besar)
          <input value={k.nama} maxLength={60} onChange={(e) => ubah({ nama: e.target.value })} className={`${inputSm} mt-1 w-full`} />
        </label>
        <label className="block text-sm font-medium">
          Baris kedua
          <input value={k.sub} maxLength={70} onChange={(e) => ubah({ sub: e.target.value })} className={`${inputSm} mt-1 w-full`} />
        </label>
        <label className="block text-sm font-medium">
          Keterangan (alamat, telepon, dll.), maksimal {MAKS_BARIS_KOP} baris
          <textarea value={k.keterangan} maxLength={500} rows={MAKS_BARIS_KOP} onChange={(e) => ubah({ keterangan: e.target.value })} className={`${inputSm} mt-1 h-auto w-full py-2`} />
        </label>
        <label className="flex items-center gap-3 text-sm font-medium">
          Warna tulisan dan garis
          <input type="color" value={k.warna} onChange={(e) => ubah({ warna: e.target.value })} className="h-10 w-16 rounded-lg border border-line bg-surface p-1" />
        </label>

        <Galat>{error}</Galat>
        <div className="flex flex-wrap justify-between gap-2">
          <button
            type="button"
            className={btnGhost}
            onClick={() => {
              setLogo(null);
              setK({ ...KOP_BAWAAN, tampil: k.tampil });
            }}
          >
            Kembalikan ke bawaan
          </button>
          <button type="submit" disabled={pending || !berubah} className={btnPrimary}>
            {pending ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}
