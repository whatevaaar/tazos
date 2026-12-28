import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export async function checkAquaArt(page) {
  const urls = [58, 59, 60, 61, 62, 63, 64, 65, "float"].map(
    (name) =>
      "data:image/webp;base64," +
      readFileSync(
        new URL("../../assets/gen3/" + name + ".webp", import.meta.url),
        "base64",
      ),
  );
  const errors = await page.evaluate(async (urls) => {
    const bad = [];
    for (const [n, url] of urls.entries()) {
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement("canvas"),
        w = (canvas.width = img.width),
        h = (canvas.height = img.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, w, h).data;
      if (n === 8) {
        if (w !== 1024 || h !== 512) bad.push("atlas");
        for (let i = 0; i < data.length; i += 4) {
          const x = (i / 4) % 256,
            y = Math.floor(i / 4 / w) % 256;
          if (Math.min(x, y, 255 - x, 255 - y) < 8 && data[i + 3] > 0) {
            bad.push("margen del flotante");
            break;
          }
        }
      } else {
        if (w !== h) bad.push(n);
        for (let i = 0; i < data.length; i += 4) {
          const distance = Math.hypot(
            ((i / 4) % w) + 0.5 - w / 2,
            Math.floor(i / 4 / w) + 0.5 - h / 2,
          );
          if (
            (distance < w / 2 - 2 && data[i + 3] < 250) ||
            (distance > w / 2 + 1 && data[i + 3] > 0) ||
            (distance > w * 0.46 && distance < w * 0.48 && data[i] > 135)
          ) {
            bad.push(n + 58);
            break;
          }
        }
      }
    }
    return bad;
  }, urls);
  assert.deepEqual(
    errors,
    [],
    "Frentes circulares, aro limpio y celdas transparentes sin sangrado",
  );
}
