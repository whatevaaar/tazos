import fs from "node:fs";
import { build } from "esbuild";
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
fs.writeFileSync(
  "Tazos.html",
  fs
    .readFileSync("index.html", "utf8")
    .replace("FONTDATA", font)
    .replace("ARTDATA", fs.readFileSync("art.txt", "utf8"))
    .replace("ATLASDATA", fs.readFileSync("atlas.txt", "utf8"))
    .replace("/*SCRIPT*/", () => js),
);
