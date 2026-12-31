import type { Metadata } from "next";
import { PageHead } from "@/components/admin/ui";
import { validPeriod } from "@/components/ui/month-nav";
import { db, type Row } from "@/lib/db";
import { susunAcara, type Hari } from "@/lib/kalender";
import { requireStaff } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { Kalender } from "./kalender";

export const metadata: Metadata = { title: "Kalender" };
export const dynamic = "force-dynamic";

const sah = (r: Row) => /^\d{4}-\d{2}-\d{2}$/.test(r.tanggal ?? "");

export default async function HalamanKalender({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  await requireStaff();
  const n = nowParts();
  const p = (await searchParams).p;
  // Bulan di luar 01-12 akan membuat perhitungan tanggal gagal.
  const period = validPeriod(/-(0[1-9]|1[0-2])$/.test(p ?? "") ? p : undefined, n.period);
  const [libur, agenda] = await Promise.all([db.all("Libur"), db.all("Agenda")]);
  const hari: Hari[] = [
    ...libur.filter((r) => sah(r) && r.sumber !== "dihapus").map((r) => ({ jenis: "libur" as const, judul: (r.keterangan ?? "").trim() || "Libur", tanggal: r.tanggal, api: r.sumber === "api" })),
    ...agenda.filter((r) => sah(r) && r.judul).map((r) => ({ jenis: "agenda" as const, judul: r.judul.trim(), tanggal: r.tanggal })),
  ];
  return (
    <>
      <PageHead title="Kalender" desc="Libur tidak dihitung Alpa. Agenda hanya catatan, hari itu tetap masuk." />
      <Kalender period={period} today={n.date} acara={susunAcara(hari)} />
    </>
  );
}
