"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Dialog modal ringan memakai elemen <dialog> bawaan browser. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.classList.remove("closing");
      d.showModal();
    }
    if (!open && d.open) {
      const calm = document.documentElement.dataset.lite === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (calm) {
        d.close();
        return;
      }
      d.classList.add("closing");
      const done = () => {
        d.removeEventListener("animationend", done);
        clearTimeout(t);
        d.classList.remove("closing");
        if (d.open) d.close();
      };
      const t = setTimeout(done, 260);
      d.addEventListener("animationend", done);
    }
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`dialog-anim m-auto w-[calc(100%-2rem)] ${wide ? "max-w-2xl" : "max-w-md"} rounded-2xl border border-line/60 bg-surface p-0 shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-[2px]`}
    >
      {open && (
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button onClick={onClose} aria-label="Tutup" className="pressable grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink">
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
