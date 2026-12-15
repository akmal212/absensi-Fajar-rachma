"use client";
import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { btn } from "@/components/admin/ui";
import { prosesIzin } from "./actions";

export function ProsesIzin({ id }: { id: string }) {
  const [catatan, setCatatan] = useState("");
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const go = (s: "Disetujui" | "Ditolak") =>
    start(async () => {
      const r = await prosesIzin(id, s, catatan);
      if (r.error) setErr(r.error);
    });
  return (
    <div className="mt-3 space-y-2">
      <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Catatan untuk guru (opsional)" className="h-10 w-full rounded-xl border border-line px-3 text-sm outline-none focus:border-brand" />
      <div className="flex gap-2">
        <button disabled={pending} onClick={() => go("Ditolak")} className={`${btn} flex-1 border border-red-200 bg-surface text-red-600 dark:text-red-300`}>
          <X className="size-4" /> Tolak
        </button>
        <button disabled={pending} onClick={() => go("Disetujui")} className={`${btn} flex-1 bg-brand text-white`}>
          <Check className="size-4" /> Setujui
        </button>
      </div>
      {err && <p className="text-sm text-red-600 dark:text-red-300">{err}</p>}
    </div>
  );
}
