/**
 * Kompres gambar di browser sebelum upload (hemat kuota & Drive).
 * Sisi terpanjang maks `max` px, JPEG kualitas `quality`. Hasil umumnya 40–90 KB.
 */
export async function compressImage(src: Sumber, max = 720, quality = 0.6): Promise<Blob> {
  const { draw, w, h } = await muat(src);
  const c = gambar(draw, w, h, Math.min(1, max / Math.max(w, h)));
  lepas(draw);

  let q = quality;
  let blob = await toBlob(c, q);
  // Jika masih besar (foto sangat detail), turunkan kualitas bertahap.
  while (blob.size > 120 * 1024 && q > 0.35) {
    q -= 0.1;
    blob = await toBlob(c, q);
  }
  return blob;
}

/** Logo kop surat: PNG supaya latar transparan tidak menjadi hitam, sisi terpanjang maks 400px. */
export async function compressLogo(src: Blob): Promise<{ blob: Blob; rasio: number }> {
  const { draw, w, h } = await muat(src);
  const c = gambar(draw, w, h, Math.min(1, 400 / Math.max(w, h)));
  lepas(draw);
  return { blob: await toBlob(c, 1, "image/png"), rasio: c.width / c.height };
}

/** Batas foto absensi: 25 KB, lebar 400px. */
export const FOTO_ABSEN = { maxBytes: 25 * 1024, lebar: 400, kualitas: 0.7 };

/**
 * Foto absensi: lebar maks 400px, WebP (JPEG bila browser tidak bisa membuat WebP), mulai kualitas 0.7.
 * Bila masih di atas 25 KB, kualitas turun sampai 0.4, lalu ukurannya dikecilkan. Hasil dijamin <= 25 KB.
 */
export async function compressFotoAbsen(src: Sumber): Promise<Blob> {
  const { draw, w, h } = await muat(src);
  try {
    let skala = Math.min(1, FOTO_ABSEN.lebar / w);
    for (let i = 0; i < 12; i++) {
      const c = gambar(draw, w, h, skala);
      for (let q = FOTO_ABSEN.kualitas; q > 0.39; q -= 0.1) {
        let blob = await toBlob(c, q, "image/webp");
        if (blob.type !== "image/webp") blob = await toBlob(c, q); // Safari lama: hasil WebP jadi PNG
        if (blob.size <= FOTO_ABSEN.maxBytes) return blob;
      }
      skala *= 0.85;
    }
    throw new Error("Foto terlalu besar untuk diproses. Coba ambil ulang.");
  } finally {
    lepas(draw);
  }
}

type Sumber = Blob | HTMLCanvasElement | HTMLVideoElement;

function gambar(draw: CanvasImageSource, w: number, h: number, skala: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * skala));
  c.height = Math.max(1, Math.round(h * skala));
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(draw, 0, 0, c.width, c.height);
  return c;
}

const lepas = (draw: CanvasImageSource) => {
  if ("close" in draw && typeof draw.close === "function") draw.close();
};

async function muat(src: Sumber): Promise<{ draw: CanvasImageSource; w: number; h: number }> {
  let w: number, h: number, draw: CanvasImageSource;
  if (src instanceof Blob) {
    const bmp = "createImageBitmap" in window ? await createImageBitmap(src).catch(() => null) : null;
    if (bmp) {
      draw = bmp;
      w = bmp.width;
      h = bmp.height;
    } else {
      const img = await loadImg(src);
      draw = img;
      w = img.naturalWidth;
      h = img.naturalHeight;
    }
  } else if (src instanceof HTMLVideoElement) {
    draw = src;
    w = src.videoWidth;
    h = src.videoHeight;
  } else {
    draw = src;
    w = src.width;
    h = src.height;
  }
  return { draw, w, h };
}

const toBlob = (c: HTMLCanvasElement, q: number, tipe = "image/jpeg") =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Gagal memproses foto"))), tipe, q));

function loadImg(b: Blob) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const url = URL.createObjectURL(b);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      res(img);
    };
    img.onerror = rej;
    img.src = url;
  });
}
