import { adaKop, barisKop, ukuranLogo, urlLogo, type Kop } from "@/lib/pmb/kop";

/** Tampilan kop di lembar putih (pratinjau dokumen dan tab Kop Surat). Ukuran huruf mengikuti lebar lembar, dengan batas bawah untuk HP. */
export function KopSurat({ kop, logo }: { kop: Kop; logo?: string }) {
  const { lebar } = ukuranLogo(kop);
  const gambar = logo ?? urlLogo(kop);
  // Lebar isi A4 sekitar 17 cm, jadi logo dinyatakan sebagai persen supaya tetap proporsional di HP.
  const persen = `${(lebar / 17) * 100}%`;
  if (!adaKop(kop) && !logo) return null;
  return (
    <div className="[container-type:inline-size]" style={{ color: kop.warna }}>
      <div className="flex items-center gap-[2cqw]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {gambar && <img src={gambar} alt="Logo kop" className="shrink-0 object-contain" style={{ width: persen, aspectRatio: kop.rasio }} />}
        <div className="min-w-0 flex-1 text-center font-[Arial,sans-serif] font-bold leading-snug">
          {kop.nama && <p className="font-['Times_New_Roman',serif] text-[max(14px,3.3cqw)]">{kop.nama}</p>}
          {kop.sub && <p className="text-[max(11px,2.3cqw)] whitespace-pre-wrap">{kop.sub}</p>}
          {barisKop(kop).map((x, i) => (
            <p key={i} className="text-[max(9px,1.65cqw)] whitespace-pre-wrap">
              {x}
            </p>
          ))}
        </div>
        {gambar && <div className="shrink-0" style={{ width: persen }} />}
      </div>
      <div className="mt-2 border-t-[3px]" style={{ borderColor: kop.warna }} />
      <div className="mt-px border-t" style={{ borderColor: kop.warna }} />
    </div>
  );
}
