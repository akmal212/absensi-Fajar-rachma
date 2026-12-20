import { dummyJpeg } from "../vu.mjs";

// MENULIS data asli: baris di Sheet "Absensi" + file foto di Google Drive. Tiap akun maksimal 2x per hari (masuk, pulang).
export default {
  id: "absen-masuk-pulang",
  label: "Login + absen (masuk, lalu pulang jika sudah masuk)",
  description: "POST /api/absen dengan foto JPEG dummy. Menulis ke Sheets, Neon, dan Drive.",
  risk: "write",
  params: [
    { key: "lat", label: "Latitude sekolah", type: "number", required: true, default: "" },
    { key: "lng", label: "Longitude sekolah", type: "number", required: true, default: "" },
    { key: "accuracy", label: "Akurasi GPS (m)", type: "number", default: 10 },
    { key: "fotoKB", label: "Ukuran foto dummy (KB, maks 390)", type: "number", default: 150 },
    { key: "bukaBeranda", label: "Buka /beranda dulu (1=ya)", type: "number", default: 1 },
  ],
  async run(ctx) {
    const { lat, lng, accuracy, fotoKB, bukaBeranda } = ctx.params;
    if (lat === "" || lng === "" || lat == null || lng == null) throw new Error("lat/lng wajib diisi");
    if (Number(bukaBeranda)) await ctx.get("/beranda", "/beranda");
    const foto = { data: dummyJpeg(Number(fotoKB) || 150), type: "image/jpeg", name: "absen.jpg" };
    const f = { lat, lng, accuracy: accuracy || 10 };
    // 409 pada "masuk" = akun ini sudah masuk hari ini: kondisi normal, bukan error. Lanjut ke "pulang".
    let r = await ctx.postForm("absen-masuk", "/api/absen", { mode: "masuk", ...f }, { foto }, { accept: (s) => s === 200 || s === 201 || s === 409 });
    if (r.status === 409) {
      // 409 pada "pulang" = masuk dan pulang sudah lengkap hari ini: juga normal.
      await ctx.postForm("absen-pulang", "/api/absen", { mode: "pulang", ...f }, { foto }, { accept: (s) => s === 200 || s === 201 || s === 409 });
    }
  },
};
