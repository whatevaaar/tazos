// Genera los íconos de la PWA (icons/*.png). Correr con `npm run icons` si cambia el arte.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
// Las rutas son de la raíz del repo, se corra desde donde se corra.
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const art = fs.readFileSync("assets/gen1/fronts/nessie.webp", "base64");
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
for (const size of [180, 192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:radial-gradient(at 40% 15%,#32504b,#0d1818 80%)">
    <div style="width:76%;aspect-ratio:1;border-radius:50%;padding:2.2%;background:linear-gradient(135deg,#fff6c9,#c9a43a 45%,#6b5214);box-shadow:0 ${size * 0.02}px ${size * 0.05}px #0009">
      <img src="data:image/webp;base64,${art}" style="width:100%;height:100%;display:block;border-radius:50%">
    </div></body>`);
  await page.waitForFunction(() => document.images[0].complete);
  await page.screenshot({ path: `icons/icon-${size}.png` });
}
await browser.close();
