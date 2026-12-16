/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Stat, Table, td, th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { listAbsensi } from "@/lib/repo/absensi";
import { izinOn, listIzin } from "@/lib/repo/izin";
import { listPegawai } from "@/lib/repo/pegawai";
import { isOnline, listPerangkat } from "@/lib/repo/perangkat";
import { UnitFilter, validUnit } from "@/components/admin/unit-filter";
import { getSettings, isHariKerja, listUnit, settingsFor } from "@/lib/repo/settings";
import { formatTanggal, nowParts, toMinutes } from "@/lib/time";
import { fileUrl, labelJenis } from "@/lib/ui";

export const metadata: Metadata = { title: "Dashboard Admin" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  const unit = validUnit((await searchParams).u);
  const n = nowParts();
  const [s, pegawai, absen, izin, devices] = await Promise.all([
    getSettings(),
    listPegawai(),
    listAbsensi({ from: n.date, to: n.date }),
    listIzin(),
    listPerangkat(),
  ]);
  const units = await listUnit(s);
  const dalamUnit = (p: { unit: string }) => !unit || p.unit === unit;
  const kerjaHariIni = (p: { unit: string }) => isHariKerja(settingsFor(s, units, p.unit), n.date, n.isoDay);
  const aktifSemua = pegawai.filter((p) => p.aktif && p.role === "guru" && dalamUnit(p));
  const idDalamUnit = new Set(pegawai.filter(dalamUnit).map((p) => p.id));
  const absenSemua = absen;
  const aktif = aktifSemua;
  const sudah = new Set(absenSemua.map((a) => a.pegawai_id));
  const izinHariIni = aktif.filter((p) => !sudah.has(p.id) && izinOn(izin, p.id, n.date));
  const belum = aktif.filter((p) => !sudah.has(p.id) && !izinOn(izin, p.id, n.date) && kerjaHariIni(p));
  const absenU = absenSemua.filter((a) => idDalamUnit.has(a.pegawai_id));
  const telat = absenU.filter((a) => a.status_masuk === "Telat").length;
  const review = absenU.filter((a) => a.status_masuk === "Perlu Review" || a.status_pulang === "Perlu Review").length;
  const menunggu = izin.filter((i) => i.status === "Menunggu").length;
  const online = devices.filter((d) => d.status === "Aktif" && isOnline(d)).length;
  const unitTampil = unit ? units.filter((u) => u.kode === unit) : units;
  const kerja = unitTampil.some((u) => isHariKerja(settingsFor(s, units, u.kode), n.date, n.isoDay)) || (!unit && isHariKerja(s, n.date, n.isoDay));
  const lewatJamMasuk = unitTampil.some((u) => n.minutes > toMinutes(u.jam_masuk) + u.toleransi_telat_menit);

  return (
    <>
      <PageHead title="Dashboard" desc={`${formatTanggal(n.date, true)}${kerja ? "" : ` · Hari libur${s.libur[n.date] ? ` (${s.libur[n.date]})` : ""}`}`}>
        <UnitFilter base="/admin" aktif={unit} />
      </PageHead>

      <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Hadir" value={absenU.length} tone="text-brand-700" sub={`dari ${aktif.length} guru aktif`} />
        <Stat label="Telat" value={telat} tone="text-amber-600 dark:text-amber-300" />
        <Stat label="Belum absen" value={belum.length} tone={lewatJamMasuk && kerja ? "text-red-600 dark:text-red-300" : "text-ink"} />
        <Stat label="Izin/Sakit" value={izinHariIni.length} tone="text-sky-700 dark:text-sky-300" />
        <Link href="/admin/izin" className="contents">
          <Stat label="Pengajuan menunggu" value={menunggu} tone={menunggu ? "text-violet-700 dark:text-violet-300" : "text-ink"} sub="Klik untuk proses" />
        </Link>
        <Link href="/admin/perangkat" className="contents">
          <Stat label="Perangkat online" value={`${online}/${devices.filter((d) => d.status === "Aktif").length}`} sub="Fingerprint ESP32" />
        </Link>
      </div>

      {review > 0 && (
        <Link href={`/admin/absensi?d=${n.date}`} className="mt-4 block rounded-xl bg-violet-50 dark:bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-800 dark:text-violet-300">
          {review} absensi hari ini perlu direview (di luar radius). Lihat →
        </Link>
      )}

      <div className="mt-6 grid gap-6 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Absensi hari ini</h2>
            <Link href="/admin/absensi" className="text-sm font-medium text-brand-700">
              Semua data →
            </Link>
          </div>
          <Table empty={absenU.length === 0}>
            <thead>
              <tr>
                <th className={th}>Nama</th>
                <th className={th}>Masuk</th>
                <th className={th}>Pulang</th>
                <th className={th}>Metode</th>
                <th className={th}>Foto</th>
              </tr>
            </thead>
            <tbody>
              {absenU.map((a) => (
                <tr key={a.id}>
                  <td className={`${td} font-medium`}>{a.nama}</td>
                  <td className={td}>
                    <span className="mr-2 tabular-nums">{a.jam_masuk.slice(0, 5)}</span>
                    <Badge>{a.status_masuk}</Badge>
                  </td>
                  <td className={td}>
                    {a.jam_pulang ? (
                      <>
                        <span className="mr-2 tabular-nums">{a.jam_pulang.slice(0, 5)}</span>
                        <Badge>{a.status_pulang}</Badge>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className={`${td} text-muted`}>{a.metode_masuk}</td>
                  <td className={td}>
                    <div className="flex gap-1">
                      {[a.foto_masuk, a.foto_pulang].filter(Boolean).map((f) => (
                        <a key={f} href={fileUrl(f)} target="_blank" rel="noreferrer">
                          <img src={fileUrl(f)} alt="" loading="lazy" className="size-9 rounded-lg object-cover" />
                        </a>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>

        <section>
          <h2 className="mb-3 font-semibold">Belum absen ({belum.length})</h2>
          <ul className="card divide-y divide-line">
            {belum.length === 0 && <li className="p-4 text-sm text-muted">Semua guru sudah absen 🎉</li>}
            {belum.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="font-medium">{p.nama}</span>
                <span className="text-xs text-muted">{p.jabatan}</span>
              </li>
            ))}
          </ul>
          {izinHariIni.length > 0 && (
            <>
              <h2 className="mb-3 mt-6 font-semibold">Izin hari ini</h2>
              <ul className="card divide-y divide-line">
                {izinHariIni.map((p) => (
                  <li key={p.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="font-medium">{p.nama}</span>
                    <Badge>{labelJenis(izinOn(izin, p.id, n.date)!.jenis)}</Badge>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}
