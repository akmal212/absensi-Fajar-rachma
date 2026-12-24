# Absensi & Gaji Fajar Rachma

Web app absensi guru/karyawan: check-in/out dengan **foto + lokasi (geofence)**, mesin **fingerprint ESP32**,
izin/cuti, rekap & export, **gaji + notifikasi**, audit log. Database **Google Sheets**, foto **Google Drive**.
Tampilan guru mobile-first (ada **Mode Ringan** untuk HP spek rendah), admin berupa panel desktop.

## Coba cepat (tanpa Google)
```bash
npm install
npm run dev        # http://localhost:3000
```
Tanpa kredensial Google, data disimpan di folder `.data/` (khusus uji coba).
Akun contoh: admin `admin` / `admin123`; guru ID `198701012010011001` (password awal = ID).

## Setup produksi (sekali saja)
1. **Google Sheet**: buat spreadsheet kosong, salin ID dari URL-nya ke `SPREADSHEET_ID`.
2. **Service account** (Google Cloud Console): aktifkan *Google Sheets API* → buat Service Account → buat key JSON.
   Isi `GOOGLE_SERVICE_ACCOUNT_EMAIL` (`client_email`) dan `GOOGLE_PRIVATE_KEY` (`private_key`).
   **Share spreadsheet ke email service account itu sebagai Editor.**
3. Jalankan `ADMIN_ID=admin ADMIN_PASSWORD=ganti-ini npm run setup:sheet` → membuat semua tab, dropdown, pengaturan awal, dan akun admin.
4. **Drive & Email**: di Google Cloud aktifkan *Drive API* dan *Gmail API*, buat *OAuth client* (Web application) dengan redirect
   `http://localhost:53682/callback`, isi `GOOGLE_OAUTH_CLIENT_ID/SECRET`, lalu `npm run google:token` (login dengan akun Google sekolah) dan salin `GOOGLE_REFRESH_TOKEN`.
5. Deploy ke Vercel (root directory: `web`), isi semua variabel dari `.env.example`, set `APP_URL`.
6. Login (admin dan guru sama-sama dengan ID + password; selama belum diganti, kolom `password_hash` di sheet berisi `(pass masih ID)`). Login admin → **Pengaturan**: atur titik sekolah di peta, radius, jam kerja, logo, warna.

## Mengelola data
Semua data ada di Google Sheet dan boleh diedit langsung (tambah pegawai, ubah jam, isi gaji). Kolom dibaca berdasarkan **nama header**,
jadi urutan kolom boleh digeser. Jangan mengganti nama header. Password kosong = sama dengan ID. Kolom ID login bernama `id_login`.

## Perangkat ESP32
Perangkat berbicara lewat HTTPS ke API (semua JSON, cocok di Vercel):

| Endpoint | Fungsi |
|---|---|
| `POST /api/device/pair/start` `{serial}` | minta kode 6 digit (tampil di LCD) |
| `POST /api/device/pair/status` `{serial, code}` | polling tiap ±3 dtk; setelah admin klaim, menerima `device_id` + `token` **sekali** |
| `POST /api/device/attendance` `{events:[{finger_id, ts}]}` | kirim scan (batch untuk log offline). Header `Authorization: Bearer <token>` |
| `POST /api/device/heartbeat` `{firmware?, done?}` | tiap ±5 menit (jangan lebih sering; setiap panggilan memakai kuota Vercel dan Sheets): waktu server (sinkron RTC) + perintah (mis. enroll). Perangkat dianggap online bila heartbeat terakhir < 7 menit |

`ts` = `"YYYY-MM-DD HH:mm:ss"` (WIB, dari RTC) atau epoch detik. Event yang sama tidak diproses dua kali, jadi aman dikirim ulang.
Uji tanpa hardware: `node scripts/simulate-device.mjs pair | scan <finger_id> | batch <id@ts,...> | heartbeat`.
Admin menghubungkan perangkat di **Admin → Hubungkan Perangkat** dengan memasukkan kode dari LCD.

## Keuangan & PMB (khusus peran yayasan)

Menu `/admin/keuangan`: ringkasan, murid PMB, kas per pos, aturan & docs PMB per tahun, dan notulen.

- Tab Google Sheet: `PmbTahun`, `PmbMurid`, `PmbBayar`, `KasPmb`, `Notulen`. Dibuat otomatis saat pertama dibaca, jadi `setup:sheet` tidak wajib dijalankan ulang.
- Tarif, gelombang, dan keringanan disimpan per tahun di `PmbTahun`. Rumusnya ada di `src/lib/pmb/aturan.ts`; cek dengan `npx tsx scripts/cek-aturan.ts`.
- Tagihan murid adalah salinan saat mendaftar. Mengubah aturan tidak mengubah tagihan lama.
- Saldo selalu dihitung dari `PmbBayar` + `KasPmb`, tidak pernah disimpan.
