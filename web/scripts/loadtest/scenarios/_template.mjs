// TEMPLATE skenario baru. File berawalan "_" tidak dimuat. Salin ke nama baru (mis. tes-profil.mjs),
// lalu refresh dashboard: skenario langsung muncul tanpa restart server.
//
// Login otomatis dijalankan engine sebelum run() (matikan dengan `login: false`).
// ctx.user                         { id, nama, role, unit, password }
// ctx.params                       nilai parameter dari dashboard (sesuai `params` di bawah)
// ctx.get(nama, path, opts?)       GET; `nama` = label langkah di tabel hasil
// ctx.postJson(nama, path, obj)    POST JSON
// ctx.postForm(nama, path, fields, files?)   POST multipart; files = { foto: { data: Buffer, type, name } }
// opts.accept = (status, location) => boolean   menentukan apa yang dianggap berhasil
// ctx.sleep(ms)
// Server action Next.js (form di halaman) butuh header Next-Action yang berubah tiap build, jadi tidak ada skenario bawaannya.
export default {
  id: "contoh-baru",
  label: "Nama yang tampil di dashboard",
  description: "Penjelasan singkat.",
  risk: "read", // "write" jika mengubah data asli: dashboard minta konfirmasi
  params: [{ key: "contoh", label: "Parameter contoh", type: "number", default: 1 }],
  async run(ctx) {
    await ctx.get("/profil", "/profil");
  },
};
