import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { getBranding } from "@/lib/repo/settings";
import { namaApp } from "@/lib/ui";
import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const b = await getBranding();
  return {
    title: { default: namaApp(b.name), template: `%s · ${b.name}` },
    description: `Sistem absensi & gaji ${b.name}`,
    manifest: "/manifest.webmanifest",
    icons: { icon: b.logo, apple: b.logo },
    appleWebApp: { capable: true, title: b.name, statusBarStyle: "default" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const b = await getBranding();
  return { themeColor: b.color, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

/**
 * Deteksi otomatis HP spek rendah sebelum halaman tampil (tanpa kedip):
 * RAM ≤ 2 GB, mode hemat data, atau jaringan 2G/3G → Mode Ringan aktif.
 * Pilihan manual pengguna (cookie "lite") selalu diutamakan.
 */
const liteScript = `(function(){try{var d=document.documentElement;if(/(?:^|; )lite=/.test(document.cookie))return;var n=navigator,c=n.connection||{},low=(n.deviceMemory&&n.deviceMemory<=2)||c.saveData||/(^|-)2g|3g/.test(c.effectiveType||"")||(n.hardwareConcurrency&&n.hardwareConcurrency<=2);if(low)d.setAttribute("data-lite","1");}catch(e){}})();`;

const swScript = `if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})});`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [b, jar] = await Promise.all([getBranding(), cookies()]);
  const lite = jar.get("lite")?.value === "1";
  return (
    <html lang="id" data-lite={lite ? "1" : undefined} style={{ ["--brand" as string]: b.color }} className={`font-sans ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: liteScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
        <script dangerouslySetInnerHTML={{ __html: swScript }} />
      </body>
    </html>
  );
}
