# Uji beban absensi

```
cd web
node scripts/loadtest/server.mjs      # lalu buka http://localhost:4000
```

Tanpa dependensi (Node 20+). Virtual user dijalankan Node di komputer ini; dashboard hanya menampilkan hasil lewat SSE. Server hanya mendengarkan 127.0.0.1.

- Akun: `scripts/loadtest/akun.csv` (di-gitignore). Password = kolom `id`, kecuali ada kolom `password`. Akun yang sudah ganti password akan gagal login; 5 kali gagal per ID dalam 10 menit memicu rate limit.
- Laju: orang per detik atau per menit, dengan ramp-up. Mulai dengan **Dry run 1 user**, lalu tes kecil.
- Skenario ada di `scenarios/*.mjs`. Salin `_template.mjs` ke nama baru, lalu klik "muat ulang daftar" di dashboard.

## Mengukur pemakaian Vercel dan Neon
1. Sebelum tes, catat Usage Vercel (Function Invocations, Fast Data Transfer, Active CPU) dan Neon (Compute hours, Data transfer, Storage).
2. Jalankan tes, catat jumlah request dan byte dari dashboard.
3. Tunggu beberapa menit, catat lagi. Selisihnya = pemakaian tes.

## Perhatian
- `absen-masuk-pulang` menulis baris asli di Sheet "Absensi", foto di Drive, dan data di Neon. Bersihkan baris dummy sesudahnya.
- Login massal bisa memicu sync Neon-ke-Sheets (maks 1 per 15 menit).
- Jangan jalankan di jam guru absen.
