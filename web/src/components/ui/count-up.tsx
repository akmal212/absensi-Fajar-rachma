"use client";
import { useEffect, useRef } from "react";

/** Angka berjalan dari 0. Tidak jalan di Mode Ringan atau saat pengguna meminta gerak dikurangi. */
export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || to <= 0) return;
    if (document.documentElement.dataset.lite === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dur = 700;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    el.textContent = "0";
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.textContent = String(to);
    };
  }, [to]);
  return <span ref={ref}>{to}</span>;
}
