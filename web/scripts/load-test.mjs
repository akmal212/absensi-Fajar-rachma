/**
 * Uji beban sederhana: N permintaan serempak ke satu URL halaman dengan cookie sesi guru.
 *
 *   1) Pakai SALINAN spreadsheet (SPREADSHEET_ID salinan di .env.local), bukan data asli.
 *   2) DB_DEBUG=1 npm run build && DB_DEBUG=1 npm start   (log "[db] read ..." menghitung baca Sheets)
 *   3) Login sebagai guru di browser, salin nilai cookie "authjs.session-token" (atau "__Secure-authjs.session-token").
 *   4) COOKIE="authjs.session-token=XXXX" node scripts/load-test.mjs http://localhost:3000/beranda 50
 */
const url = process.argv[2] ?? "http://localhost:3000/beranda";
const n = Number(process.argv[3] ?? 50);
const cookie = process.env.COOKIE ?? "";
if (!cookie) console.warn("Peringatan: COOKIE kosong, permintaan akan dialihkan ke /login.");

const t0 = Date.now();
const res = await Promise.all(
  Array.from({ length: n }, async () => {
    const s = Date.now();
    try {
      const r = await fetch(url, { headers: { cookie }, redirect: "manual" });
      await r.arrayBuffer();
      return { status: r.status, ms: Date.now() - s };
    } catch (e) {
      return { status: 0, ms: Date.now() - s, err: String(e) };
    }
  }),
);
const ms = res.map((r) => r.ms).sort((a, b) => a - b);
const by = {};
for (const r of res) by[r.status] = (by[r.status] ?? 0) + 1;
const p = (q) => ms[Math.min(ms.length - 1, Math.floor(ms.length * q))];
console.log(`URL ${url}  permintaan ${n}  total ${Date.now() - t0} ms`);
console.log("status:", by);
console.log(`waktu respon: min ${ms[0]} ms, median ${p(0.5)} ms, p95 ${p(0.95)} ms, maks ${ms[ms.length - 1]} ms`);
console.log("Hitung baris log server '[db] read' untuk jumlah pembacaan Sheets; status 5xx menandakan kuota/limit terlampaui.");
