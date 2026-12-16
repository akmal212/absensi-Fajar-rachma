// Definisi tab & header Google Sheet. Urutan kolom di sheet boleh diubah admin:
// sistem membaca/menulis berdasarkan NAMA header, bukan posisi kolom.

export const TABS = {
  Pengaturan: ["key", "value", "keterangan"],
  Libur: ["tanggal", "keterangan", "sumber"],
  Pegawai: [
    "id",
    "id_login",
    "nama",
    "jabatan",
    "email_google",
    "email_notifikasi",
    "password_hash",
    "role",
    "foto_profil",
    "bank",
    "no_rekening",
    "nama_pemilik_rekening",
    "finger_id",
    "device_id",
    "aktif",
    "unit",
  ],
  Absensi: [
    "id",
    "tanggal",
    "pegawai_id",
    "nama",
    "jam_masuk",
    "status_masuk",
    "metode_masuk",
    "lat_masuk",
    "lng_masuk",
    "jarak_masuk_m",
    "foto_masuk",
    "jam_pulang",
    "status_pulang",
    "metode_pulang",
    "lat_pulang",
    "lng_pulang",
    "jarak_pulang_m",
    "foto_pulang",
    "keterangan",
  ],
  Izin: [
    "id",
    "pegawai_id",
    "nama",
    "jenis",
    "tgl_mulai",
    "tgl_selesai",
    "alasan",
    "lampiran",
    "status",
    "diajukan",
    "diproses_oleh",
    "tgl_proses",
    "catatan_admin",
  ],
  Gaji: [
    "id",
    "periode",
    "pegawai_id",
    "nama",
    "gaji_pokok",
    "tunjangan",
    "potongan",
    "keterangan_potongan",
    "total",
    "bank",
    "no_rekening",
    "nama_pemilik_rekening",
    "status",
    "tgl_transfer",
    "ditandai_oleh",
    "bukti_transfer",
  ],
  Notifikasi: ["id", "pegawai_id", "judul", "isi", "link", "dibaca", "dibuat", "email_terkirim"],
  Perangkat: [
    "device_id",
    "nama",
    "lokasi",
    "serial",
    "token_hash",
    "status",
    "terakhir_online",
    "firmware",
    "perintah",
  ],
  Unit: ["kode", "nama", "warna", "jam_masuk", "jam_pulang", "toleransi_telat_menit", "hari_kerja"],
  Pairing: ["kode", "serial", "dibuat", "kadaluarsa", "status", "device_id", "token_sekali"],
  LogDevice: ["waktu_terima", "device_id", "finger_id", "waktu_scan", "pegawai_id", "hasil"],
  AuditLog: ["waktu", "admin", "aksi", "target", "sebelum", "sesudah"],
} as const;

export type TabName = keyof typeof TABS;

// Kolom yang harus berformat teks agar angka 0 di depan tidak hilang.
export const TEXT_COLUMNS: Partial<Record<TabName, string[]>> = {
  Pegawai: ["id_login", "no_rekening", "finger_id"],
  Gaji: ["no_rekening", "periode"],
  Absensi: ["tanggal", "jam_masuk", "jam_pulang"],
  Izin: ["tgl_mulai", "tgl_selesai"],
  Libur: ["tanggal"],
  Pairing: ["kode"],
  Unit: ["jam_masuk", "jam_pulang", "hari_kerja"],
};

// Dropdown validasi untuk memudahkan admin awam mengedit langsung di Sheet.
export const DROPDOWNS: Partial<Record<TabName, Record<string, string[]>>> = {
  Pegawai: { role: ["guru", "admin", "yayasan"], aktif: ["Ya", "Tidak"], unit: ["TK", "KB", "TPQ"] },
  Absensi: {
    status_masuk: ["Tepat", "Telat", "Perlu Review"],
    metode_masuk: ["Web", "Fingerprint", "Manual"],
    status_pulang: ["Normal", "Pulang Cepat", "Perlu Review"],
    metode_pulang: ["Web", "Fingerprint", "Manual"],
  },
  Izin: {
    jenis: ["Sakit", "Acara"],
    status: ["Menunggu", "Disetujui", "Ditolak"],
  },
  Gaji: { status: ["Belum Dibayar", "Sudah Ditransfer"] },
  Perangkat: { status: ["Aktif", "Nonaktif"] },
};

export const DEFAULT_SETTINGS: { key: string; value: string; keterangan: string }[] = [
  { key: "nama_sekolah", value: "Fajar Rachma", keterangan: "Nama yang tampil di aplikasi" },
  { key: "logo_file_id", value: "", keterangan: "Diisi otomatis saat logo diganti dari web. Kosong = logo bawaan" },
  { key: "login_bg_file_id", value: "", keterangan: "Diisi otomatis saat gambar latar login diganti dari web. Kosong = tanpa gambar" },
  { key: "warna_utama", value: "#01AF67", keterangan: "Warna utama aplikasi (kode hex)" },
  { key: "lat", value: "-7.0000000", keterangan: "Latitude titik sekolah (atur lewat peta di web)" },
  { key: "lng", value: "110.0000000", keterangan: "Longitude titik sekolah" },
  { key: "radius_meter", value: "100", keterangan: "Jarak maksimal dari titik sekolah (meter)" },
  { key: "batas_akurasi_gps", value: "150", keterangan: "Akurasi GPS terburuk yang masih diterima (meter)" },
  { key: "di_luar_radius", value: "tolak", keterangan: "tolak / review: absen di luar radius ditolak atau ditandai Perlu Review" },
  { key: "jam_masuk", value: "07:00", keterangan: "Jam masuk (HH:MM)" },
  { key: "toleransi_telat_menit", value: "10", keterangan: "Toleransi sebelum dihitung telat (menit)" },
  { key: "jam_pulang", value: "14:00", keterangan: "Jam pulang (HH:MM)" },
  { key: "hari_kerja", value: "1,2,3,4,5,6", keterangan: "1=Senin ... 7=Minggu, pisahkan dengan koma" },
  { key: "zona_waktu", value: "Asia/Jakarta", keterangan: "Zona waktu" },
];

/** Unit sekolah awal. Jam kerja & warna diatur per unit di Pengaturan; kolom Pegawai.unit memilih unitnya. */
export const DEFAULT_UNITS: { kode: string; nama: string; warna: string }[] = [
  { kode: "TK", nama: "TK Fajar Rachma", warna: "#01AF67" },
  { kode: "KB", nama: "KB Fajar Rachma", warna: "#2563EB" },
  { kode: "TPQ", nama: "TPQ Fajar Rachma", warna: "#D97706" },
];

/**
 * Libur nasional awal (tanggal merah). Bisa ditambah/dihapus di web (Pengaturan) atau langsung di sheet "Libur".
 * Cuti bersama tidak dimasukkan. Tanggal hari raya berbasis kalender bulan perlu dicek ulang dengan SKB resmi tiap tahun.
 */
export const LIBUR_AWAL: [string, string][] = [
  ["2026-01-01", "Tahun Baru Masehi"],
  ["2026-01-16", "Isra Mikraj Nabi Muhammad SAW"],
  ["2026-02-17", "Tahun Baru Imlek"],
  ["2026-03-19", "Hari Suci Nyepi"],
  ["2026-03-21", "Idulfitri 1447 H"],
  ["2026-03-22", "Idulfitri 1447 H"],
  ["2026-04-03", "Wafat Yesus Kristus"],
  ["2026-04-05", "Paskah"],
  ["2026-05-01", "Hari Buruh Internasional"],
  ["2026-05-14", "Kenaikan Yesus Kristus"],
  ["2026-05-27", "Iduladha 1447 H"],
  ["2026-05-31", "Hari Raya Waisak"],
  ["2026-06-01", "Hari Lahir Pancasila"],
  ["2026-06-16", "Tahun Baru Islam 1448 H"],
  ["2026-08-17", "Hari Kemerdekaan RI"],
  ["2026-08-25", "Maulid Nabi Muhammad SAW"],
  ["2026-12-25", "Hari Raya Natal"],
  ["2027-01-01", "Tahun Baru Masehi"],
  ["2027-05-01", "Hari Buruh Internasional"],
  ["2027-06-01", "Hari Lahir Pancasila"],
  ["2027-08-17", "Hari Kemerdekaan RI"],
  ["2027-12-25", "Hari Raya Natal"],
];
