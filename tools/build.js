import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
// Las rutas son de la raíz del repo, se corra desde donde se corra.
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
let js = (
  await build({
    entryPoints: ["game.js"],
    bundle: true,
    write: false,
    minify: true,
    loader: { ".webp": "dataurl" },
  })
).outputFiles[0].text;
let font = fs.readFileSync(
  "node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2",
  "base64",
);
const barlow = (w) =>
  fs.readFileSync(
    `node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`,
    "base64",
  );
const html = fs
  .readFileSync("index.html", "utf8")
  .replace("FONTDATA", font)
  .replace("BARLOW6", barlow(600))
  .replace("BARLOW8", barlow(800))
  .replace("ARTDATA", fs.readFileSync("assets/art.txt", "utf8"))
  .replace("ATLASDATA", fs.readFileSync("assets/atlas.txt", "utf8"))
  .replace("/*SCRIPT*/", () => js);
fs.writeFileSync("Tazos.html", html);
// dist/: el sitio instalable (PWA) que publica Vercel. El hash del build
// versiona la caché del service worker: cada deploy invalida la anterior.
const version = createHash("sha256").update(html).digest("hex").slice(0, 12);
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist/icons", { recursive: true });
fs.writeFileSync("dist/index.html", html);
fs.writeFileSync(
  "dist/sw.js",
  fs.readFileSync("sw.js", "utf8").replace("VERSION", version),
);
fs.copyFileSync("manifest.webmanifest", "dist/manifest.webmanifest");
for (const f of fs.readdirSync("icons"))
  fs.copyFileSync(`icons/${f}`, `dist/icons/${f}`);
