# 📋 PROJECT RECAP & HANDOVER: SISTEM ABSENSI SIDIK JARI IOT (ESP32 + AS608 + RTC DS3231 + 3D PRINT ENCLOSURE)

Dokumen ini berisi seluruh konteks teknis, keputusan desain rangkaian *tight-budget*, spesifikasi dimensi casing 3D print (skala 1:1 mm), serta daftar pekerjaan lanjutan agar dapat langsung dilanjutkan tanpa kehilangan konteks.

---

## 1. Gambaran Umum Proyek & Prinsip Desain
* **Tujuan:** Membuat mesin absensi sidik jari mandiri (*standalone*) berbasis IoT yang dapat dipasang di dinding maupun di dalam panel listrik (rel DIN 35mm), dengan kemampuan tetap mencatat absensi secara akurat saat koneksi internet/Wi-Fi terputus.
* **Prinsip Anggaran (*Tight Budget*):** Mengoptimalkan komponen yang sudah ada tanpa membeli modul konverter tambahan (*level shifter* atau modul MicroSD) melalui modifikasi aman pada jalur I2C dan pemanfaatan memori Flash internal ESP32.

---

## 2. Spesifikasi Hardware, Rangkaian & Modifikasi Teknis

### A. Komponen Utama
1. **Mikrokontroler:** Wemos D1 Mini ESP32 (`MH-ET LIVE ESP32 Mini Kit` / `ESP-WROOM-32`, port Micro USB, Flash 4 MB).
2. **Sensor Biometrik:** AS608 Optical Fingerprint Sensor.
   * **Kapasitas Memori Internal:** Maksimal **162 template sidik jari** (`ID 0–161`, atau 81 orang jika 2 jari/orang).
   * **Catu Daya & Logika:** Disuplai dari pin **`3V3` (3.3V)** Wemos D1 Mini ESP32 agar level logika UART (`TX/RX`) aman langsung di tegangan 3.3V tanpa *level shifter*. Baudrate default: `57600 bps`.
3. **Display:** LCD 16x2 (`1602`) + Modul I2C Backpack (`PCF8574`, alamat default `0x27`).
   * **Catu Daya:** Disuplai **`5V`** dari jalur input USB agar lampu latar dan kontras layar tetap cerah.
4. **Real-Time Clock (RTC):** Modul **RTC DS3231** (tipe mini / ZS-042, alamat I2C `0x68`) + Baterai koin backup **CR2032 (3V)**.
   * **Fungsi:** Sinkronisasi waktu presisi (*timekeeper*) untuk mencatat *timestamp* presensi saat alat beroperasi *offline* tanpa internet/NTP.
   * **Catu Daya:** Disuplai dari pin **`3V3` (3.3V)** ESP32.
5. **Input Pengguna:** Keypad Membran **4x4 Matrix** (8 pin konektor kabel ribbon pitch 2.54 mm).
6. **Indikator Suara:** **Buzzer Aktif 3V / 3.3V** (diameter 12 mm).
   * **Proteksi Pin:** Dipasang seri dengan **1× Resistor `100Ω – 220Ω`** langsung ke pin GPIO ESP32 (hanya dibunyikan singkat `100–250 ms` untuk notifikasi scan berhasil/gagal agar arus tetap aman di bawah batas GPIO ESP32).
7. **Power Input:** Soket **USB Type-C Female 4-Pin** dengan pelat lubang sekrup (*screw-mount*).
   * *Catatan Kabel:* Karena menggunakan versi 4-pin tanpa resistor CC `5.1kΩ`, sumber daya wajib menggunakan kabel **USB-A to Type-C** (bukan *Type-C to Type-C*).
8. **Board Rangkaian & Komponen Pendukung:**
   * PCB Lubang (*Perfboard*) 1 layer ukuran **5 × 7 cm (`50.0 × 70.0 mm`)**.
   * Pin header *female* (agar Wemos D1 Mini ESP32 bisa dicabut-pasang).
   * Pin header *male* `1×8` (untuk konektor kabel ribbon keypad 4x4).
   * Konektor JST-XH 4-pin (2 set untuk LCD & AS608) dan JST-XH 2-pin (untuk soket daya USB-C) agar *Front Shell* dan *Back Cover* mudah dibongkar-pasang.
   * Kapasitor Elko **`100–470µF`** + Kapasitor Keramik **`100nF`** pada jalur catu daya untuk mencegah *brownout* / reset saat sensor AS608 menyalakan LED optik.
   * **4× Resistor `10kΩ`** (hanya jika pin kolom keypad menggunakan pin *input-only* ESP32 yaitu `GPIO34, GPIO35, GPIO36, GPIO39` yang tidak memiliki *internal pull-up*).

### B. Aturan Modifikasi Jalur I2C 3.3V (Wajib Diterapkan Sebelum Perakitan)
* **Masalah:** Modul I2C Backpack LCD 16x2 disuplai `5V` dan memiliki 2 resistor *pull-up* SMD bawaan (kode `472` / `4.7kΩ`) yang terhubung ke rail `5V`. Jika tidak dilepas, tegangan `5V` akan masuk ke pin `GPIO21 (SDA)` dan `GPIO22 (SCL)` ESP32 yang hanya toleran `3.3V`.
* **Solusi Tanpa Level Shifter (Rp 0):**
  1. **Congkel/lepas 2 resistor pull-up SMD (`472`)** pada papan hijau I2C Backpack LCD 16x2.
  2. Suplai **RTC DS3231 dari jalur `3.3V`** — modul DS3231 sudah memiliki resistor *pull-up* `4.7kΩ` bawaan ke VCC-nya sehingga jalur `SDA` dan `SCL` otomatis ter-*pull-up* dengan aman ke **`3.3V`**.
  3. *(Jika memakai modul DS3231 tipe biru ZS-042 dengan baterai CR2032 non-rechargeable)*: Congkel/lepas resistor/dioda *charging* (bertanda `201`) di dekat pin VCC modul DS3231 agar baterai CR2032 tidak dialiri arus pengisian dan tidak menggelembung.

### C. Arsitektur Penyimpanan Log Absensi Offline
* **Media Penyimpanan:** Menggunakan sistem file **`LittleFS`** pada memori Flash internal Wemos D1 Mini ESP32 (4 MB) — **jangan menggunakan `EEPROM.h`** karena tidak memiliki *wear leveling*.
* **Kapasitas & Alur Kerja:**
  * Sisa partisi `LittleFS` (`~1.5 – 2 MB`) sanggup menampung **> 50.000 baris log absensi** format CSV (misal: `14,2026-12-11 07:30:05`).
  * **Mode Online:** Saat Wi-Fi terhubung, jam RTC DS3231 disinkronkan berkala via NTP, log absensi dikirim langsung ke server/API, dan antrean log *offline* (jika ada) otomatis diunggah lalu dihapus dari Flash.
  * **Mode Offline:** Saat Wi-Fi/server terputus, log tetap dicatat dengan *timestamp* akurat dari RTC DS3231 dan disimpan (*append*) ke file `/offline_log.csv` di `LittleFS`.

---

## 3. Spesifikasi Desain Casing 3D Print (3 Bagian Terpisah)

* **Dimensi Luar Total (Terakit):** **`165.0 mm (Tinggi) × 125.0 mm (Lebar) × 48.0 mm (Tebal)`**.
* **Ketebalan Dinding & Fillet:** Ketebalan dinding **`2.4 mm`**, radius sudut luar **`R6.0 mm`**.
* **Rekomendasi Cetak 3D:** Filamen **PETG** atau **PLA+** (khusus Klip DIN Rail wajib **PETG**), *layer height* `0.2 mm`, *infill* `15–20%` (khusus Klip DIN Rail `30–40%`).

### Bagian 1 — `Front Shell` (Panel Depan — Tebal `26.0 mm`)
* **LCD 16x2 (Atas Tengah):**
  * Lubang layar bersih: **`71.5 × 24.5 mm`**.
  * Dudukan internal: **4 tiang baut (*standoff*) M2.5/M3** berjarak **`75.0 × 31.0 mm`**.
* **Keypad 4x4 (Kiri Bawah):**
  * Cekungan tempel (*recess* kedalaman `0.5 mm`): **`70.0 × 78.0 mm`**.
  * Celah masuk kabel ribbon: **`14.0 × 2.2 mm`** di tepi bawah area keypad.
* **Sensor Sidik Jari AS608 (Kanan Bawah):**
  * Lubang jendela optik: **`15.5 × 19.5 mm`**.
  * Kantung penahan (*pocket*) internal: **`21.5 × 45.5 mm`** dengan kedalaman **`12.0 mm`** agar sensor tidak terdorong ke dalam saat ditekan jari.
* **Pengunci Sudut:** 4 tiang sudut internal untuk sekrup M3 dari belakang.

### Bagian 2 — `Back Cover` (Tutup Belakang — Tebal `22.0 mm`)
* **Pengunci Casing:** Dikunci ke *Front Shell* menggunakan **4 sekrup M3** (`M3×16mm` atau `M3×20mm`) di keempat sudut.
* **Dudukan PCB 5×7 cm:** **4 standoff M3 internal** berjarak **`44.0 × 64.0 mm`**, posisi digeser ke atas (`Y +12 mm` dari titik tengah) agar menyisakan ruang kabel di bagian bawah.
* **Port USB Type-C (Menghadap Lurus ke Bawah):**
  * Terletak di dinding alas bawah (bukan di punggung belakang, agar kabel daya tidak tertekuk saat menempel ke dinding).
  * Lubang oval: **`9.2 × 3.4 mm`**.
  * Lubang baut pengunci: **2 lubang baut M2** berjarak pusat **`15.0 mm`**.
* **Wall-Mount Keyholes (Gantungan Dinding):**
  * 2 lubang *keyhole* di sisi kiri-kanan atas belakang berjarak antar pusat **`92.0 mm`** (`90–95 mm`), diameter lubang masuk **`Ø 8.5 mm`**, lebar alur geser **`4.5 mm`**.
* **Lubang Baut Klip DIN Rail:** 2 lubang tembus M3 di tengah belakang berjarak vertikal **`30.0 mm`**.

### Bagian 3 — `Klip DIN Rail 35mm` (Lepas-Pasang, Terpisah)
* **Pemasangan:** Dipasang ke bagian tengah belakang *Back Cover* menggunakan **2 baut `M3 × 8mm`** (jarak pusat lubang vertikal **`30.0 mm`**) sehingga dapat dilepas-pasang seperti MCB apabila unit ingin ditempel rata ke dinding.
* **Dimensi Slot Rel:** Lebar alur rel **`35.4 mm`** (toleransi `+0.4 mm` untuk rel standar **TS35 / EN 60715**) dilengkapi pengunci pegas (*spring latch*) di sisi bawah.
* **Orientasi Cetak 3D:** Wajib dicetak **menyamping (*sideways*)** dengan filamen **PETG** agar alur lapisan (*layer lines*) mengikuti kontur pegas sehingga lentur dan tidak mudah patah saat diklik ke rel.

---

## 4. Daftar Kebutuhan Fasteners (Baut & Mur)
* **4× Baut M3 × 16mm / 20mm + Mur M3** (mengunci keempat sudut *Front Shell* ke *Back Cover*).
* **6× Baut M3 × 8mm** (4 buah untuk PCB `50×70 mm` ke *standoff* dalam, 2 buah untuk *Klip DIN Rail* di belakang).
* **4× Baut M2.5 atau M3 × 6mm** (mengunci papan LCD 16x2 ke *standoff* dalam *Front Shell*).
* **2× Baut M2 × 6mm + Mur M2** (mengunci pelat soket USB Type-C Female di dinding bawah *Back Cover*).

---

## 5. Status Progres & Langkah Selanjutnya yang Dibutuhkan User
* **[Selesai]** Perencanaan arsitektur hardware, modifikasi jalur I2C 3.3V *tight-budget*, spesifikasi dimensi casing 3D, serta visualisasi *3D CAD Viewer & Exploded View* interaktif.
* **[Belum Dibuat — Prioritas Lanjutan]:**
  1. **Skema Wiring Final & Tata Letak PCB 5×7 cm:** Pemetaan pin GPIO Wemos D1 Mini ESP32 yang aman (menghindari konflik *strapping pins* `GPIO0, GPIO2, GPIO12, GPIO15`) untuk **AS608 (UART2)**, **LCD 16x2 + RTC DS3231 (I2C GPIO21/22)**, **Keypad 4x4 (8 pin)**, dan **Buzzer Aktif 3.3V + resistor seri**.
  2. **Kode OpenSCAD (`.scad`) Lengkap & Parametrik:** Script siap render menjadi file `.STL` untuk ketiga bagian casing (*Front Shell*, *Back Cover*, dan *Klip DIN Rail 35mm*).
  3. **Firmware ESP32 Lengkap (Arduino IDE / PlatformIO):** Kode program terintegrasi yang mencakup:
     * Menu Keypad 4x4 (Mode Absensi, Mode Admin/PIN untuk *Enroll* sidik jari baru, Hapus ID, dan Atur Jam RTC).
     * Tampilan antarmuka informatif di LCD 16x2 + umpan balik nada Buzzer.
     * Manajemen waktu RTC DS3231 + sinkronisasi NTP otomatis.
     * Pencatatan log *offline* berbasis **`LittleFS`** (`/offline_log.csv`) dan pengiriman data otomatis (*auto-sync* HTTP POST/JSON) saat koneksi Wi-Fi pulih.