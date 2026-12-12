import { BottomNav } from "@/components/guru/bottom-nav";
import { requireUser } from "@/lib/session";

export default async function GuruLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="mx-auto max-w-md min-h-dvh pb-24 relative">
      {children}
      <BottomNav />
    </div>
  );
}
