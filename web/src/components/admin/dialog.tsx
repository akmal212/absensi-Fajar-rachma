"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Dialog modal berbasis shadcn/Base UI. API sama dengan versi <dialog> lama. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className={`max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl bg-surface p-5 text-ink ring-line/60 ${wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}
      >
        <DialogHeader className="mb-4 pr-10">
          <DialogTitle className="text-lg leading-snug font-semibold">{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
