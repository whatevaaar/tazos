import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { modes } from "../src/modes/index.js";
import { PRIVACIDAD, VIGENTE } from "../src/privacidad.js";
import { logo } from "../src/ui/logo.js";
// Las rutas son de la raíz del repo, se corra desde donde se corra.
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
// Ganchos que solo leen las pruebas de Playwright. Tazos.html (lo que abren
// las pruebas) los lleva; dist/ (producción) no: esbuild cambia cada uno por
// undefined y el minificador borra la línea entera.
const TEST_HOOKS = { "globalThis.__discs": "undefined" };
// `--ios` y `--android` (npm run build:ios y build:android, ADR 0010 y 0015):
// el mismo sitio, el que va dentro de la app, con
// src/nativo/arranque.js y sin service worker, manifiesto ni íconos. Sin él,
// `globalThis.__nativo` se borra igual que los ganchos y la web no lo lleva.
const APP = ["--ios", "--android"].some((a) => process.argv.includes(a));
const NATIVO = APP ? {} : { "globalThis.__nativo": "undefined" };
const hash = (buf) =>
  createHash("sha256").update(buf).digest("hex").slice(0, 10);

// UX-1 (carga inicial): el arte y el wasm de Rapier ya no van en base64
// dentro del JS. Cada `import x from "….webp"` se vuelve su clave (la ruta) y
// el archivo se junta, tal cual y sin recomprimir, en un paquete: `inicio`
// (lo del primer tiro) o uno de un modo. Desde M12 (ADR 0005, §3.11) cada
// modo declara los suyos en `assets.grupos` (src/modes/<id>/index.js):
// `calle` (frentes de cada generación y reversos de Gen II en adelante:
// sobres y rivales), `canal` (Canal 99 y ediciones) y `club` (vacío hasta
// C4). La carpeta decide el paquete (el primero que cumple, en el orden del
// registro); lo que no cumple ninguno va a `inicio`. Los de los modos se
// bajan tras el primer cuadro. src/cargador.js los baja con avance real y
// src/activos.js les da una URL a cada imagen.
// Ver ADR 0006 y HANDOFF §5, «Carga inicial (UX-1)».
const art = new Map();
let wasm = null;
const GRUPOS = {};
for (const [id, m] of Object.entries(modes))
  for (const [g, re] of Object.entries(m.assets.grupos)) {
    if (g === "inicio" || GRUPOS[g])
      throw new Error(`build: el paquete ${g} (modo ${id}) ya existe`);
    GRUPOS[g] = re;
  }
GRUPOS.inicio = /./;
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
const site = await bundle({ ...TEST_HOOKS, ...NATIVO });
const enHead = async (file, define) =>
  (
    await build({
      entryPoints: [file],
      ...{ bundle: true, write: false, minify: true, format: "iife", define },
    })
  ).outputFiles[0].text;
const cargador = await enHead("src/cargador.js", NATIVO);

// Los dos fondos que ya eran base64 (assets/art.txt y assets/atlas.txt).
for (const k of ["art", "atlas"])
  art.set(k, Buffer.from(fs.readFileSync(`assets/${k}.txt`, "utf8"), "base64"));
// El arte que un modo nombra por su llave (la ruta), sin importarlo (ADR
// 0005, §3.8: el código de un modo se puede importar en Node). Cada WebP de
// assets/ que cumple `assets.llaves` entra a su paquete como si se hubiera
// importado.
const llaves = Object.values(modes)
  .map((m) => m.assets.llaves)
  .filter(Boolean);
for (const f of fs.readdirSync("assets", { recursive: true })) {
  const key = `assets/${f.replaceAll("\\", "/")}`;
  if (key.endsWith(".webp") && llaves.some((re) => re.test(key)))
    art.set(key, fs.readFileSync(key));
}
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
// Un paquete vacío (el del Club, hasta que importe su arte) no se escribe:
// el manifiesto no lo nombra y su puerta abre de inmediato.
const paquetes = {};
for (const g of ["inicio", ...Object.keys(GRUPOS)]) {
  const p = paquete((k) => grupoDe(k) === g);
  if (g === "inicio" || p.bytes.length) paquetes[g] ??= p;
}
// Los de los modos, en el orden en que se bajan tras el primer cuadro.
const diferidos = Object.keys(paquetes).filter((g) => g !== "inicio");
// Los que el arranque con guardado espera (C3): todos menos los de un modo
// que declara `assets.arranque: false` (el Club: solo lo espera su puerta) y
// los que un modo deja para después (`assets.tarde`: la segunda cara de los
// Malditos).
const tarde = new Set(
  Object.values(modes).flatMap((m) =>
    m.assets.arranque === false
      ? Object.keys(m.assets.grupos)
      : (m.assets.tarde ?? []),
  ),
);
const arranque = diferidos.filter((g) => !tarde.has(g));
// Los que no se precargan para todos (C2): los de un modo que declara
// `assets.precarga: false` (el Club). El cargador no los baja tras el primer
// cuadro y el service worker no los precachea: los guarda cuando se piden.
const aPedido = diferidos.filter((g) =>
  Object.values(modes).some(
    (m) => m.assets.precarga === false && g in m.assets.grupos,
  ),
);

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
    diferidos,
    arranque,
    aPedido,
  };
}
// El CSS (ADR 0014): esbuild junta los @import de cada hoja, en ese orden, y
// el resultado va en el HTML, donde estaba. Solo se quitan espacios y
// comentarios: ningún valor ni regla cambia. Primero los componentes; luego,
// en el orden del registro, los modos que traen src/modes/<id>/estilos.css.
const hojas = async (files, loader) =>
  (
    await build({
      stdin: {
        contents: files.map((f) => `@import "./${f}";`).join("\n"),
        resolveDir: ".",
        loader: "css",
      },
      ...{ bundle: true, write: false, minifyWhitespace: true, loader },
    })
  ).outputFiles[0].text.trim();
const colores = await hojas(["src/ui/colores.css"]);
// La chapa del loader va en línea: se pinta antes de que baje nada más.
const carga = await hojas(["src/carga.css"], { ".webp": "dataurl" });
const estilos = await hojas([
  "src/ui/estilos.css",
  ...Object.keys(modes)
    .map((id) => `src/modes/${id}/estilos.css`)
    .filter((f) => fs.existsSync(f)),
]);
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
  .replace("<!--COMPARTIR-->", () =>
    fs.readFileSync("src/compartir.html", "utf8"),
  )
  .replace("/*COLORES_CSS*/", () => colores)
  .replace("/*ESTILOS_CSS*/", () => estilos)
  .replace("/*CARGA_CSS*/", () => carga);
const LOGO = /<!--LOGO:([\w-]+)-->/g;
const html = (m, js) =>
  page
    .replace(
      "/*CARGA*/",
      () => `globalThis.TAZOS=${JSON.stringify(m)};${cargador}`,
    )
    .replace(LOGO, (_, id) => logo(id))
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
const files = [],
  opcionales = [];
const index = html(
  manifiesto((name, ext, bytes) => {
    const f = `a/${name}.${hash(bytes)}.${ext}`;
    fs.writeFileSync(`dist/${f}`, bytes);
    (aPedido.includes(name) ? opcionales : files).push(f);
    return f;
  }, site),
  "",
);
const version = hash(index);
if (APP) {
  const css = fs.readFileSync("src/nativo/ios.css", "utf8"),
    nativo = await enHead("src/nativo/arranque.js"),
    una = (s, a, b) => {
      if (s.split(a).length !== 2)
        throw new Error("build de la app: falta " + a);
      return s.replace(a, () => b);
    };
  let app = una(index, cargador, `arrancaNativo(()=>{${cargador}});`);
  app = una(app, "globalThis.TAZOS=", `${nativo};globalThis.TAZOS=`);
  app = una(app, "<title>", `<style>${css}</style><title>`);
  fs.writeFileSync(
    "dist/index.html",
    app.replace(/\s*<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g, ""),
  );
  fs.rmSync("dist/icons", { recursive: true });
  process.exit();
}
fs.writeFileSync("dist/index.html", index);
fs.writeFileSync(
  "dist/sw.js",
  fs
    .readFileSync("sw.js", "utf8")
    .replace("VERSION", version)
    .replace("const ACTIVOS = [];", `const ACTIVOS = ${JSON.stringify(files)};`)
    .replace(
      "const OPCIONALES = [];",
      `const OPCIONALES = ${JSON.stringify(opcionales)};`,
    ),
);
// La política de privacidad, para la App Store (ADR 0010): una página suelta que
// el service worker no guarda. En la app el mismo texto está en Ajustes.
fs.writeFileSync(
  "dist/privacidad.html",
  fs
    .readFileSync("src/privacidad.html", "utf8")
    .replace(LOGO, (_, id) => logo(id))
    .replace("<!--TEXTO-->", () =>
      PRIVACIDAD.map((p) => `<p>${p}</p>`).join("\n      "),
    )
    .replace("<!--VIGENTE-->", () => VIGENTE)
    .replace(/\s*<!--[\s\S]*?-->/g, ""),
);
fs.copyFileSync("manifest.webmanifest", "dist/manifest.webmanifest");
for (const f of fs.readdirSync("icons"))
  fs.copyFileSync(`icons/${f}`, `dist/icons/${f}`);
