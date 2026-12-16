import { BottomNav } from "@/components/guru/bottom-nav";
import { PasswordBanner } from "@/components/password-banner";
import { getSettings, listUnit, settingsFor } from "@/lib/repo/settings";
import { requireUser } from "@/lib/session";

export default async function GuruLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  // Warna unit (TK/KB/TPQ); pegawai tanpa unit memakai warna global.
  const g = await getSettings();
  const warna = settingsFor(g, await listUnit(g), me.unit).warna_utama;
  return (
    <div className="unit-theme mx-auto max-w-md min-h-dvh pb-24 relative" style={{ ["--brand" as string]: warna }}>
      {!me.password_hash && <PasswordBanner className="mx-4 mt-3" />}
      {children}
      <BottomNav />
    </div>
  );
}
