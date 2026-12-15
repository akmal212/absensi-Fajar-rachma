import type { Metadata } from "next";
import { PageHead, Stat } from "@/components/admin/ui";
import { requireStaff } from "@/lib/session";
import { getSyncStatus } from "@/lib/sync";
import { SinkronPanel } from "./panel";

export const metadata: Metadata = { title: "Sinkron Database" };
export const dynamic = "force-dynamic";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) : "Belum pernah";

export default async function SinkronPage() {
  const me = await requireStaff();
  let st: Awaited<ReturnType<typeof getSyncStatus>> | null = null;
  let galat = "";
  try {
    st = await getSyncStatus();
  } catch (e) {
    galat = e instanceof Error ? e.message : "Gagal membaca status";
  }
  if (!st?.enabled) {
    return (
      <>
        <PageHead title="Sinkron Database" desc="Buffer Neon di depan Google Sheets." />
        <div className="card p-5 text-sm text-muted">
          {galat ? `Neon tidak bisa dihubungi. ${galat}` : "Buffer Neon belum aktif. Isi DATABASE_URL di pengaturan Vercel, lalu deploy ulang. Sampai saat itu aplikasi memakai Google Sheets langsung."}
        </div>
      </>
    );
  }
  const l = st.last;
  return (
    <>
      <PageHead
        title="Sinkron Database"
        desc={`Google Sheets tetap data utama. Neon menampung data harian dan disinkronkan tiap ${st.intervalMin} menit. Neon dikosongkan sekali sehari. Kalau Sheets dan aplikasi mengubah baris yang sama, versi Sheets yang dipakai.`}
      />
      <SinkronPanel yayasan={me.role === "yayasan"} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sinkron terakhir" value={<span className="text-base">{fmt(st.lastAt)}</span>} sub={l ? `${l.reason}, ${(l.ms / 1000).toFixed(1)} detik` : undefined} />
        <Stat label="Menunggu dikirim" value={st.pending} tone={st.pending ? "text-amber-700 dark:text-amber-300" : "text-ink"} sub="Baris Neon yang belum ke Sheets" />
        <Stat label="Konflik terakhir" value={l?.conflicts ?? 0} sub="Versi Sheets dipakai" />
        <Stat label="Isi Neon" value={st.rows.toLocaleString("id-ID")} sub={`${(st.bytes / 1024 / 1024).toFixed(1)} MB dari 1 GB. Dikosongkan ${st.lastWipeDate ?? "belum pernah"}`} />
      </div>
      {l?.errors.length ? (
        <div className="card border-red-200 p-4 text-sm text-red-700 dark:text-red-300">
          <b>Galat sinkron terakhir:</b>
          <ul className="mt-1 list-disc pl-5">
            {l.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
