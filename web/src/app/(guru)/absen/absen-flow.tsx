"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, ImageUp, LocateFixed, MapPin, RefreshCcw, XCircle } from "lucide-react";
import { checkGeofence } from "@/lib/geo";
import { compressImage } from "@/lib/image";

const SchoolMap = dynamic(() => import("@/components/map/school-map"), {
  ssr: false,
  loading: () => <div className="h-[200px] rounded-2xl bg-brand-50 animate-pulse" />,
});

type School = { lat: number; lng: number; radius: number; maxAccuracy: number; outside: "tolak" | "review" };
type Pos = { lat: number; lng: number; accuracy: number };
type Result = { ok: true; action: string; status: string; time: string; message: string } | { ok: false; message: string };

export function AbsenFlow({ mode, school }: { mode: "masuk" | "pulang"; school: School }) {
  const router = useRouter();
  const [pos, setPos] = useState<Pos | null>(null);
  const [geoErr, setGeoErr] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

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
  const canSend = !!photo && !!pos && !!geo && geo.accuracyOk && (geo.inside || school.outside === "review") && !sending;

  async function submit() {
    if (!photo || !pos) return;
    setSending(true);
    const fd = new FormData();
    fd.set("mode", mode);
    fd.set("lat", String(pos.lat));
    fd.set("lng", String(pos.lng));
    fd.set("accuracy", String(pos.accuracy));
    fd.set("foto", photo.blob, "foto.jpg");
    try {
      const res = await fetch("/api/absen", { method: "POST", body: fd });
      const j = await res.json();
      setResult(res.ok ? { ok: true, ...j } : { ok: false, message: j.error ?? "Gagal mengirim" });
      if (res.ok) router.refresh();
    } catch {
      setResult({ ok: false, message: "Koneksi terputus. Coba lagi." });
    } finally {
      setSending(false);
    }
  }

  if (result?.ok) {
    return (
      <div className="card rise mx-4 mt-6 p-6 text-center">
        <CheckCircle2 className="mx-auto size-16 text-brand" />
        <h2 className="mt-3 text-xl font-bold">{mode === "masuk" ? "Check in berhasil" : "Check out berhasil"}</h2>
        <p className="mt-1 text-muted">{result.message}</p>
        <p className="mt-4 text-4xl font-bold tabular-nums text-brand-700">{result.time.slice(0, 5)}</p>
        <p className="mt-1 text-sm font-semibold">{result.status}</p>
        <Link href="/beranda" className="pressable mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-brand px-8 font-semibold text-white">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 pt-4">
      {/* LOKASI */}
      <section className="card p-4" aria-labelledby="h-lokasi">
        <div className="flex items-center justify-between">
          <h2 id="h-lokasi" className="font-semibold flex items-center gap-2">
            <MapPin className="size-5 text-brand" /> 1. Lokasi
          </h2>
          <button onClick={locate} disabled={locating} className="pressable inline-flex items-center gap-1 text-sm font-medium text-brand-700 disabled:opacity-50">
            <LocateFixed className="size-4" /> {locating ? "Mencari…" : "Perbarui"}
          </button>
        </div>

        <div className="mt-3" aria-live="polite">
          {geoErr ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{geoErr}</p>
          ) : !geo ? (
            <p className="text-sm text-muted">Mencari posisi GPS…</p>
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
          <div className="mt-3">
            <SchoolMap school={school} me={pos} height={200} />
          </div>
        ) : (
          <button onClick={() => setShowMap(true)} className="mt-3 w-full rounded-xl border border-line py-2.5 text-sm font-medium">
            Tampilkan peta
          </button>
        )}
      </section>

      {/* FOTO */}
      <section className="card p-4" aria-labelledby="h-foto">
        <h2 id="h-foto" className="font-semibold flex items-center gap-2">
          <Camera className="size-5 text-brand" /> 2. Foto
        </h2>
        <PhotoPicker photo={photo} onChange={setPhoto} />
      </section>

      {result && !result.ok && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {result.message}
        </p>
      )}

      <button
        onClick={submit}
        disabled={!canSend}
        className={`pressable h-14 w-full rounded-2xl text-lg font-bold text-white disabled:opacity-45 ${mode === "masuk" ? "bg-brand" : "bg-red-500"}`}
      >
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

function Status({ tone, title, desc }: { tone: "ok" | "warn" | "bad"; title: string; desc: string }) {
  const c = tone === "ok" ? "bg-emerald-50 text-emerald-800" : tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800";
  const Icon = tone === "ok" ? CheckCircle2 : XCircle;
  return (
    <div className={`flex gap-2.5 rounded-xl px-3 py-2.5 ${c}`}>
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
    const small = await compressImage(blob);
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
      const blob = await compressImage(c);
      if (photo) URL.revokeObjectURL(photo.url);
      onChange({ blob, url: URL.createObjectURL(blob) });
      stop();
    } finally {
      setBusy(false);
    }
  }

  if (photo) {
    return (
      <div className="mt-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="Foto absensi" className="mx-auto aspect-square w-full max-w-[280px] rounded-2xl object-cover" />
        <div className="mt-2 flex items-center justify-center gap-3 text-sm">
          <span className="text-muted">{Math.round(photo.blob.size / 1024)} KB (sudah dikompres)</span>
          <button
            onClick={() => {
              URL.revokeObjectURL(photo.url);
              onChange(null);
            }}
            className="inline-flex items-center gap-1 font-medium text-brand-700"
          >
            <RefreshCcw className="size-4" /> Ulangi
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
      {err && <p className="text-sm text-red-600">{err}</p>}
    </div>
  );
}
