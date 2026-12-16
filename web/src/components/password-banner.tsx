import Link from "next/link";
import { TriangleAlert } from "lucide-react";

/** Peringatan (tidak memblokir) untuk akun yang masih memakai password bawaan = ID. */
export function PasswordBanner({ className = "" }: { className?: string }) {
  return (
    <div role="alert" className={`flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 ${className}`}>
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <p>
        Password kamu masih sama dengan ID sehingga mudah ditebak orang lain.{" "}
        <Link href="/profil" className="font-semibold underline underline-offset-2">
          Ganti password
        </Link>
      </p>
    </div>
  );
}
