import type { Metadata } from "next";
import { BackHeader } from "@/components/guru/back-header";
import { requireUser } from "@/lib/session";
import { nowParts } from "@/lib/time";
import { IzinForm } from "./izin-form";

export const metadata: Metadata = { title: "Ajukan Izin" };

export default async function Ajukan() {
  await requireUser();
  return (
    <main>
      <BackHeader title="Ajukan Izin / Cuti" href="/izin" />
      <div className="px-4 pt-4">
        <section className="card p-4">
          <IzinForm today={nowParts().date} />
        </section>
      </div>
    </main>
  );
}
