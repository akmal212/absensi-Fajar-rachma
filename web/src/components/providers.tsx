"use client";
import { useEffect, useState } from "react";
import { ThemeProvider } from "next-themes";
import { LazyMotion, MotionConfig, domMax } from "motion/react";
import { Toaster } from "@/components/ui/sonner";

/** Mode Ringan (data-lite di <html>) mematikan animasi JS juga, dan ikut berubah saat tombolnya diklik. */
function useLiteMode() {
  const [lite, setLite] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setLite(el.dataset.lite === "1");
    read();
    const mo = new MutationObserver(read);
    mo.observe(el, { attributes: true, attributeFilter: ["data-lite"] });
    return () => mo.disconnect();
  }, []);
  return lite;
}

/**
 * Tema: next-themes menulis data-theme="dark" di <html> (cocok dengan CSS yang ada).
 * Motion: mengikuti prefers-reduced-motion dan Mode Ringan.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const lite = useLiteMode();
  return (
    <ThemeProvider attribute="data-theme" value={{ light: "light", dark: "dark" }} defaultTheme="system" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion={lite ? "always" : "user"} transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}>
        <LazyMotion features={domMax} strict>
          {children}
          <Toaster position="top-center" duration={3000} visibleToasts={3} />
        </LazyMotion>
      </MotionConfig>
    </ThemeProvider>
  );
}
