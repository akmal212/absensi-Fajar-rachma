"use client";
import { useEffect, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/admin/dialog";
import { btnGhost } from "@/components/admin/ui";
import { inputCls } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { hapusPegawai } from "./actions";

const btnDanger = "pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50";

/** Dialog konfirmasi: password akun yayasan wajib; untuk lebih dari satu orang juga ketik HAPUS. */
function HapusDialog({ ids, judul, open, onClose }: { ids: string[]; judul: string; open: boolean; onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [kata, setKata] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const banyak = ids.length > 1;

  useEffect(() => {
    if (!open) {
      setPassword("");
      setKata("");
      setError("");
    }
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title={judul}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            const r = await hapusPegawai(ids, password);
            if (r.error) return setError(r.error);
            toast.success(r.ok);
            onClose();
          });
        }}
        className="space-y-3"
      >
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
          Penghapusan <b>permanen</b>: data pegawai beserta seluruh absensi, izin, gaji, dan notifikasinya ikut terhapus dari sheet dan tidak bisa dikembalikan. Akunmu sendiri tidak ikut dihapus.
        </p>
        <label className="block text-sm font-medium">
          Password akunmu (yayasan)
          <div className="mt-1"><PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></div>
        </label>
        {banyak && (
          <label className="block text-sm font-medium">
            Ketik <code>HAPUS</code> untuk melanjutkan
            <input value={kata} onChange={(e) => setKata(e.target.value)} autoComplete="off" className={`${inputCls} mt-1`} />
          </label>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={btnGhost}>
            Batal
          </button>
          <button disabled={pending || !password || (banyak && kata !== "HAPUS")} className={btnDanger}>
            <Trash2 className="size-4" /> {pending ? "Menghapus…" : banyak ? `Hapus ${ids.length} pegawai` : "Hapus"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function HapusBtn({ id, nama }: { id: string; nama: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15" aria-label={`Hapus ${nama}`} title="Hapus pegawai">
        <Trash2 className="size-4" />
      </button>
      <HapusDialog ids={[id]} judul={`Hapus ${nama}?`} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Kotak centang di baris tabel (dibaca langsung dari DOM oleh BilahHapusMassal). */
export function PilihBaris({ id, nama }: { id: string; nama: string }) {
  return <input type="checkbox" data-pilih-pegawai value={id} aria-label={`Pilih ${nama}`} className="size-4 accent-[var(--brand)]" />;
}

const semuaCentang = () => Array.from(document.querySelectorAll<HTMLInputElement>("input[data-pilih-pegawai]"));

/**
 * Bilah aksi massal. "Pilih semua guru & admin" mencentang semua baris non-yayasan yang tampil;
 * `idsSemua` = id semua guru/admin (termasuk yang tersaring/nonaktif) untuk opsi "Hapus semua".
 */
export function BilahHapusMassal({ idsSemua }: { idsSemua: string[] }) {
  const [terpilih, setTerpilih] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"pilih" | "semua">("pilih");

  useEffect(() => {
    const baca = () => setTerpilih(semuaCentang().filter((c) => c.checked).map((c) => c.value));
    document.addEventListener("change", baca);
    return () => document.removeEventListener("change", baca);
  }, []);

  useEffect(() => {
    if (open) return;
    // Setelah dialog ditutup (mungkin ada baris yang terhapus), baca ulang centang yang tersisa.
    const t = setTimeout(() => setTerpilih(semuaCentang().filter((c) => c.checked).map((c) => c.value)), 600);
    return () => clearTimeout(t);
  }, [open]);

  const ids = mode === "semua" ? idsSemua : terpilih;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        className={btnGhost}
        onClick={() => {
          const cs = semuaCentang();
          const semua = cs.length > 0 && cs.every((c) => c.checked);
          cs.forEach((c) => (c.checked = !semua));
          setTerpilih(semua ? [] : cs.map((c) => c.value));
        }}
      >
        Pilih / batal pilih semua yang tampil
      </button>
      <button
        type="button"
        disabled={!terpilih.length}
        className={btnDanger}
        onClick={() => {
          setMode("pilih");
          setOpen(true);
        }}
      >
        <Trash2 className="size-4" /> Hapus terpilih ({terpilih.length})
      </button>
      <button
        type="button"
        disabled={!idsSemua.length}
        className={`${btnGhost} text-red-600`}
        onClick={() => {
          setMode("semua");
          setOpen(true);
        }}
      >
        Hapus semua guru &amp; admin ({idsSemua.length})
      </button>
      <HapusDialog ids={ids} judul={mode === "semua" ? `Hapus semua guru & admin (${ids.length})?` : `Hapus ${ids.length} pegawai terpilih?`} open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
