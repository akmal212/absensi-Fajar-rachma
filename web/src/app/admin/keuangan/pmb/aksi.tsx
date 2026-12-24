"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CopyPlus } from "lucide-react";
import { Modal } from "@/components/admin/dialog";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { Field, inputCls } from "@/components/ui/form";
import { labelTahun } from "@/lib/pmb/aturan";
import { buatTahun, hapusTahun, ubahStatusTahun } from "../actions";
import { Galat, useAksi } from "../bantu";

export function BuatTahun({ asal, saran }: { asal: string[]; saran: string }) {
  const [open, setOpen] = useState(false);
  const [dari, setDari] = useState(asal[0] ?? "");
  const [awal, setAwal] = useState(+saran.slice(0, 4));
  const { pending, error, jalan } = useAksi();
  const router = useRouter();
  const buat = (ke: string) =>
    jalan(
      () => buatTahun(dari, ke),
      () => router.push(`/admin/keuangan/pmb/${ke}`),
    );
  if (!asal.length)
    return (
      <>
        <Galat>{error}</Galat>
        <button type="button" disabled={pending} onClick={() => buat(saran)} className={btnPrimary}>
          {pending ? "Membuat…" : `Buat PMB ${labelTahun(saran)}`}
        </button>
      </>
    );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
        <CopyPlus className="size-4" /> Salin ke tahun baru
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Salin PMB ke tahun baru">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            buat(`${awal}-${awal + 1}`);
          }}
        >
          <Field label="Salin dari">
            <select value={dari} onChange={(e) => setDari(e.target.value)} className={inputCls}>
              {asal.map((t) => (
                <option key={t} value={t}>
                  {labelTahun(t)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Untuk tahun ajaran" hint={`Menjadi ${awal}/${awal + 1}. Tahun di dokumen dan tanggal gelombang ikut disesuaikan.`}>
            <input type="number" min={2015} max={2098} value={awal} onChange={(e) => setAwal(+e.target.value)} className={inputCls} />
          </Field>
          <Galat>{error}</Galat>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>
              Batal
            </button>
            <button disabled={pending} className={btnPrimary}>
              {pending ? "Menyalin…" : "Buat draf"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function AksiTahun({ id, status, bisaHapus }: { id: string; status: string; bisaHapus: boolean }) {
  const { pending, error, jalan } = useAksi();
  const [yakin, setYakin] = useState(false);
  const router = useRouter();
  return (
    <>
      {status !== "Aktif" && (
        <button type="button" disabled={pending} onClick={() => jalan(() => ubahStatusTahun(id, "Aktif"))} className={btnGhost}>
          Aktifkan
        </button>
      )}
      {bisaHapus && (
        <button type="button" disabled={pending} onClick={() => (yakin ? jalan(() => hapusTahun(id), () => router.push("/admin/keuangan/pmb")) : setYakin(true))} className={`${btnGhost} text-red-600 dark:text-red-300`}>
          {yakin ? "Yakin hapus draf?" : "Hapus"}
        </button>
      )}
      <Galat>{error}</Galat>
    </>
  );
}
