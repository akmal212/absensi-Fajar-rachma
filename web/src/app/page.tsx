import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

export default async function Home() {
  const p = await currentUser();
  if (!p) redirect("/login");
  // Yayasan langsung ke dashboard; guru dan admin/TU ke tampilan absen.
  redirect(p.role === "yayasan" ? "/admin" : "/beranda");
}
