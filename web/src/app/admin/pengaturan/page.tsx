import type { Metadata } from "next";
import { PageHead } from "@/components/admin/ui";
import { getBranding, getSettings } from "@/lib/repo/settings";
import { LogoForm, PengaturanForm } from "./form";

export const metadata: Metadata = { title: "Pengaturan" };
export const dynamic = "force-dynamic";

export default async function Pengaturan() {
  const [s, b] = await Promise.all([getSettings(), getBranding()]);
  return (
    <>
      <PageHead title="Pengaturan" desc="Identitas sekolah, jam kerja, dan area absen." />
      <LogoForm logo={b.logo} />
      <PengaturanForm s={s} />
    </>
  );
}
