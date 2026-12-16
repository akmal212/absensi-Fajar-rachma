"use client";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { Feather, Moon, Sun } from "lucide-react";

const YEAR = 31536000;

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
}

function useLite() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => setOn(document.documentElement.dataset.lite === "1"), []);
  const set = (v: boolean) => {
    setOn(v);
    setCookie("lite", v ? "1" : "0");
    if (v) document.documentElement.setAttribute("data-lite", "1");
    else document.documentElement.removeAttribute("data-lite");
  };
  return [!!on, set] as const;
}

function useDark() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return [
    mounted && resolvedTheme === "dark",
    (v: boolean) => {
      const next = v ? "dark" : "light";
      const el = document.documentElement;
      const calm = el.dataset.lite === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Fade halus lewat View Transitions; tanpa dukungan / mode ringan: ganti langsung.
      if (calm || !document.startViewTransition) return setTheme(next);
      document.startViewTransition(() => flushSync(() => setTheme(next)));
    },
  ] as const;
}

const iconBtn = {
  hero: "bg-white/15 text-white hover:bg-white/25 active:bg-white/30",
  plain: "border border-line bg-surface text-ink hover:bg-surface-2",
} as const;

type Tone = keyof typeof iconBtn;

/** Dua ikon kecil (tema dan animasi) untuk kepala halaman atau pojok layar. */
export function DisplayIcons({ tone = "hero", className = "" }: { tone?: Tone; className?: string }) {
  const [lite, setLite] = useLite();
  const [dark, setDark] = useDark();
  const cls = `pressable grid size-10 place-items-center rounded-full ${iconBtn[tone]}`;
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <button type="button" onClick={() => setLite(!lite)} aria-pressed={lite} aria-label={lite ? "Nyalakan animasi" : "Matikan animasi"} title={lite ? "Mode ringan aktif" : "Matikan animasi"} className={`${cls} ${lite ? "ring-2 ring-current/60" : ""}`}>
        <Feather className="size-[18px]" />
      </button>
      <button type="button" onClick={() => setDark(!dark)} aria-pressed={dark} aria-label={dark ? "Pakai tema terang" : "Pakai tema gelap"} title={dark ? "Tema terang" : "Tema gelap"} className={cls}>
        {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
      </button>
    </div>
  );
}

function SwitchRow({ icon, title, desc, on, onChange }: { icon: React.ReactNode; title: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        <p className="text-xs/4 text-muted">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={title}
        onClick={() => onChange(!on)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-slate-300 dark:bg-slate-600"}`}
      >
        <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

/** Mode Ringan: disimpan di cookie agar server langsung merender versi ringan. */
export function LiteToggle() {
  const [on, set] = useLite();
  return <SwitchRow icon={<Feather className="size-5" />} title="Mode Ringan" desc="Matikan animasi, bayangan dan dekorasi. Cocok untuk HP spek rendah atau sinyal lemah." on={on} onChange={set} />;
}

/** Tema gelap: disimpan oleh next-themes (tanpa kedip saat dimuat). */
export function ThemeToggle() {
  const [on, set] = useDark();
  return <SwitchRow icon={on ? <Moon className="size-5" /> : <Sun className="size-5" />} title="Tema Gelap" desc="Ganti tampilan menjadi gelap. Lebih nyaman di ruangan redup." on={on} onChange={set} />;
}
