// Service worker minimal: hanya agar aplikasi bisa dipasang. Tidak menyimpan halaman/API
// sehingga data absensi selalu terbaru dan setiap deploy langsung terlihat.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
