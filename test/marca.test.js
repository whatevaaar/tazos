// La marca. En pantalla el juego es «Volteazo» y la pieza, «chapa»; por
// dentro siguen los nombres de siempre (tazos.v1, tazo:added…), porque
// cambiarlos perdería guardados. Aquí se vigila que «tazo» no vuelva a verse,
// y que el logo, el manifiesto y lo que se comparte digan lo mismo.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lexJs } from "../tools/check-modes.js";
import { logo } from "../src/ui/logo.js";

const read = (file) => fs.readFileSync(file, "utf8");
const TAZO = /tazo/i;

// Lo único que puede decir «tazo» dentro de una cadena, y por qué. Cada una
// se compara completa: «tazos.v1» no abre la puerta a «tus tazos».
const INTERNAL = {
  "tazos.v1": "la llave del guardado",
  "tazos.backup.": "las copias de respaldo",
  "tazos.": "el cargador busca si hay un guardado",
  "tazos-VERSION": "la caché del service worker",
  "tazos ilegibles": "aviso de consola, para quien programa",
  "tazo:added": "evento del progreso",
  "¡Ultra picotazo!": "grito de un programa; no es la pieza",
};
// Suelta, la palabra puede ser un texto («1 » + "tazo"), así que solo vale en
// los dos archivos donde es el id de una acción o de un aviso.
const BARE = ["src/modes/canal99/run.js", "src/modes/club/view.js"];
const PAGES = [
  "index.html",
  "src/compartir.html",
  "src/privacidad.html",
  "manifest.webmanifest",
];
const under = (dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .map((f) => dir + "/" + String(f).replaceAll("\\", "/"));
const scripts = () => [
  ...["game.js", "art.js", "install.js", "sw.js"],
  ...under("src").filter((f) => f.endsWith(".js")),
];

// Los textos de un fuente que dicen «tazo» sin permiso.
const inScript = (src, file) =>
  lexJs(src)
    .literals.map((l) => l.text)
    // Las hojas de estilo van en plantillas; sus comentarios no se ven.
    .map((s) => s.replace(/\/\*[\s\S]*?\*\//g, ""))
    .filter((s) => TAZO.test(s) && !Object.hasOwn(INTERNAL, s))
    .filter((s) => s !== "tazo" || !BARE.includes(file));
// La dirección web no cambia, y es la única que puede llevarlo en la página.
const inPage = (src) =>
  src
    .replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, "")
    .replaceAll("https://tazos-sooty.vercel.app/", "")
    .split("\n")
    .filter((line) => TAZO.test(line));

test("«tazo» no vuelve a la pantalla", () => {
  for (const f of scripts()) assert.deepEqual(inScript(read(f), f), [], f);
  for (const f of PAGES) assert.deepEqual(inPage(read(f)), [], f);
});

test("el control sí ve un texto con «tazo», y deja los nombres internos", () => {
  assert.deepEqual(inScript('kit.title("Tus tazos"); // tazos'), ["Tus tazos"]);
  assert.deepEqual(inScript("`<b>${n} TAZOS</b>`"), [" TAZOS</b>"]);
  assert.deepEqual(inScript('get("tazos.v1"); bus.on("tazo:added")'), []);
  assert.deepEqual(inScript('n + "tazo"', "src/ui.js"), ["tazo"]);
  assert.deepEqual(inScript('"Se leyó tazos.v1"'), ["Se leyó tazos.v1"]);
  assert.equal(inPage("<!-- tazo -->\n<b>Mis tazos</b>").length, 1);
});

test("cada excepción sigue en uso", () => {
  const used = new Set(
    scripts().flatMap((f) => lexJs(read(f)).literals.map((l) => l.text)),
  );
  for (const s of Object.keys(INTERNAL)) assert.ok(used.has(s), s);
  for (const f of BARE) assert.match(read(f), /"tazo"/, f);
});

test("el logo se llama Volteazo y no repite ids entre lugares", () => {
  const a = logo("logo-a"),
    b = logo("logo-b");
  for (const svg of [a, b])
    assert.match(svg, /role="img" aria-label="Volteazo"/);
  assert.match(a, /<path id="logo-a"/);
  assert.doesNotMatch(a, /logo-b/);
  assert.equal(b, a.replaceAll("logo-a", "logo-b"));
});

test("manifiesto: el nombre nuevo sobre la misma instalación", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.name, "Volteazo");
  assert.equal(m.short_name, "Volteazo");
  // Quien ya la instaló la conserva mientras no cambie su identidad, que sin
  // `id` es la dirección de arranque.
  assert.equal(m.id, undefined);
  assert.equal(m.start_url, "./");
  assert.equal(m.scope, "./");
  for (const icon of m.icons) {
    const png = fs.readFileSync(icon.src),
      side = Number(icon.sizes.split("x")[0]);
    assert.equal(png.readUInt32BE(16), side, icon.src);
    assert.equal(png.readUInt32BE(20), side, icon.src);
  }
  const masked = m.icons.filter((i) => i.purpose === "maskable");
  assert.equal(masked.length, 1);
  assert.ok(m.icons.every((i) => i === masked[0] || i.src !== masked[0].src));
});

test("al compartir: título, descripción e imagen de la marca", () => {
  const page = read("src/compartir.html"),
    meta = (name) =>
      new RegExp(`(?:property|name)="${name}"\\s+content="([^"]*)"`).exec(
        page,
      )?.[1];
  assert.equal(meta("og:title"), "Volteazo");
  assert.equal(meta("og:description"), meta("description"));
  assert.match(read("index.html"), /<title>Volteazo<\/title>/);
  const image = new URL(meta("og:image"));
  assert.equal(image.origin + "/", meta("og:url"));
  assert.ok(fs.existsSync("." + image.pathname));
  assert.equal(meta("og:image:width"), "1200");
  assert.equal(meta("og:image:height"), "630");
});
