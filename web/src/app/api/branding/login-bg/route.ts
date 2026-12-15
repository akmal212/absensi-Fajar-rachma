import { readFile } from "@/lib/files";
import { getSettings } from "@/lib/repo/settings";

/** Gambar latar halaman login (publik). 404 bila belum diunggah. */
export async function GET() {
  const s = await getSettings();
  const f = s.login_bg_file_id ? await readFile(s.login_bg_file_id) : null;
  if (!f) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(f.data), {
    headers: { "Content-Type": f.mime, "Cache-Control": "public, max-age=86400" },
  });
}
