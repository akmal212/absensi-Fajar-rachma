"use client";
import { useState, useTransition } from "react";
import { Database, Loader2, RefreshCw } from "lucide-react";
import { btnGhost, btnPrimary } from "@/components/admin/ui";
import { kosongkanBuffer, sinkronSekarang, type SinkronState } from "./actions";

export function SinkronPanel({ yayasan }: { yayasan: boolean }) {
  const [msg, setMsg] = useState<SinkronState | null>(null);
  const [pending, start] = useTransition();
  const [which, setWhich] = useState<"sync" | "wipe" | null>(null);

  const go = (kind: "sync" | "wipe") =>
    start(async () => {
      if (kind === "wipe" && !confirm("Sinkron ke Google Sheets dulu, lalu kosongkan buffer Neon? Data dimuat ulang dari Sheets saat halaman dibuka.")) return;
      setWhich(kind);
      setMsg(await (kind === "sync" ? sinkronSekarang() : kosongkanBuffer()));
      setWhich(null);
    });

  return (
    <div className="card rise mb-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => go("sync")} disabled={pending} className={btnPrimary}>
          {pending && which === "sync" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
          Sinkron sekarang
        </button>
        {yayasan && (
          <button type="button" onClick={() => go("wipe")} disabled={pending} className={btnGhost}>
            {pending && which === "wipe" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Database className="size-4" aria-hidden />}
            Kosongkan buffer
          </button>
        )}
      </div>
      {msg && (
        <p role="status" className={`mt-3 text-sm ${"error" in msg ? "text-red-700 dark:text-red-300" : "text-brand-700"}`}>
          {"error" in msg ? msg.error : msg.ok}
        </p>
      )}
    </div>
  );
}
