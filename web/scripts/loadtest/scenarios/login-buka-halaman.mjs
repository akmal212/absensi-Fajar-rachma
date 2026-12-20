export default {
  id: "login-buka-halaman",
  label: "Login + buka halaman guru",
  description: "Login lalu /beranda, /riwayat, /gaji, /notifikasi, /profil, /izin (baca saja).",
  risk: "read",
  params: [{ key: "jedaMs", label: "Jeda antar halaman (ms)", type: "number", default: 800 }],
  async run(ctx) {
    for (const p of ["/beranda", "/riwayat", "/gaji", "/notifikasi", "/profil", "/izin"]) {
      await ctx.get(p, p);
      await ctx.sleep(Number(ctx.params.jedaMs) || 0);
    }
  },
};
