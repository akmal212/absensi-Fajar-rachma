import type { Metadata } from "next";
import { PageHead, Table, td, th } from "@/components/admin/ui";
import { listAudit } from "@/lib/repo/audit";
import { requireYayasan } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { ArsipPanel } from "./arsip-panel";

export const metadata: Metadata = { title: "Audit Log" };
export const dynamic = "force-dynamic";

export default async function AuditPage() {
  await requireYayasan();
  const rows = await listAudit(300);
  const today = nowParts().date;
  return (
    <>
      <PageHead title="Audit Log" desc="Catatan perubahan penting oleh admin (300 terakhir). Tidak bisa diubah dari aplikasi. Tiap tanggal 1 log lama diarsipkan otomatis ke email yayasan." />
      <ArsipPanel today={today} monthStart={`${today.slice(0, 7)}-01`} />
      <Table empty={rows.length === 0}>
        <thead>
          <tr>
            <th className={th}>Waktu</th>
            <th className={th}>Admin</th>
            <th className={th}>Aksi</th>
            <th className={th}>Target</th>
            <th className={th}>Sebelum → Sesudah</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className={`${td} whitespace-nowrap tabular-nums`}>{r.waktu}</td>
              <td className={td}>{r.admin}</td>
              <td className={`${td} font-medium`}>{r.aksi}</td>
              <td className={td}>{r.target}</td>
              <td className={`${td} max-w-md break-words font-mono text-[11px] text-muted`}>
                {r.sebelum && <div>− {r.sebelum}</div>}
                {r.sesudah && <div>+ {r.sesudah}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
