import { ICE, iceLayers } from "./ice.js";
import { AQUA, drink, stillAqua } from "./aqua.js";
import { count, columns, size, data } from "./masks.js";

export const atlas = new Image();
atlas.src = data;
export const readyMasks = atlas.decode();
export const rows = Math.ceil(count / columns);

// Canvas fallback and collection. Preserve dark outlines even if the
// segmentation includes ink in the background.
export function printFace(original, id, style) {
  if (style < 2 || id == null || id >= count) return original;
  const canvas = document.createElement("canvas");
  const w = (canvas.width = canvas.height = original.width);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (style === AQUA && id === ICE) {
    const layers = iceLayers(original);
    stillAqua(ctx, layers.background, drink(id), w);
    ctx.drawImage(layers.foreground, 0, 0);
    return canvas;
  }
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
  if (style === AQUA) {
    stillAqua(ctx, original, drink(id), w);
    const wet = ctx.getImageData(0, 0, w, w);
    restoreInk(wet.data, a, mask);
    ctx.putImageData(wet, 0, 0);
    return canvas;
  }
  for (let i = 0; i < a.length; i += 4) {
    const light = (a[i] * 0.3 + a[i + 1] * 0.6 + a[i + 2] * 0.1) / 255;
    const fg = mask[i] / 255;
    const x = (((i / 4) % w) / w) * 2 - 1;
    const y = 1 - (Math.floor(i / 4 / w) / w) * 2;
    const angle = Math.atan2(y, x),
      r = Math.hypot(x, y);
    const ink = Math.min(1, light * 4);
    const sweep = x + 0.46 * y - 0.55;
    if (style === 2) {
      const roll = 0.5 + 0.5 * Math.cos(3 * angle - 1.65);
      const gleam = Math.max(0, Math.cos(7 * sweep));
      const steel =
        70 +
        60 * roll +
        45 * gleam +
        fg * (60 + 65 * light - 45 * roll) +
        6 * Math.sin(310 * r);
      const enamel =
        fg *
        Math.min(
          1,
          Math.max(0, (a[i] - Math.max(a[i + 1] * 0.7, a[i + 2])) / 135),
        ) *
        0.85;
      for (let k = 0; k < 3; k++) {
        const tone = steel * (0.89 + 0.055 * k);
        a[i + k] += (tone - a[i + k]) * ink * (1 - enamel);
      }
    } else {
      const fan = Math.sin(5 * angle - 1.1 + 4 * r);
      const wave = 5 * sweep + 1.9 * fan * Math.min(1, r * 2);
      const foil = Math.max(
        1 - fg,
        Math.min(1, Math.max(0, (r - 0.67) * 4)) *
          Math.min(1, Math.max(0, (y + 0.72) * 2.6)),
      );
      for (let k = 0; k < 3; k++) {
        const tone = 135 + 120 * Math.cos(wave + k * 2.094);
        a[i + k] += (tone - a[i + k]) * ink * foil * 0.9;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Match the shader's smoothstep for the static, cached Canvas2D face.
export function restoreInk(wet, dry, mask) {
  const pixel = 4,
    white = 255,
    low = 0.25,
    width = 0.5,
    cubic = 3;
  for (let i = 0; i < wet.length; i += pixel) {
    const t = Math.max(0, Math.min(1, (mask[i] / white - low) / width));
    const cover = t * t * (cubic - 2 * t);
    for (let j = i; j < i + pixel; j++) wet[j] += cover * (dry[j] - wet[j]);
  }
}
