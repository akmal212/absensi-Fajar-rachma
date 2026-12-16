import type { Metadata } from "next";
import { AreaLock } from "@/components/admin/area-lock";
import { PageHead, Stat } from "@/components/admin/ui";
import { UnitFilter, validUnit } from "@/components/admin/unit-filter";
import { MonthNav, validPeriod } from "@/components/ui/month-nav";
import { listAbsensi } from "@/lib/repo/absensi";
import { listGaji, money, pastikanDaftarGaji } from "@/lib/repo/gaji";
import { listIzin } from "@/lib/repo/izin";
import { listPegawai } from "@/lib/repo/pegawai";
import { getSettings, listUnit } from "@/lib/repo/settings";
import { rekapPeriode } from "@/lib/rekap";
import { hasGajiAccess, requireStaff } from "@/lib/session";
import { formatPeriode, nowParts, rupiah } from "@/lib/time";
import { fileUrl } from "@/lib/ui";
import { BuatDaftarBtn } from "./buat";
import { GajiTable, type GajiRow } from "./gaji-table";

export const metadata: Metadata = { title: "Gaji" };

export default async function AdminGaji({ searchParams }: { searchParams: Promise<{ p?: string; u?: string }> }) {
  const n = nowParts();
  const sp = await searchParams;
  const period = validPeriod(sp.p, n.period);
  const unit = validUnit(sp.u);
  const me = await requireStaff();
  if (!(await hasGajiAccess(me))) {
    return (
      <>
        <PageHead title="Gaji" desc="Hanya yayasan yang dapat melihat dan mengubah gaji." />
        <AreaLock judul="Bagian gaji terkunci" />
      </>
    );
  }
  // Daftar bulan berjalan dibuat otomatis (Belum Dibayar) bila belum ada. Bulan lama tidak disentuh.
  if (period >= n.period) await pastikanDaftarGaji(period);
  const [rows, pegawai, s, absensi, izin] = await Promise.all([
    listGaji({ periode: period }),
    listPegawai(),
    getSettings(),
    listAbsensi({ from: `${period}-01`, to: `${period}-31` }),
    listIzin(),
  ]);
  const rekap = new Map(rekapPeriode(period, pegawai, absensi, izin, s, n.date, await listUnit(s)).map((r) => [r.pegawai.id, r]));
  const missing = pegawai.filter((p) => p.aktif && !rows.some((r) => r.pegawai_id === p.id)).length;

  const unitDari = (id: string) => pegawai.find((x) => x.id === id)?.unit ?? "";
  const data: GajiRow[] = rows
    .filter((g) => !unit || unitDari(g.pegawai_id) === unit)
    .map((g) => {
    const p = pegawai.find((x) => x.id === g.pegawai_id);
    const r = rekap.get(g.pegawai_id);
    return {
      id: g.id,
      nama: p?.nama ?? g.nama,
      unit: p?.unit ?? "",
      jabatan: p?.jabatan ?? "",
      gaji_pokok: money(g.gaji_pokok),
      tunjangan: money(g.tunjangan),
      potongan: money(g.potongan),
      keterangan_potongan: g.keterangan_potongan,
      total: money(g.total),
      // Rekening: pakai snapshot di baris gaji; jika kosong, data terbaru pegawai.
      bank: g.bank || p?.bank || "",
      no_rekening: g.no_rekening || p?.no_rekening || "",
      nama_pemilik_rekening: g.nama_pemilik_rekening || p?.nama_pemilik_rekening || "",
      status: g.status,
      tgl_transfer: g.tgl_transfer,
      bukti: g.bukti_transfer ? fileUrl(g.bukti_transfer) : "",
      info: r ? `Hadir ${r.hadir} · Telat ${r.telat} · Izin ${r.acara + r.sakit} · Alpa ${r.alpa}` : "",
    };
  });
  const total = data.reduce((a, r) => a + r.total, 0);
  const sudah = data.filter((r) => r.status === "Sudah Ditransfer");

  return (
    <>
      <PageHead title="Gaji" desc="Centang pegawai yang gajinya sudah dibayar (amplop atau transfer), lalu tandai. Pegawai mendapat notifikasi.">
        <div className="w-full sm:w-72">
          <MonthNav period={period} base="/admin/gaji" extra={unit ? `&u=${unit}` : ""} />
        </div>
      </PageHead>

      <div className="mb-4">
        <UnitFilter base="/admin/gaji" aktif={unit} params={{ p: period }} />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={`Total gaji ${formatPeriode(period)}`} value={<span className="text-xl sm:text-2xl">{rupiah(total)}</span>} />
        <Stat label="Pegawai" value={data.length} />
        <Stat label="Sudah ditransfer" value={sudah.length} tone="text-brand-700" sub={rupiah(sudah.reduce((a, r) => a + r.total, 0))} />
        <Stat label="Belum dibayar" value={data.length - sudah.length} tone={data.length - sudah.length ? "text-amber-600 dark:text-amber-300" : "text-ink"} />
      </div>

      {(rows.length === 0 || missing > 0) && (
        <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm">
            {rows.length === 0
              ? `Belum ada daftar gaji untuk ${formatPeriode(period)}. Nominal akan disalin dari bulan sebelumnya.`
              : `${missing} pegawai aktif belum ada di daftar bulan ini.`}
          </p>
          <BuatDaftarBtn period={period} label={rows.length === 0 ? "Buat daftar gaji" : "Tambahkan yang belum ada"} />
        </div>
      )}

      {rows.length > 0 && <GajiTable rows={data} />}
      <p className="mt-3 text-xs text-muted">Nominal juga bisa diedit langsung di sheet &quot;Gaji&quot; (kolom total dihitung ulang saat disimpan dari web).</p>
    </>
  );
}
