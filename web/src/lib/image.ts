/**
 * Kompres gambar di browser sebelum upload (hemat kuota & Drive).
 * Sisi terpanjang maks `max` px, JPEG kualitas `quality`. Hasil umumnya 40–90 KB.
 */
export async function compressImage(src: Blob | HTMLCanvasElement | HTMLVideoElement, max = 720, quality = 0.6): Promise<Blob> {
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
  const scale = Math.min(1, max / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(draw, 0, 0, c.width, c.height);
  if ("close" in draw && typeof draw.close === "function") draw.close();

  let q = quality;
  let blob = await toBlob(c, q);
  // Jika masih besar (foto sangat detail), turunkan kualitas bertahap.
  while (blob.size > 120 * 1024 && q > 0.35) {
    q -= 0.1;
    blob = await toBlob(c, q);
  }
  return blob;
}

const toBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Gagal memproses foto"))), "image/jpeg", q));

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
