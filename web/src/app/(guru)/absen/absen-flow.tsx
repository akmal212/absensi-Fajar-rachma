"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, ImageUp, Loader2, LocateFixed, MapPin, NotebookPen, RefreshCcw, XCircle } from "lucide-react";
import { checkGeofence } from "@/lib/geo";
import { compressFotoAbsen } from "@/lib/image";

const SchoolMap = dynamic(() => import("@/components/map/school-map"), {
  ssr: false,
  loading: () => <div className="h-[200px] rounded-2xl bg-brand-50 animate-pulse" />,
});

type School = { lat: number; lng: number; radius: number; maxAccuracy: number; outside: "tolak" | "review" };
type Pos = { lat: number; lng: number; accuracy: number };
type Mode = "masuk" | "pulang";
type Result = { ok: true; mode: Mode; status: string; time: string; message: string } | { ok: false; message: string };

const BATAS_KIRIM_MS = 45_000;

/** fetch dengan batas waktu (AbortController, supaya jalan juga di HP lama). */
async function ambil(url: string, init: RequestInit = {}, ms = BATAS_KIRIM_MS) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: c.signal, cache: "no-store" });
    // Balasan bukan JSON (mis. halaman error 504) menjadi objek kosong.
    return { res, data: await res.json().catch(() => (res.ok ? Promise.reject(new Error("terputus")) : {})) };
  } finally {
    clearTimeout(t);
  }
}

/** Kiriman gagal atau tidak jelas: tanya server apakah absennya sudah tersimpan. */
async function pastikan(mode: Mode, alasan: string): Promise<Result> {
  try {
    const { res, data } = await ambil("/api/absen", {}, 15_000);
    if (!res.ok) throw new Error();
    if (data[mode]) return { ok: true, mode, ...data[mode], message: "Absen sudah tersimpan." };
    return { ok: false, message: `${alasan} Absen belum tercatat, coba kirim lagi (tidak akan tercatat dobel).` };
  } catch {
    return { ok: false, message: `${alasan} Belum bisa dipastikan tersimpan. Periksa Riwayat, atau coba kirim lagi (tidak akan tercatat dobel).` };
  }
}

export function AbsenFlow({ mode, school }: { mode: "masuk" | "pulang"; school: School }) {
  const router = useRouter();
  const [pos, setPos] = useState<Pos | null>(null);
  const [geoErr, setGeoErr] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [keterangan, setKeterangan] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const terkirim = useRef(false);

  // Halaman disegarkan saat layar sukses DITINGGALKAN. Kalau langsung, judulnya berubah atau tertimpa halaman baru.
  useEffect(
    () => () => {
      if (terkirim.current) router.refresh();
    },
    [router],
  );

  useEffect(() => {
    setShowMap(document.documentElement.dataset.lite !== "1");
  }, []);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) return setGeoErr("Browser tidak mendukung lokasi.");
    setLocating(true);
    setGeoErr(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) });
        setLocating(false);
      },
      (e) => {
        setLocating(false);
        setGeoErr(
          e.code === e.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser."
            : e.code === e.TIMEOUT
              ? "GPS terlalu lama merespons. Coba di tempat terbuka lalu ulangi."
              : "Lokasi tidak bisa didapat. Pastikan GPS menyala.",
        );
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 },
    );
  }, []);

  useEffect(locate, [locate]);

  const geo = pos ? checkGeofence(pos, school) : null;
  const geoReady = !!pos && !!geo && geo.accuracyOk && (geo.inside || school.outside === "review");
  const canSend = !!photo && geoReady && !sending;
  const progressPct = geoReady && photo ? 100 : geoReady || photo ? 55 : 15;

  async function submit() {
    if (!photo || !pos) return;
    if (!navigator.onLine) return setResult({ ok: false, message: "Tidak ada internet. Absen belum terkirim." });
    setSending(true);
    setResult(null);
    const fd = new FormData();
    fd.set("mode", mode);
    fd.set("lat", String(pos.lat));
    fd.set("lng", String(pos.lng));
    fd.set("accuracy", String(pos.accuracy));
    fd.set("foto", photo.blob, "foto.jpg");
    if (keterangan.trim()) fd.set("keterangan", keterangan.trim());
    let hasil: Result;
    try {
      const { res, data } = await ambil("/api/absen", { method: "POST", body: fd });
      if (res.ok) hasil = { ok: true, mode, status: data.status, time: data.time, message: data.message };
      else if (res.status >= 500) hasil = await pastikan(mode, "Server sedang bermasalah.");
      else {
        const pesan = data.error ?? "Gagal mengirim";
        // 409 = hari ini sudah tercatat (mis. kiriman sebelumnya ternyata masuk).
        const cek = res.status === 409 ? await pastikan(mode, pesan) : null;
        hasil = cek?.ok ? cek : { ok: false, message: pesan };
      }
    } catch (e) {
      hasil = await pastikan(mode, e instanceof Error && e.name === "AbortError" ? "Sinyal terlalu lambat." : "Koneksi terputus.");
    }
    terkirim.current = hasil.ok;
    setResult(hasil);
    setSending(false);
  }

  if (result?.ok) {
    return (
      <div className="card rise mx-4 mt-6 p-6 text-center">
        <div className="relative mx-auto flex size-20 items-center justify-center">
          <span aria-hidden className="lite-hide pulse-ring absolute inset-0 rounded-full bg-brand/25" />
          <CentangBerhasil />
        </div>
        <h2 className="mt-3 text-xl font-bold">{result.mode === "masuk" ? "Check in berhasil" : "Check out berhasil"}</h2>
        <p className="mt-1 text-muted">{result.message}</p>
        <p className="mt-4 text-4xl font-bold tabular-nums text-brand-700">{result.time.slice(0, 5)}</p>
        <p className="mt-1 inline-block rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">{result.status}</p>
        <div>
          <Link href="/beranda" className="pressable mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-brand px-8 font-semibold text-white shadow-sm">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 pt-4">
      {/* Progress langkah */}
      <div className="rise px-1">
        <div className="flex items-center justify-between text-xs font-medium text-muted mb-1.5">
          <span className={geoReady ? "text-brand-700 font-semibold" : ""}>1. Lokasi {geoReady ? "✓" : ""}</span>
          <span className={photo ? "text-brand-700 font-semibold" : ""}>2. Foto {photo ? "✓" : ""}</span>
          <span className={canSend ? "text-brand-700 font-semibold" : ""}>3. Kirim</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-100">
          <div
            className="h-full rounded-full bg-brand transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* LOKASI */}
      <section className="card rise rise-1 p-4" aria-labelledby="h-lokasi">
        <div className="flex items-center justify-between">
          <h2 id="h-lokasi" className="font-semibold flex items-center gap-2">
            <MapPin className="size-5 text-brand" /> 1. Lokasi
          </h2>
          <button onClick={locate} disabled={locating} className="pressable inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 disabled:opacity-50">
            <LocateFixed className={`size-3.5 ${locating ? "animate-spin" : ""}`} /> {locating ? "Mencari…" : "Perbarui"}
          </button>
        </div>

        <div className="mt-3" aria-live="polite">
          {geoErr ? (
            <p className="pop-in rounded-xl border border-red-100 bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{geoErr}</p>
          ) : !geo ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-brand-50/70 px-3 py-2.5 text-sm text-brand-700">
              <span className="relative flex size-3 shrink-0" aria-hidden>
                <span className="lite-hide pulse-ring absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex size-3 rounded-full bg-brand" />
              </span>
              Mencari posisi GPS…
            </div>
          ) : !geo.accuracyOk ? (
            <Status tone="warn" title={`Sinyal GPS lemah (±${pos!.accuracy} m)`} desc="Pindah ke tempat terbuka / dekat jendela, lalu tekan Perbarui." />
          ) : geo.inside ? (
            <Status tone="ok" title="Kamu berada di area sekolah" desc={`${geo.distance} m dari titik sekolah · akurasi ±${pos!.accuracy} m`} />
          ) : (
            <Status
              tone="bad"
              title={`Di luar area (${geo.distance} m)`}
              desc={school.outside === "review" ? "Absen tetap bisa dikirim, tapi ditandai Perlu Review oleh admin." : `Batas area ${school.radius} m. Dekati sekolah lalu tekan Perbarui.`}
            />
          )}
        </div>

        {showMap ? (
          <div className="mt-3 overflow-hidden rounded-2xl">
            <SchoolMap school={school} me={pos} height={200} />
          </div>
        ) : (
          <button onClick={() => setShowMap(true)} className="pressable mt-3 w-full rounded-xl border border-line py-2.5 text-sm font-medium">
            Tampilkan peta
          </button>
        )}
      </section>

      {/* FOTO */}
      <section className="card rise rise-2 p-4" aria-labelledby="h-foto">
        <h2 id="h-foto" className="font-semibold flex items-center gap-2">
          <Camera className="size-5 text-brand" /> 2. Foto
        </h2>
        <PhotoPicker photo={photo} onChange={setPhoto} />
      </section>

      <section className="card rise rise-2 p-4">
        <label htmlFor="keterangan" className="flex items-center gap-2 font-semibold">
          <NotebookPen className="size-5 text-brand" /> Keterangan <span className="text-xs font-normal text-muted">(opsional)</span>
        </label>
        {geo && !geo.inside && <p className="mt-1 text-xs text-muted">Kamu di luar area sekolah. Tulis alasannya supaya yayasan tahu.</p>}
        <textarea
          id="keterangan"
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          maxLength={150}
          rows={2}
          placeholder="Contoh: rapat di luar sekolah"
          className="mt-2 w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-base outline-none focus:border-brand focus:ring-4 focus:ring-brand-100"
        />
      </section>

      {result && !result.ok && (
        <p role="alert" className="pop-in rounded-xl border border-red-100 bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {result.message}
        </p>
      )}

      <button
        onClick={submit}
        disabled={!canSend}
        className={`pressable rise rise-3 inline-flex items-center justify-center gap-2 h-14 w-full rounded-2xl text-lg font-bold text-white shadow-sm disabled:opacity-45 ${mode === "masuk" ? "bg-brand hover:bg-brand-600" : "bg-red-500 hover:bg-red-600"}`}
      >
        {sending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {sending ? "Mengirim…" : mode === "masuk" ? "Kirim Check in" : "Kirim Check out"}
      </button>
      {!canSend && !sending && (
        <p className="text-center text-xs text-muted">
          {!photo ? "Ambil foto dulu." : !geo ? "Tunggu lokasi ditemukan." : "Lokasi belum memenuhi syarat."}
        </p>
      )}
    </div>
  );
}

/** Lingkaran menutup lalu centang tergambar. Di Mode Ringan / gerak dikurangi langsung tampil utuh. */
function CentangBerhasil() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="relative size-16 text-brand">
      <circle cx="12" cy="12" r="10" pathLength={1} className="gambar -rotate-90 origin-center" />
      <path d="m8 12.5 2.8 2.8L16.5 9.5" pathLength={1} className="gambar gambar-2" />
    </svg>
  );
}

function Status({ tone, title, desc }: { tone: "ok" | "warn" | "bad"; title: string; desc: string }) {
  const c = tone === "ok" ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-100" : tone === "warn" ? "bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-100" : "bg-red-50 dark:bg-red-500/15 text-red-800 dark:text-red-300 border-red-100";
  const Icon = tone === "ok" ? CheckCircle2 : XCircle;
  return (
    <div className={`pop-in flex gap-2.5 rounded-xl border px-3 py-2.5 ${c}`}>
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs/5 opacity-90">{desc}</p>
      </div>
    </div>
  );
}

/** Kamera depan langsung, atau pilih/ambil foto lewat input file (cadangan untuk HP lama). */
export function PhotoPicker({ photo, onChange }: { photo: { blob: Blob; url: string } | null; onChange: (p: { blob: Blob; url: string } | null) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamOn(false);
  };
  useEffect(() => stop, []);

  async function start() {
    setErr(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } }, audio: false });
      stream.current = s;
      setCamOn(true);
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
      });
    } catch {
      setErr("Kamera tidak bisa dibuka. Gunakan tombol 'Ambil / pilih foto'.");
    }
  }

  async function set(blob: Blob) {
    const small = await compressFotoAbsen(blob);
    if (photo) URL.revokeObjectURL(photo.url);
    onChange({ blob: small, url: URL.createObjectURL(small) });
  }

  async function capture() {
    if (!video.current) return;
    setBusy(true);
    try {
      const v = video.current;
      const c = document.createElement("canvas");
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      const ctx = c.getContext("2d")!;
      ctx.translate(c.width, 0); // cermin seperti preview
      ctx.scale(-1, 1);
      ctx.drawImage(v, 0, 0);
      const blob = await compressFotoAbsen(c);
      if (photo) URL.revokeObjectURL(photo.url);
      onChange({ blob, url: URL.createObjectURL(blob) });
      stop();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Foto gagal diproses. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (photo) {
    return (
      <div className="pop-in mt-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="Foto absensi" className="mx-auto aspect-square w-full max-w-[280px] rounded-2xl object-cover shadow-sm" />
        <div className="mt-2.5 flex items-center justify-center gap-3 text-sm">
          <span className="text-muted">{Math.round(photo.blob.size / 1024)} KB (sudah dikompres)</span>
          <button
            onClick={() => {
              URL.revokeObjectURL(photo.url);
              onChange(null);
            }}
            className="pressable inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
          >
            <RefreshCcw className="size-3.5" /> Ulangi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-2">
      {camOn ? (
        <>
          <video ref={video} playsInline muted className="mx-auto aspect-square w-full max-w-[280px] -scale-x-100 rounded-2xl bg-black object-cover" />
          <div className="flex gap-2">
            <button onClick={stop} className="h-12 flex-1 rounded-xl border border-line font-medium">
              Batal
            </button>
            <button onClick={capture} disabled={busy} className="pressable h-12 flex-[2] rounded-xl bg-brand font-semibold text-white">
              {busy ? "Memproses…" : "Ambil foto"}
            </button>
          </div>
        </>
      ) : (
        <button onClick={start} className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-white">
          <Camera className="size-5" /> Buka kamera
        </button>
      )}
      {!camOn && (
        <label className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line font-medium">
          <ImageUp className="size-5" /> Ambil / pilih foto
          <input
            type="file"
            accept="image/*"
            capture="user"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) set(f).catch(() => setErr("Foto tidak bisa diproses."));
              e.target.value = "";
            }}
          />
        </label>
      )}
      {err && <p className="text-sm text-red-600 dark:text-red-300">{err}</p>}
    </div>
  );
}
