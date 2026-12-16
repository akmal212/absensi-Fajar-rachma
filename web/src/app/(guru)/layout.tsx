import { BottomNav } from "@/components/guru/bottom-nav";
import { PasswordBanner } from "@/components/password-banner";
import { requireUser } from "@/lib/session";

export default async function GuruLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  return (
    <div className="mx-auto max-w-md min-h-dvh pb-24 relative">
      {!me.password_hash && <PasswordBanner className="mx-4 mt-3" />}
      {children}
      <BottomNav />
    </div>
  );
}
