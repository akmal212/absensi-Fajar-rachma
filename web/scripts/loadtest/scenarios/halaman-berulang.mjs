// Meniru guru yang login sekali lalu sering membuka-buka aplikasi.
export default {
  id: "halaman-berulang",
  label: "Login sekali, buka halaman berulang",
  description: "Login lalu /beranda dan halaman lain berulang dengan jeda acak (baca saja).",
  risk: "read",
  params: [
    { key: "ulang", label: "Jumlah pembukaan halaman", type: "number", default: 8 },
    { key: "jedaMinMs", label: "Jeda minimum (ms)", type: "number", default: 1000 },
    { key: "jedaMaxMs", label: "Jeda maksimum (ms)", type: "number", default: 4000 },
  ],
  async run(ctx) {
    const pages = ["/beranda", "/riwayat", "/notifikasi", "/gaji", "/profil"];
    const lo = Number(ctx.params.jedaMinMs) || 0, hi = Math.max(lo, Number(ctx.params.jedaMaxMs) || 0);
    for (let i = 0; i < (Number(ctx.params.ulang) || 1); i++) {
      const p = i === 0 ? "/beranda" : pages[Math.floor(Math.random() * pages.length)];
      await ctx.get(p, p);
      await ctx.sleep(lo + Math.random() * (hi - lo));
    }
  },
};
