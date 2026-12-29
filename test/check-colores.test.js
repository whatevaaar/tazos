// tools/check-colores.js: colores con nombre y CSS en .css (ADR 0014).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  checkColores,
  coloresEn,
  ratchetColores,
} from "../tools/check-colores.js";

const sueltos = (file, text) =>
  coloresEn(file, text)
    .filter((c) => !c.nombre)
    .map((c) => c.color);

test("colores: en CSS solo cuenta lo que no tiene nombre", () => {
  const css = `
    /* #abcdef en un comentario */
    .a { --rojo: #E0262B; --sin: #0000; --velo: linear-gradient(#111, #222); }
    #fade { color: var(--rojo); border: 1px solid rgb(1, 2, 3) }
    #a11:hover, .gold { box-shadow: 0 0 2px white, 0 0 #ff000000; }
    .m { mask: linear-gradient(#0000, #000); -webkit-mask: radial-gradient(#fff, #0000) }
    .z { color: var(--rojo, #abc); animation: red 1s; background: url(x.png#aaa) }
  `;
  assert.deepEqual(sueltos("src/a.css", css), [
    ...["#111", "#222", "rgb(1, 2, 3)", "white", "#abc", "#aaa"],
  ]);
  assert.deepEqual(
    coloresEn("src/a.css", css)
      .filter((c) => c.nombre)
      .map((c) => c.nombre + " " + c.color),
    ["rojo #e0262b"],
  );
});

test("colores: en HTML, el CSS en línea y los atributos", () => {
  const html =
    '<style>a{color:#123}</style><meta content="#0d1818"><!-- #fff -->' +
    '<p>Sin red</p><a href="#top">x</a><path fill="#abcabc"/>';
  assert.deepEqual(sueltos("index.html", html), ["#123", "#0d1818", "#abcabc"]);
});

test("colores: en JS, canvas y CSS en cadena cuentan; con nombre, no", () => {
  const js = `
    const TINTA = "#16130f", ORO = "#ffd34d"; // #999
    const tema = { felt: "#0e4a4f", color: "#111111", fillStyle: "#222" };
    ctx.fillStyle = "#333";
    ctx.strokeStyle = "rgba(1,2,3,.5)";
    let otro = "#444";
    const lista = ["#555"];
    const css = \`.a { color: #666; --b: #777; } #fab { top: \${x}px }\`;
    const svg = '<path fill="#888"/>';
    say("Aviso: no hay red"); $("#ad"); mat.color.set(0xff00ff);
  `;
  assert.deepEqual(sueltos("src/a.js", js), [
    ...["#111111", "#222", "#333", "rgba(1,2,3,.5)", "#444"],
    ...["#555", "#666", "#888"],
  ]);
});

const rules = (baseline = {}, lista = []) => ({
  colores: {
    adr: "0014",
    files: "^index\\.html$|^src/.*\\.(?:js|css|html)$",
    compartidos: "src/ui/colores.css",
    cadenas: { match: "(?:^|[/-])css\\.js$", lista },
    baseline,
  },
});
const f = (file, text) => ({ path: file, text });
const casa = f("src/ui/colores.css", ":root { --ink: #111; }");
const mensajes = (r, entries) =>
  checkColores(r, [casa, ...entries]).map((p) => `${p.file}: ${p.message}`);

test("colores: un archivo nuevo empieza en cero y uno viejo no sube", () => {
  const dos = f("src/a.css", "a { color: #123; fill: #456 }");
  assert.match(mensajes(rules(), [dos])[0], /src\/a\.css: 2 .* dice 0 \(\+2\)/);
  assert.match(mensajes(rules({ "src/a.css": 1 }), [dos])[0], /\(\+1\)/);
  assert.deepEqual(mensajes(rules({ "src/a.css": 2 }), [dos]), []);
  // Fuera de colores.files (pruebas, herramientas) no se mira.
  assert.deepEqual(mensajes(rules(), [f("test/a.js", 'x = "#123"')]), []);
});

test("colores: si baja, hay que fijar la marca, y el ratchet nunca sube", () => {
  const r = rules({ "src/a.css": 3, "src/b.css": 1, "src/ido.css": 4 }, [
    "src/x-css.js",
  ]);
  const entries = [
    casa,
    f("src/a.css", "a { color: #123 }"),
    f("src/b.css", "a { color: #123; fill: #456 }"),
    f("src/c.css", "a { color: #123 }"),
  ];
  const antes = checkColores(r, entries).map((p) => p.message);
  assert.ok(antes.some((m) => /dice 3 \(−2\)\. Bajó/.test(m)));
  assert.ok(antes.some((m) => /sigue en colores\.cadenas/.test(m)));
  const changes = [];
  ratchetColores(r, entries, changes);
  assert.deepEqual(r.colores.baseline, { "src/a.css": 1, "src/b.css": 1 });
  assert.deepEqual(r.colores.cadenas.lista, []);
  assert.equal(changes.length, 3);
  // Lo que creció o es nuevo sigue fallando.
  const quedan = checkColores(r, entries).map((p) => p.file);
  assert.deepEqual(quedan.sort(), ["src/b.css", "src/c.css"]);
});

test("colores: nadie vuelve a definir un nombre compartido", () => {
  const pisa = [
    f("src/a.css", ".a { --ink: #222; --tinta: #333; color: var(--ink) }"),
    f("src/b.js", "css = `.b { --ink: var(--x) }`"),
  ];
  const m = mensajes(rules(), pisa);
  assert.equal(m.length, 2);
  assert.match(m[0], /src\/a\.css: vuelve a definir --ink,/);
  assert.match(m[1], /src\/b\.js: vuelve a definir --ink,/);
});

test("colores: no nacen hojas de estilo en cadenas de JS", () => {
  const hoja = f("src/ui/nueva-css.js", "export const css = ``;");
  assert.match(mensajes(rules(), [hoja])[0], /hoja de estilo nueva/);
  assert.deepEqual(mensajes(rules({}, [hoja.path]), [hoja]), []);
});

// --- Las hojas del juego ----------------------------------------------------

const raiz = new URL("..", import.meta.url);
const leer = (file) => fs.readFileSync(new URL(file, raiz), "utf8");
const css = fs
  .readdirSync(new URL("src/", raiz), { recursive: true })
  .map((x) => "src/" + x.replaceAll("\\", "/"))
  .filter((x) => x.endsWith(".css"));

test("cada .css llega al build: lo nombra build.js o un estilos.css", () => {
  const usados = new Set(["src/carga.css", "src/nativo/ios.css"]);
  const sigue = (file) => {
    assert.ok(css.includes(file), file + " no existe");
    assert.ok(!usados.has(file), file + " se importa dos veces");
    usados.add(file);
    for (const [, dep] of leer(file).matchAll(/@import "([^"]+)"/g))
      sigue(path.posix.join(path.posix.dirname(file), dep));
  };
  sigue("src/ui/colores.css");
  for (const file of css.filter((x) => x.endsWith("/estilos.css"))) {
    assert.match(file, /^src\/(?:ui|modes\/\w+)\/estilos\.css$/);
    sigue(file);
  }
  assert.deepEqual(
    css.filter((x) => !usados.has(x)),
    [],
  );
});

test("cada var(--…) de un .css tiene quien la defina o un respaldo", () => {
  const fuentes = [
    ...css,
    "index.html",
    "src/present/stage.js", // --piso y --tema-*
  ].map(leer);
  const definidas = new Set(
    fuentes.flatMap((t) =>
      [...t.matchAll(/(--[\w-]+)["']?\s*[:,]/g)].map((m) => m[1]),
    ),
  );
  for (const file of css)
    for (const [, n] of leer(file).matchAll(/var\((--[\w-]+)\)/g))
      assert.ok(definidas.has(n), `${file}: ${n} no está definida`);
});
