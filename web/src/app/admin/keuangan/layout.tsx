import { requireYayasan } from "@/lib/session";
import { TabKeuangan } from "./tab";

export default async function KeuanganLayout({ children }: { children: React.ReactNode }) {
  await requireYayasan();
  return (
    <>
      <TabKeuangan />
      {children}
    </>
  );
}
