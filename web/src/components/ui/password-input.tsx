"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputCls } from "@/components/ui/form";

/** Input password dengan tombol mata (tampil/sembunyi). Menerima semua props <input> kecuali type. */
export function PasswordInput({ className, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={`${className ?? inputCls} pr-12`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={show}
        className="pressable absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-ink"
      >
        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  );
}
