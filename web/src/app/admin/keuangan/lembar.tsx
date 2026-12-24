"use client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { bacaAngka, bacaTanggal, bacaTempel, barisTarik, sebarTempel, tulisTanggal, tulisTempel, type Blok } from "./lembar-util";

/**
 * Tabel mirip Excel: blok dengan seret, isi sekaligus, tarik ke bawah, salin-tempel, undo.
 * Semua nilai sel berupa teks: angka "725000", tanggal "05/07/2026". Perubahan ditampung di `ubah`
 * sampai halaman menyimpannya. Hanya mouse yang memblok sel; sentuhan tetap menggulir tabel.
 */
export type Kolom = { kunci: string; jenis: "angka" | "teks" | "tanggal" };
type Isi = { id: string; kol: string; nilai: string };
export type Ubah = Record<string, Record<string, string>>;
type Titik = { id: string; kol: string };
type Pilihan = { a: Titik; b: Titik };
type Opsi = {
  /** Baris yang tampil, urut dari atas. */
  baris: string[];
  kolom: Kolom[];
  /** Nilai tersimpan. undefined = baris sudah tidak ada. */
  asli: (id: string, kol: string) => string | undefined;
  terkunci?: (id: string) => boolean;
  /** Perubahan lain yang ikut terjadi, mis. mengisi Masuk mengosongkan Keluar. */
  gandeng?: (kol: string, nilai: string) => { kol: string; nilai: string } | null;
};

const fmt = (s: string) => (Number(s) ? Number(s).toLocaleString("id-ID") : "");

export function useLembar({ baris, kolom, asli, terkunci, gandeng }: Opsi) {
  const [s, setS] = useState<{ ubah: Ubah; lalu: Ubah[]; depan: Ubah[] }>({ ubah: {}, lalu: [], depan: [] });
  const [pilih, setPilihState] = useState<Pilihan | null>(null);
  const [tarik, setTarik] = useState<number | null>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const pilihRef = useRef<Pilihan | null>(null);
  /** Sedang mengedit di dalam sel (klik 2x / F2): panah kiri-kanan menggeser kursor, bukan pindah sel. */
  const menyunting = useRef(false);
  /** Ketikan beruntun di sel yang sama dihitung satu langkah undo. */
  const ketikan = useRef("");
  const lepas = useRef<(() => void) | null>(null);
  useEffect(() => () => lepas.current?.(), []);

  const setPilih = (p: Pilihan | null) => {
    pilihRef.current = p;
    ketikan.current = "";
    setPilihState(p);
  };
  const nilai = (id: string, kol: string) => s.ubah[id]?.[kol] ?? asli(id, kol) ?? "";
  const berubah = (id: string, kol: string) => s.ubah[id]?.[kol] !== undefined;
  const blokDari = (p: Pilihan | null): Blok | null => {
    if (!p) return null;
    const [r1, r2] = [baris.indexOf(p.a.id), baris.indexOf(p.b.id)];
    const [c1, c2] = [p.a.kol, p.b.kol].map((k) => kolom.findIndex((x) => x.kunci === k));
    if (Math.min(r1, r2, c1, c2) < 0) return null;
    return { r1: Math.min(r1, r2), r2: Math.max(r1, r2), c1: Math.min(c1, c2), c2: Math.max(c1, c2) };
  };
  const blok = blokDari(pilih);
  const banyak = (b: Blok | null) => Boolean(b && (b.r1 !== b.r2 || b.c1 !== b.c2));

  function terapkan(isi: Isi[], gabung = "") {
    const sama = gabung !== "" && ketikan.current === gabung;
    ketikan.current = gabung;
    setS((x) => {
      const u: Ubah = { ...x.ubah };
      const taruh = (id: string, kol: string, n: string) => {
        const r = { ...u[id], [kol]: n };
        if (n === asli(id, kol)) delete r[kol];
        if (Object.keys(r).length) u[id] = r;
        else delete u[id];
      };
      for (const { id, kol, nilai: n } of isi) {
        if (terkunci?.(id) || asli(id, kol) === undefined) continue;
        taruh(id, kol, n);
        const g = gandeng?.(kol, n);
        if (g) taruh(id, g.kol, g.nilai);
      }
      if (JSON.stringify(u) === JSON.stringify(x.ubah)) return x;
      return { ubah: u, lalu: sama ? x.lalu : [...x.lalu.slice(-99), x.ubah], depan: [] };
    });
  }
  const undo = () => {
    ketikan.current = "";
    setS((x) => (x.lalu.length ? { ubah: x.lalu[x.lalu.length - 1], lalu: x.lalu.slice(0, -1), depan: [x.ubah, ...x.depan] } : x));
  };
  const redo = () => {
    ketikan.current = "";
    setS((x) => (x.depan.length ? { ubah: x.depan[0], lalu: [...x.lalu, x.ubah], depan: x.depan.slice(1) } : x));
  };
  const kosongkan = () => {
    ketikan.current = "";
    setS({ ubah: {}, lalu: [], depan: [] });
  };

  function ketik(id: string, kol: string, n: string) {
    const b = blokDari(pilihRef.current);
    const k = kolom.findIndex((x) => x.kunci === kol);
    if (b && banyak(b) && kolom[k].jenis === "angka") {
      const isi: Isi[] = [];
      for (let r = b.r1; r <= b.r2; r++)
        for (let c = b.c1; c <= b.c2; c++)
          // Kolom yang saling mengosongkan (Masuk/Keluar) hanya diisi di kolom yang diketik.
          if (kolom[c].jenis === "angka" && (!gandeng || c === k)) isi.push({ id: baris[r], kol: kolom[c].kunci, nilai: n });
      return terapkan(isi, `blok:${id}:${kol}`);
    }
    terapkan([{ id, kol, nilai: n }], `${id}:${kol}`);
  }

  const inputDi = (t: Titik) => wadah.current?.querySelector<HTMLInputElement>(`td[data-b="${CSS.escape(t.id)}"][data-k="${CSS.escape(t.kol)}"] input`) ?? null;
  function fokus(t: Titik) {
    menyunting.current = false;
    setPilih({ a: t, b: t });
    const el = inputDi(t);
    el?.focus();
    el?.select();
  }
  const titikDari = (el: Element | null): Titik | null => {
    const td = el?.closest<HTMLElement>("td[data-k]");
    return td && wadah.current?.contains(td) ? { id: td.dataset.b!, kol: td.dataset.k! } : null;
  };
  /** Ikuti mouse sampai tombolnya dilepas, juga di luar tabel. */
  function ikuti(gerak: (t: Titik) => void, selesai?: () => void) {
    lepas.current?.();
    const pindah = (e: MouseEvent) => {
      if (!e.buttons) return akhir();
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const t = titikDari(el);
      if (!t) return;
      el!.closest("td")!.scrollIntoView({ block: "nearest", inline: "nearest" });
      gerak(t);
    };
    const akhir = () => {
      window.removeEventListener("mousemove", pindah);
      window.removeEventListener("mouseup", akhir);
      lepas.current = null;
      selesai?.();
    };
    lepas.current = () => {
      window.removeEventListener("mousemove", pindah);
      window.removeEventListener("mouseup", akhir);
    };
    window.addEventListener("mousemove", pindah);
    window.addEventListener("mouseup", akhir);
  }

  function onMouseDown(e: React.MouseEvent) {
    const el = e.target as HTMLElement;
    const t = titikDari(el);
    if (!t || e.button !== 0) return;
    const p = pilihRef.current;
    if (el.closest("[data-tarik]")) {
      e.preventDefault();
      const b = blokDari(p);
      if (!b || !p) return;
      let ke = b.r2;
      return ikuti(
        (x) => {
          ke = baris.indexOf(x.id);
          setTarik(ke > b.r2 || ke < b.r1 ? ke : null);
        },
        () => {
          setTarik(null);
          const pasang = barisTarik(b, ke);
          if (!pasang.length) return;
          const isi: Isi[] = [];
          for (const { r, dari } of pasang)
            for (let c = b.c1; c <= b.c2; c++) {
              const kol = kolom[c].kunci;
              const n = nilai(baris[dari], kol);
              // Masuk/Keluar: sisi yang nol tidak perlu disalin, sudah dikosongkan oleh pasangannya.
              if (!(gandeng && b.c1 !== b.c2 && kolom[c].jenis === "angka" && n === "0")) isi.push({ id: baris[r], kol, nilai: n });
            }
          terapkan(isi);
          setPilih({ a: { id: baris[Math.min(b.r1, ke)], kol: kolom[b.c1].kunci }, b: { id: baris[Math.max(b.r2, ke)], kol: kolom[b.c2].kunci } });
        },
      );
    }
    const input = inputDi(t);
    if (!input || input.offsetParent === null) return; // terkunci, atau tampilan HP
    if (menyunting.current && p?.a.id === t.id && p.a.kol === t.kol && document.activeElement === input) return;
    e.preventDefault();
    if (e.shiftKey && p) return setPilih({ a: p.a, b: t });
    fokus(t);
    ikuti((x) => {
      const kini = pilihRef.current;
      if (kini && (kini.b.id !== x.id || kini.b.kol !== x.kol)) setPilih({ a: t, b: x });
    });
  }

  function sunting(el: HTMLInputElement) {
    menyunting.current = true;
    el.setSelectionRange(el.value.length, el.value.length);
  }
  function onDoubleClick(e: React.MouseEvent) {
    const t = titikDari(e.target as Element);
    const el = t && inputDi(t);
    if (el && document.activeElement === el) sunting(el);
  }

  function geser(dari: Titik, dr: number, dc: number): Titik | null {
    let r = baris.indexOf(dari.id);
    let c = kolom.findIndex((x) => x.kunci === dari.kol);
    do {
      r += dr;
      c += dc;
      if (r < 0 || c < 0 || r >= baris.length || c >= kolom.length) return null;
    } while (terkunci?.(baris[r]));
    return { id: baris[r], kol: kolom[c].kunci };
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const p = pilihRef.current;
    if (!p || !(e.target instanceof HTMLInputElement) || !titikDari(e.target)) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const huruf = e.key.toLowerCase();
    if (ctrl && (huruf === "z" || huruf === "y")) {
      e.preventDefault();
      return huruf === "y" || e.shiftKey ? redo() : undo();
    }
    if (ctrl || e.altKey) return;
    if (e.key === "F2") {
      e.preventDefault();
      return sunting(e.target);
    }
    if (e.key === "Escape") return fokus(p.a);
    const b = blokDari(p);
    if (e.key === "Delete" && b && !menyunting.current) {
      e.preventDefault();
      const isi: Isi[] = [];
      for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) if (kolom[c].jenis === "angka") isi.push({ id: baris[r], kol: kolom[c].kunci, nilai: "0" });
      return terapkan(isi);
    }
    const arah: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [e.shiftKey ? -1 : 1, 0], Tab: [0, e.shiftKey ? -1 : 1] };
    const a = arah[e.key];
    if (!a || (menyunting.current && a[1] && e.key !== "Tab")) return;
    if (e.shiftKey && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const t = geser(p.b, ...a);
      if (t) {
        setPilih({ a: p.a, b: t });
        wadah.current?.querySelector(`td[data-b="${CSS.escape(t.id)}"][data-k="${CSS.escape(t.kol)}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      return;
    }
    const t = geser(p.a, ...a);
    if (!t && e.key === "Tab") return; // keluar dari tabel seperti biasa
    e.preventDefault();
    if (t) fokus(t);
  }

  function onCopy(e: React.ClipboardEvent) {
    const b = blokDari(pilihRef.current);
    if (!b || !titikDari(e.target as Element) || (menyunting.current && !banyak(b))) return;
    e.preventDefault();
    const isi: string[][] = [];
    for (let r = b.r1; r <= b.r2; r++) isi.push(kolom.slice(b.c1, b.c2 + 1).map((k) => nilai(baris[r], k.kunci)));
    e.clipboardData.setData("text/plain", tulisTempel(isi));
    if (e.type !== "cut") return;
    terapkan(isi.flatMap((x, i) => x.flatMap((_, j) => (kolom[b.c1 + j].jenis === "angka" ? [{ id: baris[b.r1 + i], kol: kolom[b.c1 + j].kunci, nilai: "0" }] : []))));
  }
  function onPaste(e: React.ClipboardEvent) {
    const b = blokDari(pilihRef.current);
    const teks = e.clipboardData.getData("text/plain");
    if (!b || !teks || !titikDari(e.target as Element)) return;
    const isi = bacaTempel(teks);
    if (menyunting.current && isi.length === 1 && isi[0].length === 1) return;
    e.preventDefault();
    const hasil: Isi[] = [];
    let lewat = 0;
    for (const x of sebarTempel(isi, b, baris.length, kolom.length)) {
      const { kunci, jenis } = kolom[x.c];
      const id = baris[x.r];
      if (terkunci?.(id)) continue;
      const v = x.nilai.trim();
      const angka = jenis === "angka" ? bacaAngka(v) : null;
      const baru = jenis === "angka" ? (angka === null ? null : String(angka)) : jenis === "tanggal" ? tulisTanggal(bacaTanggal(v)) || null : v || null;
      if (baru === null) lewat++;
      // Menempel Masuk dan Keluar sekaligus: sisi kosong tidak menghapus sisi yang terisi.
      else hasil.push({ id, kol: kunci, nilai: baru });
    }
    terapkan(hasil);
    if (lewat) toast.warning(`${lewat} sel dilewati karena isinya kosong atau tidak cocok dengan kolomnya.`);
  }

  /** Fokus dari Tab / sentuhan ikut menentukan sel terpilih. */
  function onFocus(e: React.FocusEvent) {
    const t = e.target instanceof HTMLInputElement ? titikDari(e.target) : null;
    const p = pilihRef.current;
    if (!t || (p?.a.id === t.id && p.a.kol === t.kol)) return;
    menyunting.current = false;
    setPilih({ a: t, b: t });
  }
  function onBlur(e: React.FocusEvent) {
    // Pindah ke jendela lain (mis. Excel) tidak menghapus blok.
    if (!document.hasFocus() || wadah.current?.contains(e.relatedTarget)) return;
    menyunting.current = false;
    setPilih(null);
  }

  /** Atribut dan warna untuk <td>. */
  function sel(id: string, kol: string) {
    const r = baris.indexOf(id);
    const c = kolom.findIndex((x) => x.kunci === kol);
    const dlmKolom = blok && c >= blok.c1 && c <= blok.c2;
    const terpilih = dlmKolom && banyak(blok) && r >= blok.r1 && r <= blok.r2;
    const ditarik = dlmKolom && tarik !== null && (r > blok.r2 ? r <= tarik : r < blok.r1 && r >= tarik);
    return {
      "data-b": id,
      "data-k": kol,
      "data-ukur": kol,
      className: `relative ${terpilih ? "bg-brand-100" : berubah(id, kol) ? "bg-amber-50 dark:bg-amber-500/15" : ""} ${ditarik ? "outline-1 -outline-offset-1 outline-dashed outline-brand" : ""}`,
    };
  }
  /** Kotak kecil di pojok kanan bawah blok. */
  const pojok = (id: string, kol: string) =>
    blok && baris[blok.r2] === id && kolom[blok.c2].kunci === kol ? <span data-tarik aria-hidden title="Tarik untuk menyalin" className="absolute -right-1 -bottom-1 z-10 hidden size-2.5 cursor-crosshair border border-surface bg-brand lg:block" /> : null;

  return {
    ubah: s.ubah,
    bisaUndo: s.lalu.length > 0,
    nilai,
    ketik,
    kosongkan,
    sel,
    pojok,
    jenis: (kol: string) => kolom.find((k) => k.kunci === kol)?.jenis,
    wadah,
    acara: { onMouseDown, onDoubleClick, onKeyDown, onCopy, onCut: onCopy, onPaste, onFocus, onBlur },
  };
}
export type Lembar = ReturnType<typeof useLembar>;

/** Isi satu sel yang bisa diketik. */
export function InputSel({ l, id, kol, label, kosong = "", className = "" }: { l: Lembar; id: string; kol: string; label: string; kosong?: string; className?: string }) {
  const v = l.nilai(id, kol);
  const angka = l.jenis(kol) === "angka";
  return (
    <>
      <input
        aria-label={label}
        placeholder={kosong}
        autoComplete="off"
        inputMode={angka ? "numeric" : undefined}
        value={angka ? fmt(v) : v}
        title={angka ? undefined : v}
        onChange={(e) => l.ketik(id, kol, angka ? String(Math.min(10_000_000_000, Number(e.target.value.replace(/\D/g, "")) || 0)) : e.target.value)}
        className={`h-9 w-full min-w-0 cursor-cell bg-transparent px-1.5 text-[13px] outline-none focus:ring-2 focus:ring-brand focus:ring-inset ${angka ? "text-right tabular-nums" : ""} ${className}`}
      />
      {l.pojok(id, kol)}
    </>
  );
}

/* ---------------- Lebar kolom ---------------- */

const MIN = 40;
const MAKS = 700;

/** Lebar kolom seperti Excel, diingat di browser. `awal` = lebar sebelum pernah diatur. */
export function useLebarKolom(simpan: string, awal: Record<string, number>, wadah: React.RefObject<HTMLDivElement | null>) {
  const [atur, setAtur] = useState<Record<string, number>>({});
  useEffect(() => {
    try {
      const x = JSON.parse(localStorage.getItem(simpan) ?? "{}") as Record<string, unknown>;
      setAtur(Object.fromEntries(Object.entries(x).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] >= MIN && e[1] <= MAKS)));
    } catch {
      /* penyimpanan diblokir atau rusak: pakai lebar awal */
    }
  }, [simpan]);
  const ubah = (kol: string, px: number, ingat: boolean) => {
    const x = { ...atur, [kol]: Math.round(Math.min(MAKS, Math.max(MIN, px))) };
    setAtur(x);
    if (!ingat) return;
    try {
      localStorage.setItem(simpan, JSON.stringify(x));
    } catch {
      /* tidak apa-apa, hanya tidak diingat */
    }
  };
  const lebar = (kol: string) => atur[kol] ?? awal[kol];
  /** Pas dengan isi terpanjang yang sedang tampil. */
  const pas = (kol: string) => {
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;
    let maks = 0;
    for (const el of wadah.current?.querySelectorAll<HTMLElement>(`[data-ukur="${kol}"]`) ?? []) {
      const input = el.querySelector("input");
      const sumber = input ?? el.querySelector<HTMLElement>("span") ?? el;
      if (sumber.offsetParent === null) continue;
      const g = getComputedStyle(sumber);
      ctx.font = `${g.fontWeight} ${g.fontSize} ${g.fontFamily}`;
      maks = Math.max(maks, ctx.measureText(input ? input.value || input.placeholder : (sumber.textContent ?? "")).width);
    }
    if (maks) ubah(kol, maks + 20, true);
  };
  return { lebar, ubah, pas, total: Object.keys(awal).reduce((a, k) => a + lebar(k), 0) };
}

/** Judul kolom dengan tepi yang bisa diseret; klik 2x untuk menyesuaikan dengan isi. */
export function KepalaKolom({ k, kol, className = "", children }: { k: ReturnType<typeof useLebarKolom>; kol: string; className?: string; children: React.ReactNode }) {
  const mulai = useRef<{ x: number; lebar: number } | null>(null);
  const geser = (e: React.PointerEvent, ingat: boolean) => {
    const m = mulai.current;
    if (m && (ingat || e.clientX !== m.x)) k.ubah(kol, m.lebar + e.clientX - m.x, ingat);
  };
  return (
    <th data-ukur={kol} className={`relative ${className}`}>
      <span className="block truncate">{children}</span>
      <span
        aria-hidden
        title="Seret untuk mengatur lebar, klik 2x untuk menyesuaikan isi"
        className="absolute inset-y-0 -right-1 z-10 hidden w-2 cursor-col-resize touch-none hover:bg-brand/50 lg:block"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          mulai.current = { x: e.clientX, lebar: k.lebar(kol) };
        }}
        onPointerMove={(e) => geser(e, false)}
        onPointerUp={(e) => {
          if (e.clientX !== mulai.current?.x) geser(e, true);
          mulai.current = null;
        }}
        onPointerCancel={() => (mulai.current = null)}
        onDoubleClick={() => k.pas(kol)}
      />
    </th>
  );
}
