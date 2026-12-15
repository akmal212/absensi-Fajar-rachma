import { CalendarCheck, Clock, Fingerprint, MapPin } from "lucide-react";

/** Ornamen dekoratif halaman login. Murni visual, mengikuti warna brand, dimatikan di mode hemat. */
export function HeroOrnaments() {
  return (
    <div aria-hidden className="lite-hide pointer-events-none absolute inset-0 overflow-hidden rounded-b-[2.5rem]">
      <div className="dot-grid absolute inset-0 opacity-25 [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)]" />
      <div className="absolute -top-16 -right-12 size-56 rounded-full bg-white/10" />
      <div className="absolute top-24 -left-10 size-32 rounded-full bg-white/10" />
      <div className="absolute -bottom-10 right-1/3 size-40 rounded-full border-[18px] border-white/10" />
      <Fingerprint className="float absolute top-8 right-[12%] size-20 text-white/15" strokeWidth={1.25} />
      <MapPin className="float float-2 absolute bottom-16 left-[10%] size-14 text-white/15" strokeWidth={1.25} />
      <Clock className="float float-3 absolute top-1/2 right-[28%] size-12 text-white/10" strokeWidth={1.25} />
      <CalendarCheck className="float float-2 absolute top-6 left-[30%] size-12 text-white/10" strokeWidth={1.25} />
    </div>
  );
}

/** Gambar latar login unggahan admin/yayasan. Diberi lapisan warna brand agar teks tetap terbaca; dimatikan di mode hemat. */
export function LoginPhoto({ src }: { src: string }) {
  return (
    <div aria-hidden className="lite-hide pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--brand-deep)]/60 via-black/25 to-black/45" />
    </div>
  );
}

/** Latar area form: titik halus + blob brand supaya layar lebar tidak kosong. */
export function PageBackdrop() {
  return (
    <div aria-hidden className="lite-hide pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="dot-grid absolute inset-0 text-brand opacity-[0.12] [mask-image:linear-gradient(to_bottom,transparent,black_35%)]" />
      <div className="absolute -left-24 bottom-10 size-72 rounded-full bg-brand/15 blur-3xl" />
      <div className="absolute -right-24 top-1/3 size-72 rounded-full bg-brand/10 blur-3xl" />
    </div>
  );
}
