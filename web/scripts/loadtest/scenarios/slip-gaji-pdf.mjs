// Berat di CPU (pembuatan PDF). Slip baru bisa diunduh jika gaji sudah "dikirim"; selain itu status 403 dicatat sebagai gagal.
export default {
  id: "slip-gaji-pdf",
  label: "Login + unduh slip gaji PDF",
  description: "Buka /gaji, ambil id slip pertama, lalu GET /api/gaji/{id}/slip.",
  risk: "read",
  params: [],
  async run(ctx) {
    const page = await ctx.get("/gaji", "/gaji");
    const m = page.text.match(/\/api\/gaji\/([^/"\\]+)\/slip/);
    if (!m) { ctx.note?.("tidak ada slip"); return; } // belum ada slip dikirim untuk akun ini
    await ctx.get("slip-pdf", `/api/gaji/${m[1]}/slip`, { accept: (s) => s === 200 });
  },
};
