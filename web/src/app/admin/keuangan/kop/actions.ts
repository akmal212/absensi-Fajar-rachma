"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fileFromForm, saveFile } from "@/lib/files";
import { zKop } from "@/lib/pmb/kop";
import { audit } from "@/lib/repo/audit";
import { getKop, saveKop } from "@/lib/repo/kop";
import { actionYayasan } from "@/lib/session";
import type { Hasil } from "../actions";

/** Simpan isi kop; `logo` (opsional) adalah gambar baru. */
export async function simpanKop(form: FormData): Promise<Hasil> {
  try {
    const me = await actionYayasan();
    const kop = zKop.parse(JSON.parse(String(form.get("kop") ?? "")));
    const lama = await getKop({ fresh: true });
    const f = await fileFromForm(form, "logo", 600);
    if (f) {
      if (f.mime !== "image/png" && f.mime !== "image/jpeg") return { error: "Logo harus PNG atau JPG." };
      kop.logo = await saveFile({ ...f, name: `logo_kop_${Date.now()}.${f.mime === "image/png" ? "png" : "jpg"}`, folder: ["Branding"] });
    } else if (kop.logo && kop.logo !== lama.logo) return { error: "Logo tidak dikenal. Muat ulang halaman." };
    await saveKop(kop);
    await audit(me, "Ubah kop surat", "Kop surat", lama, kop);
    revalidatePath("/admin/keuangan", "layout");
    return { ok: "Kop surat tersimpan." };
  } catch (e) {
    if (e instanceof z.ZodError) return { error: e.issues[0].message };
    return { error: e instanceof Error ? e.message : "Gagal menyimpan kop surat" };
  }
}
