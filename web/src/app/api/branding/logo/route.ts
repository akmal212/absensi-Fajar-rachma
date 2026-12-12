import { readFile } from "@/lib/files";
import { getSettings } from "@/lib/repo/settings";

/** Logo sekolah (publik, dipakai juga di halaman login). */
export async function GET() {
  const s = await getSettings();
  const f = s.logo_file_id ? await readFile(s.logo_file_id) : null;
  if (!f) return Response.redirect(new URL("/logo.png", process.env.APP_URL ?? "http://localhost:3000"), 302);
  return new Response(new Uint8Array(f.data), {
    headers: { "Content-Type": f.mime, "Cache-Control": "public, max-age=86400" },
  });
}
