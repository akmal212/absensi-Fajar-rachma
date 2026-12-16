// Logika murni (tanpa akses database) untuk import pegawai dari CSV.

export const IMPORT_COLUMNS = ["id_login", "nama", "jabatan", "email_notifikasi", "bank", "no_rekening", "nama_pemilik_rekening", "role", "finger_id", "unit", "gaji_pokok", "tunjangan"] as const;
export const UNIT_KODE = ["TK", "KB", "TPQ"] as const;
export const MAX_ROWS = 500;

/** Parser CSV: mendukung tanda kutip, BOM, pemisah koma / titik koma / tab (Excel Indonesia memakai titik koma). */
export function parseCsv(text: string): string[][] {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", ",", "\t"].map((c) => ({ c, n: first.split(c).length })).sort((a, b) => b.n - a.n)[0].c;
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) {
      row.push(cur);
      cur = "";
    }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      cur = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cur += ch;
  }
  row.push(cur);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export type ImportRow = {
  line: number; // nomor baris di file (header = 1)
  status: "baru" | "ubah" | "lewati" | "error";
  pesan: string;
  data: Record<(typeof IMPORT_COLUMNS)[number], string>;
};

const norm = (h: string) => h.trim().toLowerCase().replace(/[\s-]+/g, "_");
const ALIAS: Record<string, string> = { id: "id_login", nip: "id_login", id_pegawai: "id_login", no_rek: "no_rekening", norek: "no_rekening", email: "email_notifikasi", pemilik_rekening: "nama_pemilik_rekening", atas_nama: "nama_pemilik_rekening", gaji: "gaji_pokok", pokok: "gaji_pokok", tunj: "tunjangan", sekolah: "unit", unit_sekolah: "unit" };

/** Nama dibandingkan tanpa beda huruf besar/kecil dan spasi ganda. */
export const normNama = (n: string) => n.trim().toLowerCase().replace(/\s+/g, " ");

/** "Rp 1.145.000" / "1145000" → "1145000"; selain itu null. Kosong → "". */
const angka = (v: string) => {
  const s = v.replace(/rp|\s|\./gi, "");
  return s === "" ? "" : /^\d{1,10}$/.test(s) ? s : null;
};

export function validateImport(rows: string[][], existingIds: Set<string>, existingFingers: Set<string>, existingNames: Set<string> = new Set(), opts: { perbarui?: boolean } = {}) {
  if (!rows.length) return { error: "File kosong." } as const;
  const head = rows[0].map((h) => ALIAS[norm(h)] ?? norm(h));
  if (!head.includes("id_login") || !head.includes("nama")) return { error: 'Baris pertama harus berisi judul kolom, minimal "id" dan "nama". Unduh contoh file di halaman ini.' } as const;
  const body = rows.slice(1);
  if (!body.length) return { error: "Tidak ada baris data di bawah judul kolom." } as const;
  if (body.length > MAX_ROWS) return { error: `Maksimal ${MAX_ROWS} baris per file (file ini ${body.length}).` } as const;

  const seen = new Set<string>();
  const fingers = new Set(existingFingers);
  const names = new Set(existingNames);
  const out: ImportRow[] = body.map((cells, i) => {
    const raw = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c, (cells[head.indexOf(c)] ?? "").trim()])) as ImportRow["data"];
    const d = { ...raw, gaji_pokok: angka(raw.gaji_pokok) ?? raw.gaji_pokok, tunjangan: angka(raw.tunjangan) ?? raw.tunjangan, no_rekening: raw.no_rekening.replace(/[\s.-]/g, ""), role: raw.role.toLowerCase() || "guru", unit: raw.unit.toUpperCase(), email_notifikasi: raw.email_notifikasi.toLowerCase() };
    const r = (status: ImportRow["status"], pesan = ""): ImportRow => ({ line: i + 2, status, pesan, data: d });

    if (!d.id_login && !d.nama) return r("lewati", "Baris kosong");
    if (!d.id_login) return r("error", "ID kosong");
    if (!d.nama) return r("error", "Nama kosong");
    // Excel sering merusak angka panjang menjadi 1.98701E+17 atau menghapus nol di depan.
    if (/^\d+([.,]\d+)?e\+?\d+$/i.test(d.id_login)) return r("error", `ID rusak oleh Excel (${d.id_login}). Ubah format kolom ID menjadi Teks sebelum mengetik.`);
    if (/^\d+([.,]\d+)?e\+?\d+$/i.test(d.no_rekening)) return r("error", "No. rekening rusak oleh Excel. Ubah format kolom menjadi Teks.");
    if (d.id_login.length < 3 || d.id_login.length > 30) return r("error", "ID harus 3–30 karakter");
    if (d.nama.length < 2 || d.nama.length > 80) return r("error", "Nama harus 2–80 karakter");
    if (!["guru", "admin", "yayasan"].includes(d.role)) return r("error", 'Role harus "guru", "admin" atau "yayasan"');
    if (d.email_notifikasi && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email_notifikasi)) return r("error", "Email tidak valid");
    if (d.no_rekening && !/^\d{5,20}$/.test(d.no_rekening)) return r("error", "No. rekening harus 5–20 digit angka");
    if (d.unit && !(UNIT_KODE as readonly string[]).includes(d.unit)) return r("error", `Unit harus ${UNIT_KODE.join(", ")}`);
    if (angka(raw.gaji_pokok) === null) return r("error", "Gaji pokok harus angka (contoh 1145000)");
    if (angka(raw.tunjangan) === null) return r("error", "Tunjangan harus angka (contoh 150000)");
    if (d.finger_id && !/^\d{1,3}$/.test(d.finger_id)) return r("error", "Finger ID harus angka 0–161");
    if (d.finger_id && fingers.has(d.finger_id)) return r("error", `Finger ID ${d.finger_id} sudah dipakai`);
    if (seen.has(d.id_login)) return r("error", "ID dobel di dalam file");
    if (existingIds.has(d.id_login)) {
      if (!opts.perbarui) return r("lewati", "ID sudah terdaftar (tidak diubah)");
      seen.add(d.id_login);
      return r("ubah", "Data akan diperbarui (nama, jabatan, unit, email, rekening yang terisi)");
    }
    if (names.has(normNama(d.nama))) return r("error", "Nama sudah terdaftar (atau dobel di file). Hapus data lama dulu bila ingin mengganti ID.");
    seen.add(d.id_login);
    names.add(normNama(d.nama));
    if (d.finger_id) fingers.add(d.finger_id);
    return r("baru");
  });
  return { rows: out } as const;
}

export const TEMPLATE_CSV =
  "\uFEFF" +
  [
    IMPORT_COLUMNS.join(";").replace("id_login", "id"),
    "100112;Budi Santoso;Guru Matematika;budi@gmail.com;BRI;123456789012;Budi Santoso;guru;;TK;1200000;150000",
    "100129;Siti Aminah;Guru Bahasa Indonesia;;BCA;9876543210;Siti Aminah;guru;;KB;1000000;",
    "100147;Andi Wijaya;Tata Usaha;;Mandiri;;;admin;;TPQ;960000;175000",
  ].join("\r\n") +
  "\r\n";
