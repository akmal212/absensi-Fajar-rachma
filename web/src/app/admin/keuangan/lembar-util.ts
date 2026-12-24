/** Fungsi murni untuk tabel mirip Excel (dipakai lembar.tsx). Cek: npx tsx scripts/cek-lembar.ts */

/** "1.225.000", "Rp 1,225,000.00", "590000", "-" menjadi angka. null = bukan angka (atau negatif / berdesimal). */
export function bacaAngka(s: string): number | null {
  const t = s.replace(/rp\.?/i, "").replace(/\s/g, "");
  if (t === "" || t === "-") return 0;
  if (!/^(\d{1,3}(\.\d{3})+(,0{1,2})?|\d{1,3}(,\d{3})+(\.0{1,2})?|\d+([.,]0{1,2})?)$/.test(t)) return null;
  const n = Number(t.replace(/[.,]0{1,2}$/, "").replace(/[.,]/g, ""));
  return n <= 10_000_000_000 ? n : null;
}

/** "5/7/2026", "05-07-26", atau "2026-07-05" menjadi ISO. Hari selalu di depan. "" = tidak valid. */
export function bacaTanggal(s: string): string {
  const t = s.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  let [y, b, h] = m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
  if (!m && (m = /^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4}|\d{2})$/.exec(t))) [h, b, y] = [+m[1], +m[2], +m[3] + (m[3].length === 2 ? 2000 : 0)];
  const d = new Date(Date.UTC(y, b - 1, h));
  return y >= 2015 && y < 2100 && d.getUTCMonth() === b - 1 && d.getUTCDate() === h ? d.toISOString().slice(0, 10) : "";
}
export const tulisTanggal = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : "");

/** Teks dari papan klip Excel / Sheets menjadi tabel. Sel berkutip boleh berisi tab dan baris baru. */
export function bacaTempel(teks: string): string[][] {
  const out: string[][] = [[]];
  const t = teks.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  let i = 0;
  for (;;) {
    let sel = "";
    const kutip = t[i] === '"' ? /^"((?:[^"]|"")*)"(?=[\t\n]|$)/.exec(t.slice(i)) : null;
    if (kutip) {
      sel = kutip[1].replaceAll('""', '"').replace(/\s*\n\s*/g, " ");
      i += kutip[0].length;
    } else while (i < t.length && t[i] !== "\t" && t[i] !== "\n") sel += t[i++];
    out[out.length - 1].push(sel);
    if (i >= t.length) return out;
    if (t[i++] === "\n") out.push([]);
  }
}
export const tulisTempel = (isi: string[][]) => isi.map((r) => r.map((s) => (/[\t\n"]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s)).join("\t")).join("\n");

export type Blok = { r1: number; r2: number; c1: number; c2: number };

/** Sel tujuan tempel: isi diulang bila blok kelipatan ukuran isi, selain itu mulai dari pojok kiri atas. */
export function sebarTempel(isi: string[][], b: Blok, maksBaris: number, maksKolom: number) {
  const h = isi.length;
  const w = Math.max(...isi.map((r) => r.length));
  const H = b.r2 - b.r1 + 1;
  const W = b.c2 - b.c1 + 1;
  const tinggi = H % h === 0 ? H : h;
  const lebar = W % w === 0 ? W : w;
  const out: { r: number; c: number; nilai: string }[] = [];
  for (let i = 0; i < tinggi; i++)
    for (let j = 0; j < lebar; j++) {
      const nilai = isi[i % h][j % w];
      if (nilai !== undefined && b.r1 + i < maksBaris && b.c1 + j < maksKolom) out.push({ r: b.r1 + i, c: b.c1 + j, nilai });
    }
  return out;
}

/** Tarik blok sampai baris `ke` (di bawah atau di atas blok): pasangan baris tujuan dan baris asalnya. */
export function barisTarik(b: Blok, ke: number) {
  const h = b.r2 - b.r1 + 1;
  const out: { r: number; dari: number }[] = [];
  for (let r = b.r2 + 1; r <= ke; r++) out.push({ r, dari: b.r1 + ((r - b.r1) % h) });
  for (let r = b.r1 - 1; r >= ke; r--) out.push({ r, dari: b.r2 - ((b.r2 - r) % h) });
  return out;
}
