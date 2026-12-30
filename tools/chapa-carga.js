// La chapa que gira mientras carga (#boot): el Yeti, que toda cuenta nueva
// trae de lanzador, y el reverso de su familia. Saca de los mismos archivos
// que usa el juego las dos caras, chicas, para que build.js las ponga en línea
// en el CSS del loader. El build no puede hacerlo solo: achicar un WebP pide un
// navegador, y Vercel compila sin él.
//
//   assets/art.txt, celda 0            →  assets/marca/carga-frente.webp
//   assets/gen1/backs/criptidos.webp   →  assets/marca/carga-reverso.webp
//
// Correr con `npm run chapa-carga` si cambia alguno de los dos.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
// Las rutas son de la raíz del repo, se corra desde donde se corra.
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const art = fs.readFileSync("assets/art.txt", "utf8"),
  back = fs.readFileSync("assets/gen1/backs/criptidos.webp", "base64");
// `cut`: el recorte del Yeti en la hoja, el de SHEET en src/render/faces.js
// (px); sin él, la imagen entera. El reverso se ve de paso y va más chico.
const FACES = [
  { to: "frente", src: art, cut: [5, 5, 390, 390], size: 192, quality: 0.3 },
  { to: "reverso", src: back, size: 152, quality: 0.1 },
];
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
for (const face of FACES) {
  const webp = await page.evaluate(async ({ src, cut, size, quality }) => {
    const image = new Image();
    image.src = "data:image/webp;base64," + src;
    await image.decode();
    const canvas = document.createElement("canvas"),
      c = canvas.getContext("2d");
    canvas.width = canvas.height = size;
    c.imageSmoothingQuality = "high";
    // Fuera del círculo no se ve nada: transparente pesa menos.
    c.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
    c.clip();
    const from = cut ?? [0, 0, image.naturalWidth, image.naturalHeight];
    c.drawImage(image, ...from, 0, 0, size, size);
    return canvas.toDataURL("image/webp", quality).split(",")[1];
  }, face);
  const file = `assets/marca/carga-${face.to}.webp`;
  fs.writeFileSync(file, webp, "base64");
  console.log(file, fs.statSync(file).size, "bytes");
}
await browser.close();
