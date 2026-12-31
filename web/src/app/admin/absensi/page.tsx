/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { BilahPilih, PilihBaris, PilihProvider, PilihSemua } from "@/components/admin/pilih";
import { btnGhost, inputSm, PageHead, Table, td, th } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { listAbsensi } from "@/lib/repo/absensi";
import { listPegawai } from "@/lib/repo/pegawai";
import { requireStaff } from "@/lib/session";
import { formatTanggal, nowParts } from "@/lib/time";
import { fileUrl } from "@/lib/ui";
import { hapusAbsensi } from "./actions";
import { AbsensiEditor } from "./editor";

export const metadata: Metadata = { title: "Data Absensi" };

const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

function Loc({ lat, lng, jarak }: { lat: string; lng: string; jarak: string }) {
  if (!lat) return null;
  return (
    <a href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-xs text-brand-700 hover:underline">
      <MapPin className="size-3" />
      {jarak} m
    </a>
  );
}

export default async function AdminAbsensi({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; pid?: string; st?: string; u?: string }> }) {
  const me = await requireStaff();
  const bisaEdit = me.role === "yayasan";
  const sp = await searchParams;
  const n = nowParts();
  const from = isDate(sp.from) ? sp.from! : n.date;
  const to = isDate(sp.to) ? sp.to! : from;
  const [rows, pegawai] = await Promise.all([listAbsensi({ from, to, pegawaiId: sp.pid || undefined }), listPegawai()]);
  const unit = ["TK", "KB", "TPQ"].includes(sp.u ?? "") ? sp.u! : "";
  const idUnit = new Set(pegawai.filter((p) => !unit || p.unit === unit).map((p) => p.id));
  const namaDari = new Map(pegawai.map((p) => [p.id, p.nama]));
  const list = rows.filter((r) => idUnit.has(r.pegawai_id)).filter((r) => !sp.st || r.status_masuk === sp.st || r.status_pulang === sp.st);
  const peg = pegawai.filter((p) => p.aktif).map((p) => ({ id: p.id, nama: p.nama }));

  return (
    <>
      <PageHead title="Data Absensi" desc={from === to ? formatTanggal(from, true) : `${formatTanggal(from)} – ${formatTanggal(to)}`}>
        {bisaEdit && <AbsensiEditor pegawai={peg} date={from} />}
      </PageHead>

      <form className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted">Dari</span>
          <input type="date" name="from" defaultValue={from} className={inputSm} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted">Sampai</span>
          <input type="date" name="to" defaultValue={to} className={inputSm} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted">Unit</span>
          <select name="u" defaultValue={unit} className={inputSm}>
            <option value="">Semua</option>
            <option value="TK">TK</option>
            <option value="KB">KB</option>
            <option value="TPQ">TPQ</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted">Pegawai</span>
          <select name="pid" defaultValue={sp.pid ?? ""} className={inputSm}>
            <option value="">Semua</option>
            {pegawai.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted">Status</span>
          <select name="st" defaultValue={sp.st ?? ""} className={inputSm}>
            <option value="">Semua</option>
            <option>Telat</option>
            <option>Pulang Cepat</option>
            <option>Perlu Review</option>
          </select>
        </label>
        <button className={btnGhost}>Terapkan</button>
      </form>

      <PilihProvider ids={bisaEdit ? list.map((a) => a.id) : []}>
      {bisaEdit && <BilahPilih aksi={hapusAbsensi} satuan="data absensi" />}
      <Table empty={list.length === 0}>
        <thead>
          <tr>
            {bisaEdit && (
              <th className={`${th} w-12`}>
                <PilihSemua />
              </th>
            )}
            <th className={th}>Tanggal</th>
            <th className={th}>Nama</th>
            <th className={th}>Masuk</th>
            <th className={th}>Pulang</th>
            <th className={th}>Foto</th>
            <th className={th}>Keterangan</th>
            <th className={th}></th>
          </tr>
        </thead>
        <tbody>
          {list.map((a) => (
            <tr key={a.id}>
              {bisaEdit && (
                <td className={`${td} w-12`}>
                  <PilihBaris id={a.id} label={`absensi ${namaDari.get(a.pegawai_id) ?? a.nama} ${a.tanggal}`} />
                </td>
              )}
              <td className={`${td} whitespace-nowrap`}>{formatTanggal(a.tanggal)}</td>
              <td className={`${td} font-medium`}>{namaDari.get(a.pegawai_id) ?? a.nama}</td>
              <td className={td}>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums">{a.jam_masuk.slice(0, 5)}</span>
                  <Badge>{a.status_masuk}</Badge>
                </div>
                <div className="mt-0.5 flex gap-2 text-xs text-muted">
                  {a.metode_masuk} <Loc lat={a.lat_masuk} lng={a.lng_masuk} jarak={a.jarak_masuk_m} />
                </div>
              </td>
              <td className={td}>
                {a.jam_pulang ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums">{a.jam_pulang.slice(0, 5)}</span>
                      <Badge>{a.status_pulang}</Badge>
                    </div>
                    <div className="mt-0.5 flex gap-2 text-xs text-muted">
                      {a.metode_pulang} <Loc lat={a.lat_pulang} lng={a.lng_pulang} jarak={a.jarak_pulang_m} />
                    </div>
                  </>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className={td}>
                <div className="flex gap-1">
                  {[a.foto_masuk, a.foto_pulang].filter(Boolean).map((f) => (
                    <a key={f} href={fileUrl(f)} target="_blank" rel="noreferrer" title="Buka foto">
                      <img src={fileUrl(f)} alt="" loading="lazy" className="size-11 rounded-lg object-cover" />
                    </a>
                  ))}
                </div>
              </td>
              <td className={`${td} min-w-[180px] max-w-[260px] text-xs break-words`}>{a.keterangan.split("; ").map((k, i) => (k ? <p key={i}>{k}</p> : null))}</td>
              <td className={td}>
                {bisaEdit && <AbsensiEditor rec={a} pegawai={peg} date={a.tanggal} />}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      </PilihProvider>
      <p className="mt-3 text-xs text-muted">{list.length} data. Foto juga tersimpan di Google Drive folder &quot;Foto Absensi&quot;.</p>
    </>
  );
}
