"use client";
import { useTransition } from "react";
import { Plus } from "lucide-react";
import { btnPrimary } from "@/components/admin/ui";
import { buatDaftarGaji } from "./actions";

export function BuatDaftarBtn({ period, label }: { period: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await buatDaftarGaji(period);
          if (r.error) alert(r.error);
        })
      }
      className={btnPrimary}
    >
      <Plus className="size-4" /> {pending ? "Membuat…" : label}
    </button>
  );
}
