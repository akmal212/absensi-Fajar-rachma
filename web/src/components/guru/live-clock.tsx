"use client";
import { useEffect, useState } from "react";

/** Jam berjalan (WIB). Hanya teks — ringan untuk HP spek rendah. */
export function LiveClock({ className }: { className?: string }) {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    const tick = () => setT(fmt.format(new Date()).replace(/\./g, ":"));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={className} suppressHydrationWarning>
      {t ?? "--:--:--"}
    </span>
  );
}
