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
const barlow = (w) =>
  fs.readFileSync(
    `node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`,
    "base64",
  );
fs.writeFileSync(
  "Tazos.html",
  fs
    .readFileSync("index.html", "utf8")
    .replace("FONTDATA", font)
    .replace("BARLOW6", barlow(600))
    .replace("BARLOW8", barlow(800))
    .replace("ARTDATA", fs.readFileSync("art.txt", "utf8"))
    .replace("ATLASDATA", fs.readFileSync("atlas.txt", "utf8"))
    .replace("/*SCRIPT*/", () => js),
);
