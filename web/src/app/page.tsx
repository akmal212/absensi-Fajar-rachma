import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

export default async function Home() {
  const p = await currentUser();
  if (!p) redirect("/login");
  redirect(p.role === "admin" ? "/admin" : "/beranda");
}
