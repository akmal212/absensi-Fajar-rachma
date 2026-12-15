import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { DisplayIcons } from "@/components/ui/display-toggles";

export function BackHeader({ title, href = "/beranda", children }: { title: string; href?: string; children?: React.ReactNode }) {
  return (
    <header className="hero-bg flex items-center gap-2 rounded-b-[1.5rem] px-3 pb-5 pt-[max(env(safe-area-inset-top),0.9rem)] text-white shadow-sm">
      <Link
        href={href}
        prefetch={false}
        aria-label="Kembali"
        className="pressable grid size-10 place-items-center rounded-full hover:bg-white/15 active:bg-white/25"
      >
        <ChevronLeft className="size-6" />
      </Link>
      <h1 className="flex-1 text-lg font-semibold tracking-tight">{title}</h1>
      {children}
      <DisplayIcons />
    </header>
  );
}
