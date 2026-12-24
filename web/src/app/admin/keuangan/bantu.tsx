"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Hasil } from "./actions";

/** Jalankan server action, tampilkan hasil sebagai toast / pesan galat. */
export function useAksi() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const jalan = (fn: () => Promise<Hasil>, sukses?: () => void) => {
    setError("");
    start(async () => {
      const r = await fn().catch(() => ({ error: "Koneksi terputus. Cek dulu apakah data sudah tersimpan sebelum mengulang." }) as Hasil);
      if (r.error) return setError(r.error);
      if (r.ok) toast.success(r.ok);
      sukses?.();
      router.refresh();
    });
  };
  return { pending, error, setError, jalan };
}

export function Galat({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
      {children}
    </p>
  );
}

const fmt = (n: number) => (n ? n.toLocaleString("id-ID") : "");
/** Input nominal: menampilkan 1.250.000, nilainya angka. */
export function InputRp({ nilai, onUbah, className = "", kosong = "0", ...p }: { nilai: number; onUbah: (n: number) => void; kosong?: string } & Omit<React.ComponentProps<"input">, "value" | "onChange">) {
  return <input {...p} inputMode="numeric" placeholder={kosong} value={fmt(nilai)} onChange={(e) => onUbah(Math.min(10_000_000_000, Number(e.target.value.replace(/\D/g, "")) || 0))} className={`text-right tabular-nums ${className}`} />;
}
