import { count, columns, size, data } from "./masks.js";

export const atlas = new Image();
atlas.src = data;
export const readyMasks = atlas.decode();
export const rows = Math.ceil(count / columns);

// Canvas fallback and collection. Preserve dark outlines even if the
// segmentation includes ink in the background.
export function printFace(original, id, style) {
  if (style < 2 || id >= count) return original;
  const canvas = document.createElement("canvas");
  const w = (canvas.width = canvas.height = original.width);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(
    atlas,
    (id % columns) * size,
    Math.floor(id / columns) * size,
    size,
    size,
    0,
    0,
    w,
    w,
  );
  const mask = ctx.getImageData(0, 0, w, w).data;
  ctx.clearRect(0, 0, w, w);
  ctx.drawImage(original, 0, 0);
  const img = ctx.getImageData(0, 0, w, w),
    a = img.data;
  for (let i = 0; i < a.length; i += 4) {
    const light = (a[i] * 0.3 + a[i + 1] * 0.6 + a[i + 2] * 0.1) / 255;
    const amount = (1 - mask[i] / 255) * Math.min(1, light * 4);
    if (amount === 0) continue;
    const x = ((i / 4) % w) / w,
      y = Math.floor(i / 4 / w) / w,
      t = x + 0.52 * y;
    const steel =
      85 + 90 * light + 45 * Math.cos(15 * t) + 8 * Math.sin(340 * y);
    for (let k = 0; k < 3; k++) {
      const tone =
        style === 2 ? steel + 12 * k : 155 + 100 * Math.cos(t * 10 + k * 2.094);
      a[i + k] += (tone - a[i + k]) * amount * (style === 2 ? 0.87 : 0.56);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
