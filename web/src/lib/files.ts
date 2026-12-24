import "server-only";
import { drive as driveApi, type drive_v3 } from "@googleapis/drive";
import { promises as fs } from "fs";
import path from "path";
import { Readable } from "stream";
import { env, schoolAccount, hasOAuth } from "./google";

/**
 * Penyimpanan file (foto absensi, lampiran izin, bukti transfer, logo).
 * Produksi: Google Drive akun sekolah. Development tanpa kredensial: folder .data/files.
 */

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const LOCAL_DIR = path.join(process.cwd(), ".data", "files");
let api: drive_v3.Drive | null = null;
const drive = () => (api ??= driveApi({ version: "v3", auth: schoolAccount() }));

const folderCache = new Map<string, string>();

async function ensureFolder(names: string[]) {
  // Scope drive.file hanya mengakses folder/file buatan aplikasi, jadi semuanya
  // ditaruh di dalam satu folder induk yang dibuat aplikasi sendiri.
  const parts = env.driveRoot ? names : ["Absensi Fajar Rachma", ...names];
  let parent = env.driveRoot || "root";
  for (const name of parts) {
    const key = `${parent}/${name}`;
    let id = folderCache.get(key);
    if (!id) {
      const q = `'${parent}' in parents and name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
      const found = await drive().files.list({ q, fields: "files(id)", pageSize: 1 });
      id = found.data.files?.[0]?.id ?? undefined;
      if (!id) {
        const made = await drive().files.create({
          requestBody: { name, mimeType: "application/vnd.google-apps.folder", parents: [parent] },
          fields: "id",
        });
        id = made.data.id!;
      }
      folderCache.set(key, id);
    }
    parent = id;
  }
  return parent;
}

/** Simpan file, kembalikan ID (Drive file ID atau nama file lokal). */
export async function saveFile(opts: { data: Buffer; mime: string; name: string; folder: string[] }) {
  if (!hasOAuth()) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_DB !== "1")
      throw new Error("Penyimpanan foto (Google Drive) belum dikonfigurasi. Hubungi admin.");
    await fs.mkdir(LOCAL_DIR, { recursive: true });
    const ext = opts.mime === DOCX ? "docx" : (opts.mime.split("/")[1]?.replace("jpeg", "jpg") ?? "bin");
    const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    await fs.writeFile(path.join(LOCAL_DIR, id), opts.data);
    return id;
  }
  const parent = await ensureFolder(opts.folder);
  const res = await drive().files.create({
    requestBody: { name: opts.name, parents: [parent] },
    media: { mimeType: opts.mime, body: Readable.from(opts.data) },
    fields: "id",
  });
  return res.data.id!;
}

export async function readFile(id: string): Promise<{ data: Buffer; mime: string } | null> {
  try {
    if (id.startsWith("local_")) {
      const safe = path.basename(id);
      const data = await fs.readFile(path.join(LOCAL_DIR, safe));
      const ext = safe.split(".").pop();
      const mime = ext === "docx" ? DOCX : ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
      return { data, mime };
    }
    if (!hasOAuth()) return null;
    const meta = await drive().files.get({ fileId: id, fields: "mimeType" });
    const res = await drive().files.get({ fileId: id, alt: "media" }, { responseType: "arraybuffer" });
    return { data: Buffer.from(res.data as ArrayBuffer), mime: meta.data.mimeType ?? "application/octet-stream" };
  } catch {
    return null;
  }
}

/** Link untuk dibuka langsung di Google Drive (disimpan di sheet). */
export const driveLink = (id: string) =>
  id.startsWith("local_") ? id : `https://drive.google.com/file/d/${id}/view`;

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** Ambil file dari FormData dengan validasi tipe & ukuran. */
export async function fileFromForm(form: FormData, field: string, maxKB = 600) {
  const f = form.get(field);
  if (!(f instanceof File) || f.size === 0) return null;
  if (!ALLOWED.includes(f.type)) throw new Error("Tipe file tidak didukung");
  if (f.size > maxKB * 1024) throw new Error(`Ukuran file maksimal ${maxKB} KB`);
  return { data: Buffer.from(await f.arrayBuffer()), mime: f.type };
}
