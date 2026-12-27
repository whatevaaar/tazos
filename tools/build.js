import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
// Las rutas son de la raíz del repo, se corra desde donde se corra.
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
// Ganchos que solo leen las pruebas de Playwright. Tazos.html (lo que abren
// las pruebas) los lleva; dist/ (producción) no: esbuild cambia cada uno por
// undefined y el minificador borra la línea entera.
const TEST_HOOKS = { "globalThis.__discs": "undefined" };
const hash = (buf) =>
  createHash("sha256").update(buf).digest("hex").slice(0, 10);

// UX-1 (carga inicial): el arte y el wasm de Rapier ya no van en base64
// dentro del JS. Cada `import x from "….webp"` se vuelve su clave (la ruta) y
// el archivo se junta, tal cual y sin recomprimir, en uno de tres paquetes:
// `inicio` (lo del primer tiro), `calle` (frentes de cada generación y
// reversos de Gen II en adelante: sobres y rivales) y `canal` (Canal 99 y
// ediciones); los dos últimos se bajan tras el primer cuadro. La carpeta
// decide el paquete (GRUPOS, el primero que cumple). src/cargador.js los
// baja con avance real y src/activos.js les da una URL a cada imagen.
// Ver ADR 0005 y HANDOFF §5, «Carga inicial (UX-1)».
const art = new Map();
let wasm = null;
const GRUPOS = {
  canal: /^assets\/canal99\/|^editions\.webp$/,
  calle: /^assets\/gen\d+\/fronts\/|^assets\/gen(?!1\/)\d+\/backs\//,
  inicio: /./,
};
const grupoDe = (key) => Object.keys(GRUPOS).find((g) => GRUPOS[g].test(key));
const activos = {
  name: "activos",
  setup(b) {
    b.onLoad({ filter: /\.webp$/ }, (a) => {
      const key = path.relative(".", a.path).replaceAll("\\", "/");
      art.set(key, fs.readFileSync(a.path));
      return { contents: `export default ${JSON.stringify(key)};` };
    });
    // rapier3d-compat trae su wasm en base64 dentro del JS (4.3 MB). Se saca
    // a su archivo y la inicialización lo pide al cargador.
    b.onLoad({ filter: /rapier3d-compat[\\/]dist[\\/]rapier\.mjs$/ }, (a) => {
      const src = fs.readFileSync(a.path, "utf8");
      // `X.toByteArray("AGFzbQ…").buffer`, buscado sin regex (Sonar S8786).
      const marca = `.toByteArray("AGFzbQ`;
      const at = src.indexOf(marca);
      if (at < 0 || src.includes(marca, at + 1))
        throw new Error(
          `build: el wasm de Rapier no aparece una sola vez en ${a.path}; ` +
            "revisa tools/build.js tras actualizar Rapier.",
        );
      let from = at;
      while (/[\w$]/.test(src[from - 1])) from--;
      const b64 = at + marca.length - 6,
        quote = src.indexOf(`")`, b64);
      let to = quote + 2;
      if (src.startsWith(".buffer", to)) to += ".buffer".length;
      wasm = Buffer.from(src.slice(b64, quote), "base64");
      return {
        contents:
          src.slice(0, from) + "globalThis.tazosCarga.wasm()" + src.slice(to),
      };
    });
  },
};
const bundle = async (define) =>
  (
    await build({
      entryPoints: ["game.js"],
      bundle: true,
      write: false,
      minify: true,
      plugins: [activos],
      define,
    })
  ).outputFiles[0].text;
const solo = await bundle();
const site = await bundle(TEST_HOOKS);
const cargador = (
  await build({
    entryPoints: ["src/cargador.js"],
    bundle: true,
    write: false,
    minify: true,
    format: "iife",
  })
).outputFiles[0].text;

// Los dos fondos que ya eran base64 (assets/art.txt y assets/atlas.txt).
for (const k of ["art", "atlas"])
  art.set(k, Buffer.from(fs.readFileSync(`assets/${k}.txt`, "utf8"), "base64"));
function paquete(enGrupo) {
  const items = {},
    partes = [];
  let at = 0;
  const keys = [...art.keys()].filter((k) => enGrupo(k));
  for (const key of keys.sort((x, y) => x.localeCompare(y))) {
    const buf = art.get(key);
    items[key] = [at, buf.length];
    partes.push(buf);
    at += buf.length;
  }
  return { bytes: Buffer.concat(partes), items };
}
const paquetes = {
  inicio: paquete((k) => grupoDe(k) === "inicio"),
  calle: paquete((k) => grupoDe(k) === "calle"),
  canal: paquete((k) => grupoDe(k) === "canal"),
};

// El manifiesto que lee el cargador. `url` da cada archivo: en Tazos.html un
// data: URL (sigue autocontenido, para pruebas y para pasarlo de mano en
// mano); en dist/, un archivo con hash en el nombre.
function manifiesto(url, js) {
  const entry = (name, ext, bytes) => ({
    url: url(name, ext, bytes),
    bytes: bytes.length,
  });
  const grupos = {};
  for (const [name, p] of Object.entries(paquetes))
    grupos[name] = { ...entry(name, "bin", p.bytes), items: p.items };
  return {
    wasm: entry("rapier", "wasm", wasm),
    ...(js && { js: entry("juego", "js", Buffer.from(js)) }),
    grupos,
  };
}
const fuente = (f) => fs.readFileSync(f, "base64");
const barlow = (w) =>
  fuente(
    `node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${w}-normal.woff2`,
  );
const page = fs
  .readFileSync("index.html", "utf8")
  .replace(
    "FONTDATA",
    fuente("node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2"),
  )
  .replace("BARLOW6", barlow(600))
  .replace("BARLOW8", barlow(800))
  .replace("/*CARGA_CSS*/", () => fs.readFileSync("src/carga.css", "utf8"));
const html = (m, js) =>
  page
    .replace(
      "/*CARGA*/",
      () => `globalThis.TAZOS=${JSON.stringify(m)};${cargador}`,
    )
    .replace("/*SCRIPT*/", () => js);

const MIME = { bin: "application/octet-stream", wasm: "application/wasm" };
fs.writeFileSync(
  "Tazos.html",
  html(
    manifiesto(
      (name, ext, bytes) =>
        `data:${MIME[ext]};base64,${bytes.toString("base64")}`,
    ),
    solo,
  ),
);

// dist/: el sitio instalable (PWA) que publica Vercel. Los archivos de a/
// llevan el hash de su contenido: vercel.json los sirve inmutables y sw.js
// los precachea. El hash del HTML (que nombra a todos) versiona la caché.
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist/icons", { recursive: true });
fs.mkdirSync("dist/a");
const files = [];
const index = html(
  manifiesto((name, ext, bytes) => {
    const f = `a/${name}.${hash(bytes)}.${ext}`;
    fs.writeFileSync(`dist/${f}`, bytes);
    files.push(f);
    return f;
  }, site),
  "",
);
const version = hash(index);
fs.writeFileSync("dist/index.html", index);
fs.writeFileSync(
  "dist/sw.js",
  fs
    .readFileSync("sw.js", "utf8")
    .replace("VERSION", version)
    .replace(
      "const ACTIVOS = [];",
      `const ACTIVOS = ${JSON.stringify(files)};`,
    ),
);
fs.copyFileSync("manifest.webmanifest", "dist/manifest.webmanifest");
for (const f of fs.readdirSync("icons"))
  fs.copyFileSync(`icons/${f}`, `dist/icons/${f}`);
