import type { Metadata } from "next";
import { AreaLock } from "@/components/admin/area-lock";
import { PageHead } from "@/components/admin/ui";
import { listPegawai } from "@/lib/repo/pegawai";
import { getBranding, getSettings, listUnit } from "@/lib/repo/settings";
import { hasGajiAccess, requireStaff } from "@/lib/session";
import { LatarLoginForm, LogoForm, PengaturanForm, UnitSettings } from "./form";

export const metadata: Metadata = { title: "Pengaturan" };
export const dynamic = "force-dynamic";

export default async function Pengaturan() {
  const me = await requireStaff();
  if (!(await hasGajiAccess(me))) {
    return (
      <>
        <PageHead title="Pengaturan" desc="Jam kerja dan area absen hanya bisa diubah oleh yayasan." />
        <AreaLock judul="Pengaturan terkunci" />
      </>
    );
  }
  const [s, b, pegawai] = await Promise.all([getSettings(), getBranding(), listPegawai()]);
  const units = (await listUnit(s)).map((u) => ({ ...u, jumlah: pegawai.filter((p) => p.aktif && p.unit === u.kode).length }));
  return (
    <>
      <PageHead title="Pengaturan" desc="Identitas sekolah, jam kerja per unit, dan area absen. Libur diatur di menu Kalender." />
      <LogoForm logo={b.logo} />
      <LatarLoginForm bg={b.loginBg} />
      <UnitSettings units={units} />
      <PengaturanForm s={s} />
    </>
  );
}
