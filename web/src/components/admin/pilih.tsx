"use client";
import { createContext, useContext, useEffect, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/admin/dialog";
import { btnGhost } from "@/components/admin/ui";
import { inputCls } from "@/components/ui/form";

/**
 * Pilih banyak baris + hapus massal. Pakai di halaman server:
 *   <PilihProvider ids={semuaIdYangTampil}>
 *     <BilahPilih aksi={hapusX} satuan="data absensi" />
 *     <Table> ... <th><PilihSemua/></th> ... <td><PilihBaris id label/></td> ... </Table>
 *   </PilihProvider>
 * Pilihan disimpan di state React (bukan DOM), dan otomatis dibuang untuk id yang sudah tidak tampil.
 */
type Ctx = { ids: string[]; sel: Set<string>; toggle: (id: string) => void; setAll: (on: boolean) => void; clear: () => void };
const PilihCtx = createContext<Ctx | null>(null);
const useP = () => {
  const c = useContext(PilihCtx);
  if (!c) throw new Error("PilihProvider tidak ditemukan");
  return c;
};

const btnDanger = "pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50";

export function PilihProvider({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const [dipilih, setDipilih] = useState<Set<string>>(new Set());
  // Hanya id yang masih tampil yang dihitung (setelah hapus / ganti filter).
  const ada = new Set(ids);
  const sel = new Set([...dipilih].filter((i) => ada.has(i)));
  const ctx: Ctx = {
    ids,
    sel,
    toggle: (id) =>
      setDipilih((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      }),
    setAll: (on) => setDipilih(on ? new Set(ids) : new Set()),
    clear: () => setDipilih(new Set()),
  };
  return (
    <PilihCtx.Provider value={ctx}>
      <div className={sel.size ? "pb-28 lg:pb-0" : ""}>{children}</div>
    </PilihCtx.Provider>
  );
}

/** Sel checkbox baris: area sentuh 44px, tidak ikut klik elemen lain di baris. */
export function PilihBaris({ id, label }: { id: string; label: string }) {
  const { sel, toggle } = useP();
  return (
    <label className="-m-2 grid size-11 cursor-pointer place-items-center" aria-label={`Pilih ${label}`}>
      <input type="checkbox" checked={sel.has(id)} onChange={() => toggle(id)} className="size-[18px] accent-[var(--brand)]" />
    </label>
  );
}

export function PilihSemua() {
  const { ids, sel, setAll } = useP();
  const semua = ids.length > 0 && sel.size === ids.length;
  return (
    <label className="-m-2 grid size-11 cursor-pointer place-items-center" aria-label="Pilih semua yang tampil">
      <input
        type="checkbox"
        checked={semua}
        ref={(el) => {
          if (el) el.indeterminate = sel.size > 0 && !semua;
        }}
        onChange={() => setAll(!semua)}
        disabled={!ids.length}
        className="size-[18px] accent-[var(--brand)]"
      />
    </label>
  );
}

/** Bilah aksi: di desktop menempel di atas tabel, di HP muncul tetap di bawah layar saat ada yang dipilih. */
export function BilahPilih({ aksi, satuan }: { aksi: (ids: string[]) => Promise<{ ok?: string; error?: string }>; satuan: string }) {
  const { sel, clear } = useP();
  const [open, setOpen] = useState(false);
  const [kata, setKata] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const n = sel.size;
  const banyak = n > 1;

  useEffect(() => {
    if (!open) {
      setKata("");
      setError("");
    }
  }, [open]);
  useEffect(() => {
    if (n === 0) setOpen(false);
  }, [n]);

  const hapus = () => {
    setError("");
    start(async () => {
      const r = await aksi([...sel]);
      if (r.error) return setError(r.error);
      toast.success(r.ok ?? "Terhapus");
      clear();
      setOpen(false);
    });
  };

  return (
    <>
      <div className="mb-3 hidden items-center gap-2 text-sm lg:flex">
        <span className="text-muted">{n ? `${n} dipilih` : "Centang baris untuk menghapus beberapa sekaligus"}</span>
        {n > 0 && (
          <>
            <button type="button" onClick={() => setOpen(true)} className={btnDanger}>
              <Trash2 className="size-4" /> Hapus terpilih ({n})
            </button>
            <button type="button" onClick={clear} className={btnGhost}>
              Batal
            </button>
          </>
        )}
      </div>

      {n > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur lg:hidden">
          <p className="mb-2 text-center text-sm">
            <b>{n}</b> {satuan} dipilih
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={clear} className={`${btnGhost} h-12 flex-1`}>
              Batal
            </button>
            <button type="button" onClick={() => setOpen(true)} className={`${btnDanger} h-12 flex-[2] text-base`}>
              <Trash2 className="size-5" /> Hapus
            </button>
          </div>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`Hapus ${n} ${satuan}?`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            hapus();
          }}
          className="space-y-3"
        >
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">
            Penghapusan <b>permanen</b>: baris ikut terhapus dari Neon dan Google Sheet dan tidak bisa dikembalikan. Jejaknya tetap ada di Log Audit.
          </p>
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
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>
              Batal
            </button>
            <button disabled={pending || (banyak && kata !== "HAPUS")} className={btnDanger}>
              <Trash2 className="size-4" /> {pending ? "Menghapus…" : `Hapus ${n}`}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
