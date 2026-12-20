import halaman from "./login-buka-halaman.mjs";
import berulang from "./halaman-berulang.mjs";
import slip from "./slip-gaji-pdf.mjs";
import absen from "./absen-masuk-pulang.mjs";

// Tiap VU mengambil satu perilaku secara acak menurut bobot. Absen ikut menulis data (lihat parameter "persenAbsen").
export default {
  id: "campuran-realistis",
  label: "Campuran realistis",
  description: "Acak per user: buka halaman, buka berulang, slip PDF, dan absen sesuai persentase.",
  risk: "write",
  params: [
    { key: "persenAbsen", label: "% user yang absen (0 = tidak ada absen)", type: "number", default: 0 },
    { key: "persenSlip", label: "% user yang unduh slip", type: "number", default: 10 },
    ...absen.params,
    ...berulang.params,
    ...halaman.params,
  ],
  async run(ctx) {
    const r = Math.random() * 100;
    const a = Number(ctx.params.persenAbsen) || 0, s = Number(ctx.params.persenSlip) || 0;
    if (r < a) return absen.run(ctx);
    if (r < a + s) return slip.run(ctx);
    return (Math.random() < 0.5 ? halaman : berulang).run(ctx);
  },
};
