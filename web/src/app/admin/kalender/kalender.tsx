"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { inputCls } from "@/components/ui/form";
import { MonthNav } from "@/components/ui/month-nav";
import { bentuk, geser, gridBulan, MAKS_HARI, potongMinggu, rentang, samaAcara, selisihHari, tambahHari, tarikUjung, type Acara, type Jenis } from "@/lib/kalender";
import { formatTanggal } from "@/lib/time";
import { sinkronLiburAction, ubahAcara } from "./actions";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
/** Tahan sentuhan selama ini sebelum drag dimulai, supaya halaman tetap bisa digulir. */
const TAHAN_MS = 400;

const WARNA: Record<Jenis, string> = {
  libur: "bg-red-100 text-red-800 dark:bg-red-500/30 dark:text-red-100",
  agenda: "bg-brand text-white",
};

type Ubah = { lama: Acara | null; baru: Acara | null };
type Drag = {
  tipe: "buat" | "pindah" | "ujung";
  acara?: Acara;
  ujung?: "awal" | "akhir";
  asal: string;
  kini: string;
  sampah: boolean;
};
type Form = { lama: Acara | null; jenis: Jenis; judul: string; dari: string; sampai: string };

const sama = (a: Acara, b: Acara) => a.jenis === b.jenis && a.judul === b.judul && a.tanggal[0] === b.tanggal[0];
const terapkan = (s: Acara[], u: Ubah) => [...(u.lama ? s.filter((a) => !sama(a, u.lama!)) : s), ...(u.baru ? [u.baru] : [])];
const label = (a: Acara) =>
  `${a.jenis === "libur" ? "Libur" : "Agenda"}: ${a.judul}, ${formatTanggal(a.tanggal[0])}${a.tanggal.length > 1 ? ` sampai ${formatTanggal(a.tanggal[a.tanggal.length - 1])}` : ""}`;

/** Acara hasil drag yang sedang berlangsung (dipakai untuk pratinjau dan saat dilepas). */
function hasilDrag(d: Drag): Acara | null {
  if (d.tipe === "pindah") return geser(d.acara!, selisihHari(d.asal, d.kini));
  if (d.tipe === "ujung") return tarikUjung(d.acara!, d.ujung!, d.kini);
  return null;
}

export function Kalender({ period, today, acara }: { period: string; today: string; acara: Acara[] }) {
  // Tampilan langsung berubah tanpa menunggu data halaman diperbarui; begitu data baru tiba, salinan ini diabaikan.
  // Sengaja tanpa useTransition: setelah server action, transisi bisa menggantung sampai ada render lain.
  const [lokal, setLokal] = useState<{ dasar: Acara[]; isi: Acara[] } | null>(null);
  const tampil = lokal?.dasar === acara ? lokal.isi : acara;
  const [pending, setPending] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [sinkron, setSinkron] = useState(false);
  const sibuk = useRef(false);
  const habisDrag = useRef(false);
  const lepas = useRef<(() => void) | null>(null);
  const papan = useRef<HTMLDivElement>(null);
  const menyeret = useRef(false);

  useEffect(() => () => lepas.current?.(), []);

  // Selagi drag aktif di layar sentuh, halaman tidak boleh ikut menggulir. Listener harus terpasang sejak awal dan non-pasif.
  useEffect(() => {
    const el = papan.current!;
    const tahan = (e: TouchEvent) => menyeret.current && e.cancelable && e.preventDefault();
    el.addEventListener("touchmove", tahan, { passive: false });
    return () => el.removeEventListener("touchmove", tahan);
  }, []);

  async function simpan(lama: Acara | null, baru: Acara | null, bisaUrung = true) {
    if (lama && baru && samaAcara(lama, baru)) return;
    if (sibuk.current) return void toast.error("Masih menyimpan perubahan sebelumnya. Coba lagi sebentar.");
    sibuk.current = true;
    setPending(true);
    const sebelum = tampil;
    setLokal({ dasar: acara, isi: terapkan(sebelum, { lama, baru }) });
    try {
      const r = await ubahAcara(lama, baru);
      if ("error" in r) {
        setLokal(null);
        toast.error(r.error);
      } else {
        setLokal({ dasar: acara, isi: terapkan(sebelum, { lama, baru: r.baru }) });
        toast.success(r.ok, {
          duration: bisaUrung ? 6000 : 3000,
          position: "bottom-left", // seperti Google Calendar, tidak menutupi tanggal
          // Lewat ref: tombol ditekan setelah render berikutnya, jadi harus memakai data terbaru.
          action: bisaUrung ? { label: "Urungkan", onClick: () => simpanTerbaru.current(r.baru, r.lama, false) } : undefined,
        });
      }
    } catch {
      setLokal(null);
      toast.error("Gagal menyimpan. Periksa internet lalu muat ulang halaman.");
    } finally {
      sibuk.current = false;
      setPending(false);
    }
  }
  const simpanTerbaru = useRef(simpan);
  useEffect(() => {
    simpanTerbaru.current = simpan;
  });

  async function sinkronkan() {
    setSinkron(true);
    try {
      const r = await sinkronLiburAction();
      if (r.error) toast.error(r.error);
      else if (r.ok) toast.success(r.ok);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setSinkron(false);
    }
  }

  const buka = (a: Acara) => setForm({ lama: a, jenis: a.jenis, judul: a.judul, dari: a.tanggal[0], sampai: a.tanggal[a.tanggal.length - 1] });
  const bukaBaru = (a: string, b: string) => {
    const t = rentang(a, b);
    setForm({ lama: null, jenis: "libur", judul: "", dari: t[0], sampai: t[t.length - 1] });
  };

  /** Mulai melacak pointer. Mouse: drag setelah bergeser. Sentuh: drag setelah ditahan. Klik biasa dibiarkan ke onClick. */
  function mulai(e: React.PointerEvent, awal: Omit<Drag, "kini" | "sampah">) {
    if (e.button !== 0 || !e.isPrimary || lepas.current) return;
    e.stopPropagation();
    habisDrag.current = false;
    const sentuh = e.pointerType !== "mouse";
    const { clientX: x0, clientY: y0, pointerId } = e;
    let d: Drag = { ...awal, kini: awal.asal, sampah: false };
    let aktif = false;
    let berpindah = false;

    // Elemen yang dipegang bisa diganti oleh pratinjau; sentuhannya tetap dikirim ke elemen lama, jadi ditahan di sana juga.
    const target = e.target as HTMLElement;
    const tahanGulir = (ev: TouchEvent) => aktif && ev.cancelable && ev.preventDefault();
    target.addEventListener("touchmove", tahanGulir, { passive: false });

    const nyalakan = () => {
      aktif = true;
      habisDrag.current = true;
      menyeret.current = true;
      document.getSelection()?.removeAllRanges();
      setDrag(d);
      if (sentuh) navigator.vibrate?.(15);
    };
    const timer = sentuh ? setTimeout(nyalakan, TAHAN_MS) : undefined;

    const gerak = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const jauh = Math.hypot(ev.clientX - x0, ev.clientY - y0) > (sentuh ? 8 : 5);
      if (!aktif) {
        if (!jauh) return;
        if (sentuh) return selesai(); // geser sebelum ditahan = menggulir halaman
        nyalakan();
      }
      if (jauh) berpindah = true;
      const kena = document.elementsFromPoint(ev.clientX, ev.clientY) as HTMLElement[];
      const kini = kena.find((x) => x.dataset?.tgl)?.dataset.tgl ?? d.kini;
      d = { ...d, kini, sampah: d.tipe === "pindah" && kena.some((x) => x.dataset?.sampah !== undefined) };
      setDrag(d);
    };
    const naik = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const jalan = aktif;
      selesai();
      if (!jalan || (d.tipe === "ujung" && d.kini === d.asal)) return;
      // Tahan lalu lepas di tempat = sama dengan klik (klik bawaan sudah ditekan, ditunda agar tidak menutup jendelanya).
      if (!berpindah || (d.tipe === "pindah" && d.kini === d.asal && !d.sampah)) return void setTimeout(() => (d.acara ? buka(d.acara) : bukaBaru(d.asal, d.asal)), 60);
      if (d.tipe === "buat") return void setTimeout(() => bukaBaru(d.asal, d.kini), 60);
      if (d.sampah) return simpan(d.acara!, null);
      simpan(d.acara!, hasilDrag(d));
    };
    const batal = () => selesai();
    const tombol = (ev: KeyboardEvent) => ev.key === "Escape" && selesai();

    function selesai() {
      clearTimeout(timer);
      target.removeEventListener("touchmove", tahanGulir);
      window.removeEventListener("pointermove", gerak);
      window.removeEventListener("pointerup", naik);
      window.removeEventListener("pointercancel", batal);
      window.removeEventListener("keydown", tombol);
      menyeret.current = false;
      lepas.current = null;
      setDrag(null);
    }
    window.addEventListener("pointermove", gerak);
    window.addEventListener("pointerup", naik);
    window.addEventListener("pointercancel", batal);
    window.addEventListener("keydown", tombol);
    lepas.current = selesai;
  }

  /** onClick dari mouse, sentuhan, maupun keyboard; diabaikan bila baru saja drag. */
  const klik = (e: React.MouseEvent, fn: () => void) => {
    e.stopPropagation();
    if (habisDrag.current && e.detail !== 0) return;
    fn();
  };

  const pratinjau = drag && !drag.sampah ? hasilDrag(drag) : null;
  const isi = pratinjau ? [...tampil.filter((a) => !sama(a, drag!.acara!)), pratinjau] : tampil;
  const sorot = new Set(drag?.tipe === "buat" ? rentang(drag.asal, drag.kini) : (pratinjau?.tanggal ?? []));
  const bulanIni = tampil
    .filter((a) => a.tanggal.some((d) => d.startsWith(period)))
    .sort((a, b) => a.tanggal[0].localeCompare(b.tanggal[0]));

  function kirimForm(e: React.FormEvent) {
    e.preventDefault();
    const f = form!;
    if (!f.judul.trim()) return void toast.error("Isi judulnya dulu.");
    if (!f.dari || !f.sampai || f.sampai < f.dari) return void toast.error("Tanggal akhir tidak boleh sebelum tanggal mulai.");
    if (selisihHari(f.dari, f.sampai) >= MAKS_HARI) return void toast.error(`Paling panjang ${MAKS_HARI} hari.`);
    setForm(null);
    simpan(f.lama, bentuk(f.lama, f.jenis, f.judul.trim(), rentang(f.dari, f.sampai)));
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-72">
          <MonthNav period={period} base="/admin/kalender" />
        </div>
        <Link href="/admin/kalender" className={btnGhost}>
          Hari ini
        </Link>
        <button
          type="button"
          disabled={sinkron}
          onClick={sinkronkan}
          className={`${btnGhost} sm:ml-auto`}
        >
          <RefreshCw className={`size-4 ${sinkron ? "animate-spin" : ""}`} /> {sinkron ? "Mengambil…" : "Sinkronkan dari internet"}
        </button>
      </div>

      <div ref={papan} onContextMenu={(e) => e.preventDefault()} className={`card select-none overflow-hidden [-webkit-touch-callout:none] ${pending ? "opacity-80" : ""} ${drag ? "cursor-grabbing" : ""}`}>
        <div className="grid grid-cols-7 border-b border-line">
          {HARI.map((h, i) => (
            <div key={h} className={`py-2 text-center text-xs font-semibold uppercase ${i === 6 ? "text-red-600 dark:text-red-300" : "text-muted"}`}>
              {h}
            </div>
          ))}
        </div>
        {gridBulan(period).map((minggu) => {
          const potongan = potongMinggu(isi, minggu);
          const baris = Math.max(0, ...potongan.map((p) => p.baris + 1));
          return (
            <div key={minggu[0]} className="relative border-b border-line last:border-b-0" style={{ minHeight: `max(6rem, ${2.25 + baris * 1.625}rem)` }}>
              <div className="absolute inset-0 grid grid-cols-7">
                {minggu.map((d) => (
                  <button
                    key={d}
                    type="button"
                    data-tgl={d}
                    aria-label={`Tambah di ${formatTanggal(d, true)}`}
                    onPointerDown={(e) => mulai(e, { tipe: "buat", asal: d })}
                    onClick={(e) => klik(e, () => bukaBaru(d, d))}
                    className={`flex items-start justify-center border-r border-line pt-1 last:border-r-0 sm:justify-start sm:pl-1.5 ${sorot.has(d) ? "bg-brand-100" : "hover:bg-brand-50/60"} ${d.startsWith(period) ? "" : "opacity-45"}`}
                  >
                    <span className={`grid size-6 place-items-center rounded-full text-xs tabular-nums ${d === today ? "bg-brand font-bold text-white" : ""}`}>{Number(d.slice(8))}</span>
                  </button>
                ))}
              </div>
              <div className="pointer-events-none relative grid auto-rows-[1.5rem] grid-cols-7 gap-y-0.5 pt-8 pb-1">
                {potongan.map((p) => {
                  const hantu = pratinjau && p.acara === pratinjau;
                  const redup = drag?.sampah && drag.acara && sama(p.acara, drag.acara);
                  return (
                    <div
                      key={`${p.acara.jenis}-${p.acara.judul}-${p.acara.tanggal[0]}`}
                      style={{ gridColumn: `${p.kolom + 1} / span ${p.lebar}`, gridRow: p.baris + 1 }}
                      className={`group relative mx-0.5 flex min-w-0 ${drag ? "pointer-events-none" : "pointer-events-auto"} ${hantu ? "opacity-70" : ""} ${redup ? "opacity-30" : ""}`}
                    >
                      <button
                        type="button"
                        title={label(p.acara)}
                        aria-label={label(p.acara)}
                        onPointerDown={(e) => {
                          // Titik pegang = tanggal di bawah jari, supaya acara panjang tidak melompat saat dipindah.
                          const kotak = e.currentTarget.getBoundingClientRect();
                          const ke = Math.min(p.lebar - 1, Math.max(0, Math.floor(((e.clientX - kotak.left) / kotak.width) * p.lebar)));
                          mulai(e, { tipe: "pindah", acara: p.acara, asal: minggu[p.kolom + ke] });
                        }}
                        onClick={(e) => klik(e, () => buka(p.acara))}
                        onKeyDown={(e) => (e.key === "Delete" || e.key === "Backspace") && (e.preventDefault(), simpan(p.acara, null))}
                        className={`w-full cursor-grab truncate px-1 text-left text-[10px] font-semibold sm:px-2 sm:text-xs ${WARNA[p.acara.jenis]} ${p.awal ? "rounded-l-md" : ""} ${p.akhir ? "rounded-r-md" : ""}`}
                      >
                        {p.acara.judul}
                      </button>
                      {(["awal", "akhir"] as const).map(
                        (u) =>
                          p[u] && (
                            <span
                              key={u}
                              aria-hidden
                              onPointerDown={(e) => mulai(e, { tipe: "ujung", ujung: u, acara: p.acara, asal: p.acara.tanggal[u === "awal" ? 0 : p.acara.tanggal.length - 1] })}
                              className={`absolute inset-y-0 w-2 cursor-ew-resize rounded-sm group-hover:bg-black/25 [@media(pointer:coarse)]:hidden ${u === "awal" ? "left-0" : "right-0"}`}
                            />
                          ),
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-2 text-xs text-muted">
        Klik tanggal untuk menambah, drag untuk memilih beberapa hari atau memindahkan acara. Di HP, tahan sebentar lalu geser. Otomatis sinkron libur tiap tanggal 1; sumbernya tidak resmi, cocokkan dengan SKB resmi.
      </p>

      <section className="card mt-4 p-4">
        <h2 className="font-semibold">Bulan ini</h2>
        {bulanIni.length === 0 && <p className="mt-1 text-sm text-muted">Belum ada libur atau agenda.</p>}
        <ul className="mt-1 divide-y divide-line">
          {bulanIni.map((a) => (
            <li key={`${a.jenis}-${a.judul}-${a.tanggal[0]}`}>
              <button type="button" onClick={() => buka(a)} className="flex w-full items-center gap-3 py-2 text-left text-sm hover:bg-brand-50/60">
                <span aria-hidden className={`size-3 shrink-0 rounded-full ${a.jenis === "libur" ? "bg-red-500" : "bg-brand"}`} />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{a.judul}</span>
                  <span className="block text-xs text-muted">
                    {formatTanggal(a.tanggal[0], true)}
                    {a.tanggal.length > 1 ? ` – ${formatTanggal(a.tanggal[a.tanggal.length - 1], true)}` : ""}
                    {a.api.length ? " · dari internet" : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {drag?.tipe === "pindah" && (
        <div
          data-sampah
          className={`fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-2xl border-2 border-dashed px-8 py-4 text-sm font-semibold shadow-lg ${drag.sampah ? "border-red-600 bg-red-600 text-white" : "border-red-400 bg-surface text-red-600 dark:text-red-300"}`}
        >
          <Trash2 className="size-5" /> Lepas di sini untuk hapus
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.lama ? "Ubah acara" : "Tambah ke kalender"}>
        {form && (
          <form onSubmit={kirimForm} onKeyDown={(e) => e.key === "Delete" && !(e.target instanceof HTMLInputElement) && form.lama && (setForm(null), simpan(form.lama, null))} className="space-y-3">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Jenis">
              {(["libur", "agenda"] as const).map((j) => (
                <button
                  key={j}
                  type="button"
                  aria-pressed={form.jenis === j}
                  onClick={() => setForm({ ...form, jenis: j })}
                  className={`h-10 rounded-xl border text-sm font-semibold ${form.jenis === j ? `border-transparent ${WARNA[j]}` : "border-line"}`}
                >
                  {j === "libur" ? "Libur" : "Agenda"}
                </button>
              ))}
            </div>
            <label className="block text-sm font-medium">
              Judul
              <input autoFocus required maxLength={80} value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} placeholder={form.jenis === "libur" ? "Hari Raya Idulfitri" : "Rapat guru"} className={`${inputCls} mt-1.5`} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-medium">
                Mulai
                <input
                  type="date"
                  required
                  value={form.dari}
                  // Mengganti tanggal mulai menggeser seluruh acara, seperti Google Calendar.
                  onChange={(e) => {
                    const dari = e.target.value;
                    const sampai = dari && form.dari && form.sampai ? tambahHari(dari, selisihHari(form.dari, form.sampai)) : form.sampai;
                    setForm({ ...form, dari, sampai });
                  }}
                  className={`${inputCls} mt-1.5`}
                />
              </label>
              <label className="block text-sm font-medium">
                Sampai
                <input type="date" required min={form.dari} value={form.sampai} onChange={(e) => setForm({ ...form, sampai: e.target.value })} className={`${inputCls} mt-1.5`} />
              </label>
            </div>
            <div className="flex gap-2 pt-1">
              {form.lama && (
                <button type="button" onClick={() => (setForm(null), simpan(form.lama, null))} className={`${btnGhost} text-red-600 dark:text-red-300`}>
                  <Trash2 className="size-4" /> Hapus
                </button>
              )}
              <button type="submit" className={`${btnPrimary} ml-auto`}>
                Simpan
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
