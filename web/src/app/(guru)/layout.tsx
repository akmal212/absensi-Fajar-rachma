import { BottomNav } from "@/components/guru/bottom-nav";
import { redirect } from "next/navigation";
import { mustChangePassword, requireUser } from "@/lib/session";

export default async function GuruLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  if (mustChangePassword(me)) redirect("/ganti-password");
  return (
    <div className="mx-auto max-w-md min-h-dvh pb-24 relative">
      {children}
      <BottomNav />
    </div>
  );
}
