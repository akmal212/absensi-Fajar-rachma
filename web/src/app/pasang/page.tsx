import type { Metadata } from "next";
import Link from "next/link";
import { DisplayIcons } from "@/components/ui/display-toggles";
import { getBranding } from "@/lib/repo/settings";

export const metadata: Metadata = { title: "Pasang Aplikasi" };

export default async function Pasang() {
  const b = await getBranding();
  return (
    <main className="mx-auto max-w-sm space-y-4 px-4 py-8">
      <DisplayIcons tone="plain" className="justify-end" />
      <h1 className="text-xl font-bold">Pasang aplikasi {b.name}</h1>
      <p className="text-sm text-muted">Aplikasi ringan (±2 MB). Pembaruan otomatis, tidak perlu mengunduh ulang.</p>

      <section className="card space-y-2 p-4">
        <h2 className="font-semibold">Android</h2>
        <a href="/absensi.apk" download className="block rounded-xl bg-[var(--brand)] px-4 py-3 text-center text-sm font-semibold text-white">
          Unduh aplikasi (APK)
        </a>
        <p className="text-xs text-muted">
          Buka file yang diunduh lalu ketuk Pasang. Bila diminta, izinkan &quot;Pasang dari sumber ini&quot;. Alternatif: buka situs di Chrome, menu ⋮ → Pasang aplikasi.
        </p>
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="font-semibold">iPhone / iPad</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Buka situs ini di <b>Safari</b>.</li>
          <li>Ketuk tombol Bagikan (kotak berpanah ke atas).</li>
          <li>Pilih <b>Tambah ke Layar Utama</b>, lalu Tambah.</li>
        </ol>
      </section>

      <Link href="/login" className="block text-center text-sm text-muted underline">
        Kembali ke halaman masuk
      </Link>
    </main>
  );
}
