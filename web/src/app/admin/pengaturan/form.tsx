"use client";
import dynamic from "next/dynamic";
import { startTransition, useActionState, useState } from "react";
import { LocateFixed } from "lucide-react";
import { btnGhost } from "@/components/admin/ui";
import { Field, FormMsg, inputCls, SubmitBtn } from "@/components/ui/form";
import { compressImage } from "@/lib/image";
import { gantiLatarLogin, gantiLogo, resetLatarLogin, resetLogo, simpanPengaturan } from "./actions";

const SchoolMap = dynamic(() => import("@/components/map/school-map"), { ssr: false, loading: () => <div className="h-[340px] animate-pulse rounded-2xl bg-brand-50" /> });

type S = {
  nama_sekolah: string; warna_utama: string; lat: number; lng: number; radius_meter: number; batas_akurasi_gps: number;
  di_luar_radius: string; jam_masuk: string; toleransi_telat_menit: number; jam_pulang: string; hari_kerja: number[];
};
const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function PengaturanForm({ s }: { s: S }) {
  const [state, action, pending] = useActionState(simpanPengaturan, null);
  const [pos, setPos] = useState({ lat: s.lat, lng: s.lng });
  const [radius, setRadius] = useState(s.radius_meter);
  const [color, setColor] = useState(s.warna_utama);

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-2">
      <div className="space-y-6">
        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Identitas</h2>
          <Field label="Nama sekolah / instansi">
            <input name="nama_sekolah" defaultValue={s.nama_sekolah} required className={inputCls} />
          </Field>
          <Field label="Warna utama" hint="Dipakai di seluruh aplikasi (guru & admin).">
            <div className="flex items-center gap-3">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-12 w-16 cursor-pointer rounded-xl border border-line bg-surface p-1" aria-label="Pilih warna" />
              <input name="warna_utama" value={color} onChange={(e) => setColor(e.target.value)} className={`${inputCls} font-mono`} />
            </div>
          </Field>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Jam kerja</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jam masuk">
              <input type="time" name="jam_masuk" defaultValue={s.jam_masuk} required className={inputCls} />
            </Field>
            <Field label="Jam pulang">
              <input type="time" name="jam_pulang" defaultValue={s.jam_pulang} required className={inputCls} />
            </Field>
            <Field label="Toleransi telat (menit)" hint="Lewat dari jam masuk + toleransi = Telat">
              <input type="number" name="toleransi_telat_menit" defaultValue={s.toleransi_telat_menit} min={0} className={inputCls} />
            </Field>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Hari kerja</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {HARI.map((h, i) => (
                <label key={h} className="has-[:checked]:border-brand has-[:checked]:bg-brand-50 has-[:checked]:text-brand-700 flex h-10 cursor-pointer items-center rounded-xl border border-line px-3 text-sm font-medium">
                  <input type="checkbox" name="hari" value={i + 1} defaultChecked={s.hari_kerja.includes(i + 1)} className="sr-only" />
                  {h}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">Aturan lokasi</h2>
          <Field label={`Radius area sekolah: ${radius} m`} hint="Tidak perlu pas: akurasi GPS HP otomatis ikut ditoleransi.">
            <input type="range" name="radius_meter" min={20} max={1000} step={10} value={radius} onChange={(e) => setRadius(+e.target.value)} className="w-full accent-[var(--brand)]" />
          </Field>
          <Field label="Batas akurasi GPS (meter)" hint="Sinyal GPS lebih buruk dari ini ditolak.">
            <input type="number" name="batas_akurasi_gps" defaultValue={s.batas_akurasi_gps} min={20} className={inputCls} />
          </Field>
          <Field label="Jika absen di luar radius">
            <select name="di_luar_radius" defaultValue={s.di_luar_radius} className={inputCls}>
              <option value="tolak">Tolak absen</option>
              <option value="review">Terima, tandai &quot;Perlu Review&quot;</option>
            </select>
          </Field>
        </section>
      </div>

      <section className="card h-fit space-y-3 p-5 xl:sticky xl:top-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Titik sekolah</h2>
          <button
            type="button"
            className={btnGhost}
            onClick={() =>
              navigator.geolocation?.getCurrentPosition((p) => setPos({ lat: +p.coords.latitude.toFixed(7), lng: +p.coords.longitude.toFixed(7) }), () => alert("Lokasi tidak bisa diambil."), { enableHighAccuracy: true })
            }
          >
            <LocateFixed className="size-4" /> Pakai lokasiku
          </button>
        </div>
        <p className="text-sm text-muted">Klik peta untuk memindahkan titik. Lingkaran hijau = area absen yang diizinkan.</p>
        <SchoolMap school={{ ...pos, radius }} height={340} onPick={(lat, lng) => setPos({ lat, lng })} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitude">
            <input name="lat" value={pos.lat} onChange={(e) => setPos({ ...pos, lat: +e.target.value })} className={inputCls} />
          </Field>
          <Field label="Longitude">
            <input name="lng" value={pos.lng} onChange={(e) => setPos({ ...pos, lng: +e.target.value })} className={inputCls} />
          </Field>
        </div>
        <FormMsg state={state} />
        <SubmitBtn pending={pending}>Simpan pengaturan</SubmitBtn>
      </section>
    </form>
  );
}

export function LogoForm({ logo }: { logo: string }) {
  const [state, action, pending] = useActionState(gantiLogo, null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section className="card mb-6 flex flex-wrap items-center gap-5 p-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="Logo saat ini" className="size-20 rounded-2xl border border-line bg-white object-contain p-1" />
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Logo</h2>
        <p className="text-sm text-muted">PNG/JPG persegi, otomatis dikecilkan.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className={`${btnGhost} cursor-pointer`}>
            {pending ? "Mengunggah…" : "Ganti logo"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={pending}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const small = await compressImage(f, 512, 0.85);
                const fd = new FormData();
                fd.set("logo", small, "logo.jpg");
                startTransition(() => action(fd));
              }}
            />
          </label>
          <button type="button" className={btnGhost} onClick={async () => setMsg((await resetLogo())?.ok ?? null)}>
            Pakai logo bawaan
          </button>
        </div>
        <div className="mt-2">
          <FormMsg state={state ?? (msg ? { ok: msg } : null)} />
        </div>
      </div>
    </section>
  );
}

export function LatarLoginForm({ bg }: { bg: string | null }) {
  const [state, action, pending] = useActionState(gantiLatarLogin, null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section className="card mb-6 flex flex-wrap items-center gap-5 p-5">
      {bg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bg} alt="Latar login saat ini" className="h-20 w-32 rounded-2xl border border-line object-cover" />
      ) : (
        <div className="grid h-20 w-32 place-items-center rounded-2xl border border-dashed border-line text-xs text-muted">Belum ada</div>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Gambar latar halaman login</h2>
        <p className="text-sm text-muted">PNG/JPG, disarankan landscape atau potret yang tidak terlalu ramai. Otomatis dikecilkan.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className={`${btnGhost} cursor-pointer`}>
            {pending ? "Mengunggah…" : bg ? "Ganti gambar" : "Unggah gambar"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={pending}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const small = await compressImage(f, 1600, 0.8);
                const fd = new FormData();
                fd.set("bg", small, "login-bg.jpg");
                setMsg(null);
                startTransition(() => action(fd));
              }}
            />
          </label>
          {bg && (
            <button type="button" className={btnGhost} onClick={async () => setMsg((await resetLatarLogin())?.ok ?? null)}>
              Hapus gambar
            </button>
          )}
        </div>
        <div className="mt-2">
          <FormMsg state={state ?? (msg ? { ok: msg } : null)} />
        </div>
      </div>
    </section>
  );
}
