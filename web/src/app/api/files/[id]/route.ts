import { db } from "@/lib/db";
import { readFile } from "@/lib/files";
import { apiUser, handle, hasGajiAccess, HttpError, isStaff } from "@/lib/session";
import { photoId } from "@/lib/ui";

/**
 * Proxy file Drive (foto absensi, lampiran izin, bukti transfer, foto profil).
 * File tidak pernah dibuat publik: admin bisa melihat semua, pegawai hanya miliknya.
 */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const me = await apiUser();
  const id = decodeURIComponent((await ctx.params).id);
  if (!/^[\w.-]+$/.test(id)) throw new HttpError(400, "ID tidak valid");

  if (isStaff(me)) {
    // Nota kas dan lampiran notulen khusus yayasan.
    if (me.role !== "yayasan") {
      const [kas, notulen] = await Promise.all([db.all("KasPmb"), db.all("Notulen")]);
      if (kas.some((r) => photoId(r.nota ?? "") === id) || notulen.some((r) => photoId(r.lampiran ?? "") === id)) throw new HttpError(403, "Khusus yayasan");
    }
    // Staf boleh melihat semua file, kecuali bukti transfer gaji (butuh akses gaji).
    if (!(await hasGajiAccess(me))) {
      const bukti = (await db.all("Gaji")).some((r) => photoId(r.bukti_transfer ?? "") === id);
      if (bukti) throw new HttpError(403, "Bagian gaji terkunci");
    }
  } else {
    const owns = async (tab: "Absensi" | "Izin" | "Gaji", cols: string[]) =>
      (await db.all(tab)).some((r) => r.pegawai_id === me.id && cols.some((c) => photoId(r[c] ?? "") === id));
    const ok =
      photoId(me.foto_profil) === id ||
      (await owns("Absensi", ["foto_masuk", "foto_pulang"])) ||
      (await owns("Izin", ["lampiran"])) ||
      (await owns("Gaji", ["bukti_transfer"]));
    if (!ok) throw new HttpError(403, "Tidak boleh mengakses file ini");
  }

  const f = await readFile(id);
  if (!f) throw new HttpError(404, "File tidak ditemukan");
  return new Response(new Uint8Array(f.data), {
    headers: { "Content-Type": f.mime, "Cache-Control": "private, max-age=604800, immutable" },
  });
});
