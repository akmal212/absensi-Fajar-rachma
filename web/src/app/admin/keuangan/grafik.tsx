"use client";
import { useState } from "react";
import { rupiah } from "@/lib/time";

export type Titik = { label: string; panjang: string; masuk: number; keluar: number };

const singkat = (n: number) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)} M` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)} jt` : n >= 1e3 ? `${Math.round(n / 1e3)} rb` : String(n)).replace(".", ",");
function skala(maks: number) {
  if (maks <= 0) return { atas: 1, langkah: [0] };
  const kasar = maks / 4;
  const p = 10 ** Math.floor(Math.log10(kasar));
  const l = [1, 2, 2.5, 5, 10].find((x) => x * p >= kasar)! * p;
  const n = Math.ceil(maks / l);
  return { atas: n * l, langkah: Array.from({ length: n + 1 }, (_, i) => i * l) };
}

/** Batang berpasangan masuk vs keluar. Warna sudah divalidasi untuk buta warna di tema terang dan gelap. */
export function GrafikBatang({ judul, data, catatan }: { judul: string; data: Titik[]; catatan?: string }) {
  const [aktif, setAktif] = useState<number | null>(null);
  const [tabel, setTabel] = useState(false);
  const T = 190;
  const { atas, langkah } = skala(Math.max(0, ...data.flatMap((d) => [d.masuk, d.keluar])));
  const t = aktif === null ? null : data[aktif];
  return (
    <section className="card p-4 [--keluar:#eb6834] [--masuk:#2a78d6] dark:[--keluar:#d95926] dark:[--masuk:#3987e5]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{judul}</h2>
        <button type="button" onClick={() => setTabel(!tabel)} className="text-sm font-medium text-brand-700">
          {tabel ? "Lihat grafik" : "Lihat tabel"}
        </button>
      </div>
      {!data.length ? (
        <p className="py-10 text-center text-sm text-muted">Belum ada transaksi.</p>
      ) : tabel ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-1.5">Periode</th>
                <th className="text-right">Masuk</th>
                <th className="text-right">Keluar</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.panjang} className="border-t border-line">
                  <td className="py-1.5">{d.panjang}</td>
                  <td className="text-right tabular-nums">{rupiah(d.masuk)}</td>
                  <td className="text-right tabular-nums">{rupiah(d.keluar)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="mb-2 flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-live="polite">
            <span className="inline-flex items-center gap-1.5">
              <i className="size-2.5 rounded-sm bg-(--masuk)" /> Masuk{t && <b className="tabular-nums">{rupiah(t.masuk)}</b>}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="size-2.5 rounded-sm bg-(--keluar)" /> Keluar{t && <b className="tabular-nums">{rupiah(t.keluar)}</b>}
            </span>
            <span className="text-muted">{t ? t.panjang : "Sentuh batang untuk melihat nominal"}</span>
          </div>
          <div className="flex">
            <div className="relative w-12 shrink-0 text-right text-[11px] text-muted" style={{ height: T }} aria-hidden>
              {langkah.map((l) => (
                <span key={l} className="absolute right-2 translate-y-1/2 tabular-nums" style={{ bottom: `${(l / atas) * 100}%` }}>
                  {singkat(l)}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1 overflow-x-auto pt-2">
              <div style={{ minWidth: data.length * 38 }}>
                <div className="relative -mt-2 flex" style={{ height: T }} onMouseLeave={() => setAktif(null)}>
                  {langkah.map((l) => (
                    <span key={l} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(l / atas) * 100}%` }} aria-hidden />
                  ))}
                  {data.map((d, i) => (
                    <button
                      key={d.panjang}
                      type="button"
                      onMouseEnter={() => setAktif(i)}
                      onFocus={() => setAktif(i)}
                      onClick={() => setAktif(i)}
                      aria-label={`${d.panjang}: masuk ${rupiah(d.masuk)}, keluar ${rupiah(d.keluar)}`}
                      className={`relative flex h-full flex-1 items-end justify-center gap-0.5 rounded-t-md px-1 ${aktif === i ? "bg-surface-2/70" : ""}`}
                    >
                      <span className="w-full max-w-5 rounded-t bg-(--masuk)" style={{ height: `${(d.masuk / atas) * 100}%` }} />
                      <span className="w-full max-w-5 rounded-t bg-(--keluar)" style={{ height: `${(d.keluar / atas) * 100}%` }} />
                    </button>
                  ))}
                </div>
                <div className="flex text-[11px] text-muted" aria-hidden>
                  {data.map((d) => (
                    <span key={d.panjang} className="flex-1 pt-1.5 text-center whitespace-nowrap">
                      {d.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {catatan && <p className="mt-3 text-xs text-muted">{catatan}</p>}
    </section>
  );
}
