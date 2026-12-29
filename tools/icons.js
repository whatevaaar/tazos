// Genera la marca que no vive en el juego, desde assets/marca/yeti.webp y el
// logo (src/ui/logo.js). Correr con `npm run icons` si cambia el arte:
//
//   icons/icon-{180,192,512}.png   los de la PWA y el de iPhone
//   icons/icon-maskable-512.png    Android lo recorta: la chapa entera cabe
//                                  en la zona segura (el círculo del 80 %)
//   icons/compartir.jpg            la imagen de los enlaces, 1200×630
//   artifacts/icon-ios-1024.png    para la App Store: RGB sin canal alfa. No
//                                  se versiona (pesa 2 MB) ni va al sitio
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { logo } from "../src/ui/logo.js";
import { indexed, rgb } from "./png.js";
// Las rutas son de la raíz del repo, se corra desde donde se corra.
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const STORE = 1024,
  MASK = 512,
  // Colores de los íconos del sitio: con 128 no se distingue y pesan menos.
  COLORS = 128,
  SITE = [180, 192, MASK],
  // La imagen de los enlaces: dónde va cada cosa (px).
  SHARE = {
    ...{ width: 1200, height: 630, quality: 0.7, glow: 0.7 },
    chapa: { x: 325, y: 315, r: 271 },
    logo: [618, 150, 540, 238],
    lines: [
      ["Chapas de banqueta", "46px Anton", "#f6ead0", 884, 462],
      ["Lanza, voltea y colecciona", "34px Anton", "#ffd34d", 884, 514],
    ],
  },
  // La chapa en el arte (centro y radio, en partes de su lado), su sombra, y
  // cuánto mide en el recortable: un pelo menos que el 40 % del lado, el
  // radio de la zona segura.
  DISC = { x: 0.5, y: 0.4957, r: 0.468, blur: 0.17, drop: 0.05, safe: 0.392 },
  // Bytes que se pasan a texto de una vez.
  CHUNK = 8192;
const data = (file, type) =>
  `data:${type};base64,` + fs.readFileSync(file, "base64");
const font = (name) =>
  data(`node_modules/@fontsource/${name}-normal.woff2`, "font/woff2");
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setContent(
  `<style>@font-face{font-family:Anton;src:url(${font("anton/files/anton-latin-400")})}</style><p style="font-family:Anton">.</p>`,
);
// El dibujo, en el navegador: el lienzo en bytes RGBA (o en JPEG).
const draw = (what, size) =>
  page.evaluate(
    async ({ what, size, yeti, mark, share, disc, step }) => {
      const load = async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      };
      const art = await load(yeti),
        canvas = document.createElement("canvas"),
        c = canvas.getContext("2d", { alpha: false });
      c.imageSmoothingQuality = "high";
      const chapa = (x, y, r) => {
        const side = r / disc.r;
        c.save();
        c.shadowColor = "#000a";
        c.shadowBlur = r * disc.blur;
        c.shadowOffsetY = r * disc.drop;
        c.beginPath();
        c.arc(x, y, r, 0, 2 * Math.PI);
        c.fillStyle = "#0b2b2b";
        c.fill();
        c.restore();
        c.save();
        c.beginPath();
        c.arc(x, y, r, 0, 2 * Math.PI);
        c.clip();
        c.drawImage(art, x - disc.x * side, y - disc.y * side, side, side);
        c.restore();
      };
      const ground = (w, h) => {
        const g = c.createRadialGradient(
          w / 2,
          h / 2,
          0,
          w / 2,
          h / 2,
          w * share.glow,
        );
        g.addColorStop(0, "#1d5550");
        g.addColorStop(1, "#08201f");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      };
      if (what === "share") {
        const { width: w, height: h, quality, chapa: at } = share;
        canvas.width = w;
        canvas.height = h;
        ground(w, h);
        chapa(at.x, at.y, at.r);
        const image = await load(
          "data:image/svg+xml," + encodeURIComponent(mark),
        );
        c.drawImage(image, ...share.logo);
        c.textAlign = "center";
        for (const [text, face, color, x, y] of share.lines) {
          c.font = face;
          c.fillStyle = color;
          c.fillText(text, x, y);
        }
        return canvas.toDataURL("image/jpeg", quality).split(",")[1];
      }
      canvas.width = canvas.height = size;
      if (what === "mask") {
        ground(size, size);
        chapa(size / 2, size / 2, size * disc.safe);
      } else c.drawImage(art, 0, 0, size, size);
      const bytes = c.getImageData(0, 0, size, size).data;
      let text = "";
      for (let i = 0; i < bytes.length; i += step)
        text += String.fromCharCode(...bytes.subarray(i, i + step));
      return btoa(text);
    },
    {
      ...{ what, size, share: SHARE, disc: DISC, step: CHUNK },
      yeti: data("assets/marca/yeti.webp", "image/webp"),
      mark: logo("w").replace(
        "<svg",
        '<svg xmlns="http://www.w3.org/2000/svg" width="1218" height="537"',
      ),
    },
  );
const small = (bytes, w, h) => indexed(bytes, w, h, COLORS);
const save = async (file, encode, what, size) => {
  const bytes = Buffer.from(await draw(what, size), "base64"),
    out = encode ? encode(bytes, size, size) : bytes;
  fs.writeFileSync(file, out);
  console.log(file, out.length + " bytes");
};
await page.evaluate(() => document.fonts.ready);
for (const size of SITE)
  await save(`icons/icon-${size}.png`, small, "icon", size);
await save("icons/icon-maskable-512.png", small, "mask", MASK);
await save("icons/compartir.jpg", null, "share");
fs.mkdirSync("artifacts", { recursive: true });
await save("artifacts/icon-ios-1024.png", rgb, "icon", STORE);
await browser.close();
