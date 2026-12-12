import type { Metadata } from "next";
import Link from "next/link";
import { BellOff } from "lucide-react";
import { BackHeader } from "@/components/guru/back-header";
import { listNotifikasi, markAllRead } from "@/lib/repo/notifikasi";
import { requireUser } from "@/lib/session";
import { formatTanggal } from "@/lib/time";

export const metadata: Metadata = { title: "Notifikasi" };

export default async function Notifikasi() {
  const me = await requireUser();
  const list = await listNotifikasi(me.id);
  if (list.some((n) => n.dibaca !== "Ya")) await markAllRead(me.id);

  return (
    <main>
      <BackHeader title="Notifikasi" />
      <ul className="space-y-2 px-4 pt-4">
        {list.length === 0 && (
          <li className="card flex flex-col items-center gap-2 p-8 text-center text-sm text-muted">
            <BellOff className="size-8" /> Belum ada notifikasi.
          </li>
        )}
        {list.map((n) => {
          const body = (
            <>
              <div className="flex items-start gap-2">
                {n.dibaca !== "Ya" && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" aria-label="Baru" />}
                <p className="flex-1 font-semibold">{n.judul}</p>
              </div>
              <p className="mt-1 text-sm text-ink/80">{n.isi}</p>
              <p className="mt-2 text-xs text-muted">
                {formatTanggal(n.dibuat.slice(0, 10))} {n.dibuat.slice(11, 16)}
              </p>
            </>
          );
          return (
            <li key={n.id}>
              {n.link ? (
                <Link href={n.link} prefetch={false} className={`card block p-4 ${n.dibaca !== "Ya" ? "ring-1 ring-brand-200" : ""}`}>
                  {body}
                </Link>
              ) : (
                <div className={`card p-4 ${n.dibaca !== "Ya" ? "ring-1 ring-brand-200" : ""}`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
