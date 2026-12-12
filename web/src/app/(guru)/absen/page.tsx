import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { BackHeader } from "@/components/guru/back-header";
import { getAbsensiHari } from "@/lib/repo/absensi";
import { getSettings } from "@/lib/repo/settings";
import { requireUser } from "@/lib/session";
import { formatTanggal, nowParts } from "@/lib/time";
import { AbsenFlow } from "./absen-flow";

export const metadata: Metadata = { title: "Absen" };

export default async function AbsenPage() {
  const me = await requireUser();
  const n = nowParts();
  const [s, today] = await Promise.all([getSettings(), getAbsensiHari(me.id, n.date)]);
  const mode = !today ? "masuk" : !today.jam_pulang ? "pulang" : null;

  return (
    <main>
      <BackHeader title={mode === "pulang" ? "Check out" : "Check in"} />
      <p className="px-5 pt-3 text-sm text-muted">{formatTanggal(n.date, true)}</p>
      {mode ? (
        <AbsenFlow
          mode={mode}
          school={{ lat: s.lat, lng: s.lng, radius: s.radius_meter, maxAccuracy: s.batas_akurasi_gps, outside: s.di_luar_radius }}
        />
      ) : (
        <div className="card mx-4 mt-4 p-6 text-center">
          <CheckCircle2 className="mx-auto size-14 text-brand" />
          <h2 className="mt-2 text-lg font-bold">Absensi hari ini lengkap</h2>
          <p className="mt-1 text-sm text-muted">
            Masuk {today!.jam_masuk.slice(0, 5)} · Pulang {today!.jam_pulang.slice(0, 5)}
          </p>
          <Link href="/riwayat" className="mt-5 inline-block font-semibold text-brand-700">
            Lihat riwayat →
          </Link>
        </div>
      )}
    </main>
  );
}
