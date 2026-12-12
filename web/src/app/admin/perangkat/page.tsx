import type { Metadata } from "next";
import { PageHead, Table, td, th } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { listPegawai } from "@/lib/repo/pegawai";
import { commands, isOnline, listPerangkat } from "@/lib/repo/perangkat";
import { DeviceCard, KlaimForm, type DeviceView } from "./panel";

export const metadata: Metadata = { title: "Hubungkan Perangkat" };
export const dynamic = "force-dynamic";

export default async function PerangkatPage() {
  const [devices, pegawai, logs] = await Promise.all([listPerangkat(true), listPegawai(), db.all("LogDevice", { fresh: true })]);
  const view: DeviceView[] = devices.map((d) => ({
    device_id: d.device_id,
    nama: d.nama,
    lokasi: d.lokasi,
    serial: d.serial,
    status: d.status,
    online: isOnline(d),
    terakhir: d.terakhir_online ? new Date(d.terakhir_online).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) : "",
    firmware: d.firmware,
    perintah: commands(d),
  }));
  const peg = pegawai.filter((p) => p.aktif).map((p) => ({ id: p.id, nama: p.nama, finger_id: p.finger_id }));
  const recent = logs.slice(-15).reverse();

  return (
    <>
      <PageHead title="Hubungkan Perangkat" desc="Mesin absen sidik jari (ESP32 + AS608). Absensi web tetap bisa dipakai tanpa perangkat." />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <KlaimForm />
        <div className="grid content-start gap-4 xl:grid-cols-2">
          {view.length === 0 && <p className="card p-8 text-center text-sm text-muted xl:col-span-2">Belum ada perangkat terhubung.</p>}
          {view.map((d) => (
            <DeviceCard key={d.device_id} d={d} pegawai={peg} />
          ))}
        </div>
      </div>

      <h2 className="mb-3 mt-10 font-semibold">Aktivitas scan terbaru</h2>
      <Table empty={recent.length === 0}>
        <thead>
          <tr>
            <th className={th}>Waktu scan</th>
            <th className={th}>Perangkat</th>
            <th className={th}>Finger</th>
            <th className={th}>Pegawai</th>
            <th className={th}>Hasil</th>
          </tr>
        </thead>
        <tbody>
          {recent.map((l, i) => (
            <tr key={i}>
              <td className={`${td} tabular-nums`}>{l.waktu_scan}</td>
              <td className={td}>{devices.find((d) => d.device_id === l.device_id)?.nama ?? l.device_id}</td>
              <td className={`${td} tabular-nums`}>{l.finger_id}</td>
              <td className={td}>{pegawai.find((p) => p.id === l.pegawai_id)?.nama ?? "—"}</td>
              <td className={`${td} text-muted`}>{l.hasil}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
