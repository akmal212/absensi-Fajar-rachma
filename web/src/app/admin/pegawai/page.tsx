import type { Metadata } from "next";
import Link from "next/link";
import { Upload } from "lucide-react";
import { btnGhost, inputSm, PageHead, Table, td, th } from "@/components/admin/ui";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { listPegawai, maskRekening } from "@/lib/repo/pegawai";
import { hasGajiAccess, requireStaff } from "@/lib/session";
import { UnitBadge } from "@/components/ui/unit-badge";
import { fileUrl } from "@/lib/ui";
import { PegawaiEditor, ResetPasswordBtn } from "./editor";
import { BilahHapusMassal, HapusBtn, PilihBaris } from "./hapus";

export const metadata: Metadata = { title: "Pegawai" };

export default async function PegawaiPage({ searchParams }: { searchParams: Promise<{ q?: string; nonaktif?: string; role?: string; u?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").toLowerCase();
  const role = ["yayasan", "admin", "guru"].includes(sp.role ?? "") ? sp.role : "";
  const unit = ["TK", "KB", "TPQ"].includes(sp.u ?? "") ? sp.u : "";
  const rank: Record<string, number> = { yayasan: 0, admin: 1, guru: 2 };
  const me = await requireStaff();
  const yayasan = me.role === "yayasan";
  const lihatRekening = await hasGajiAccess(me);
  const all = await listPegawai();
  const list = all
    .filter((p) => (sp.nonaktif ? true : p.aktif))
    .filter((p) => !q || `${p.nama} ${p.id_login} ${p.jabatan}`.toLowerCase().includes(q))
    .filter((p) => !role || p.role === role)
    .filter((p) => !unit || p.unit === unit)
    .sort((a, b) => (rank[a.role] ?? 3) - (rank[b.role] ?? 3) || a.nama.localeCompare(b.nama));

  return (
    <>
      <PageHead title="Pegawai" desc={`${all.filter((p) => p.aktif).length} aktif. Data tersimpan di sheet Pegawai dan bisa diedit langsung di sana.`}>
        <Link href="/admin/pegawai/import" className={btnGhost}>
          <Upload className="size-4" /> Import CSV
        </Link>
        <PegawaiEditor bisaAturRole={yayasan} tampilRekening={lihatRekening} />
      </PageHead>
      <form className="mb-4 flex flex-wrap items-center gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Cari nama / ID…" className={`${inputSm} w-64`} />
        <select name="role" defaultValue={role} aria-label="Filter role" className={`${inputSm} w-36`}>
          <option value="">Semua role</option>
          <option value="yayasan">Yayasan</option>
          <option value="admin">Admin</option>
          <option value="guru">Guru</option>
        </select>
        <select name="u" defaultValue={unit} aria-label="Filter unit" className={`${inputSm} w-32`}>
          <option value="">Semua unit</option>
          <option value="TK">TK</option>
          <option value="KB">KB</option>
          <option value="TPQ">TPQ</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="nonaktif" value="1" defaultChecked={!!sp.nonaktif} className="size-4 accent-[var(--brand)]" /> Tampilkan nonaktif
        </label>
        <button className={btnGhost}>Cari</button>
      </form>
      {yayasan && <BilahHapusMassal idsSemua={all.filter((x) => x.role !== "yayasan" && x.id !== me.id).map((x) => x.id)} />}
      <Table empty={list.length === 0}>
        <thead>
          <tr>
            {yayasan && <th className={th}></th>}
            <th className={th}>Nama</th>
            <th className={th}>ID</th>
            <th className={th}>Unit</th>
            <th className={th}>Role</th>
            <th className={th}>Login</th>
            <th className={th}>Rekening</th>
            <th className={th}>Finger</th>
            <th className={th}>Status</th>
            <th className={th}></th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id} className={p.aktif ? "" : "opacity-60"}>
              {yayasan && <td className={td}>{p.id !== me.id && <PilihBaris id={p.id} nama={p.nama} />}</td>}
              <td className={td}>
                <div className="flex items-center gap-2.5">
                  <Avatar name={p.nama} src={fileUrl(p.foto_profil)} size={34} />
                  <div>
                    <p className="font-medium">{p.nama}</p>
                    <p className="text-xs text-muted">{p.jabatan}</p>
                  </div>
                </div>
              </td>
              <td className={`${td} tabular-nums`}>{p.id_login}</td>
              <td className={td}>{p.unit ? <UnitBadge kode={p.unit} /> : <span className="text-muted">—</span>}</td>
              <td className={td}>{p.role === "yayasan" ? <Badge tone="Tepat">Yayasan</Badge> : p.role === "admin" ? <Badge tone="Perlu Review">Admin</Badge> : "Guru"}</td>
              <td className={`${td} text-xs`}>
                {p.password_hash ? "Password" : <span className="text-amber-700 dark:text-amber-300">Password = ID</span>}
                {p.email_google && <span className="block text-muted">{p.email_google}</span>}
              </td>
              <td className={`${td} text-xs`}>{p.no_rekening ? `${p.bank} ${lihatRekening ? p.no_rekening : maskRekening(p.no_rekening)}` : <span className="text-amber-700 dark:text-amber-300">Belum diisi</span>}</td>
              <td className={`${td} tabular-nums`}>{p.finger_id || "—"}</td>
              <td className={td}>{p.aktif ? <Badge tone="Tepat">Aktif</Badge> : <Badge tone="Ditolak">Nonaktif</Badge>}</td>
              <td className={td}>
                {yayasan || p.role === "guru" ? (
                  <div className="flex">
                    <PegawaiEditor
                      bisaAturRole={yayasan}
                      tampilRekening={lihatRekening}
                      p={{
                        id: p.id, id_login: p.id_login, nama: p.nama, jabatan: p.jabatan, role: p.role, email_google: p.email_google, email_notifikasi: p.email_notifikasi,
                        bank: lihatRekening ? p.bank : "", no_rekening: lihatRekening ? p.no_rekening : "", nama_pemilik_rekening: lihatRekening ? p.nama_pemilik_rekening : "",
                        finger_id: p.finger_id, device_id: p.device_id, aktif: p.aktif, unit: p.unit,
                      }}
                    />
                    <ResetPasswordBtn id={p.id} nama={p.nama} />
                    {yayasan && p.id !== me.id && <HapusBtn id={p.id} nama={p.nama} />}
                  </div>
                ) : (
                  <span className="text-xs text-muted">Hanya yayasan</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
