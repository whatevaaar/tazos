// Refactor F1 · límite de las llaves de arte (game.js y discs.js).
//
// La cara de un tazo se pide con un entero: el id del personaje (o 80 + la
// edición de maestría), +100 si es holográfico, +1000 por marca de Canal 99
// y +10000 para la toma B. Para leerla se deshace con % 100, / 1000 y
// >= 10000. Eso solo funciona mientras los ids del catálogo sean < 80: el 80
// ya es la primera edición, y nada avisa del choque. F5 lo cambia por
// artKey/parseArtKey con aserción de rango; hasta entonces, este test
// documenta el rango válido y falla antes de que el catálogo llegue ahí.
//
// Las funciones son internas de game.js (que no se puede importar en Node):
// se leen del código tal cual y se evalúan, así que el test mide el código
// real, no una copia.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { names } from "../collection.js";
import { editions } from "../mastery.js";
import { finish, edge } from "../finishes.js";

const read = (f) =>
  fs.readFileSync(new URL(f, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const game = read("../game.js"),
  discs = read("../discs.js"),
  finishes = read("../finishes.js");
const grab = (src, re) => {
  const m = src.match(re);
  assert.ok(m, "no encontré " + re + ": ¿cambió el empaquetado de llaves?");
  return m[0];
};
// Las tres funciones que arman la llave, como están en game.js.
const { mark, printId, art } = new Function(
  [
    grab(game, /const mark = \(d\) =>\n[^;]+;/),
    grab(game, /const printId = \(d\) => [^;]+;/),
    grab(game, /const art = \(d\) => [^;]+;/),
    "return { mark, printId, art };",
  ].join("\n"),
)();
// Cómo se deshace, también como está en el código.
const DECODE = [
  [game, "i = key % 100,"],
  [game, "badge = Math.floor(key / 1000) % 10,"],
  [game, "second = key >= 10000;"],
  [game, "if (i >= 80) {"],
  [game, "editions[(key % 100) - 80]"],
  [game, "return key >= 10000"],
  [discs, "key = i - (i % 1000) + (i % 100);"],
  [discs, "artwork(key + 10000)"],
  [game, "i - (i % 1000) + (i % 100)"],
  [finishes, "key % 1000 >= 100 ? 3 : kind"],
  [finishes, "if (i % 100 >= 80 || !exclusive(i % 100)) continue;"],
];
const parse = (key) => {
  const i = key % 100;
  return {
    edition: i >= 80 ? i - 80 : null,
    id: i >= 80 ? null : i,
    holo: key % 1000 >= 100,
    badge: Math.floor(key / 1000) % 10,
    second: key >= 10000,
  };
};
// Todas las marcas que puede llevar un tazo hoy (canal.js: escudo, blanco
// del Profesor, torres 0 y 1 de Mugre y Pelusa, escudo roto).
const MARKS = [
  {},
  { shield: true },
  { mark: true },
  { tower: 0 },
  { tower: 1 },
  { cracked: true },
];

test("F1 · el código que arma y deshace las llaves sigue como lo mide este test", () => {
  for (const [src, line] of DECODE) assert.ok(src.includes(line), line);
  assert.equal(printId({ id: 7 }), 7);
  assert.equal(printId({ id: 0, edition: 2 }), 82);
  assert.equal(art({ id: 7, holo: true, tower: 1 }), 4107);
});

test("F1 · llaves de arte: todo el catálogo de hoy ida y vuelta, sin choques", () => {
  const seen = new Map();
  const faces = [
    ...names.map((_, id) => ({ id })),
    ...editions.map((e, edition) => ({ id: e.id, edition })),
  ];
  for (const face of faces)
    for (const holo of [false, true])
      for (const m of MARKS) {
        const d = { ...face, holo, ...m },
          key = art(d),
          back = parse(key);
        assert.ok(key >= 0 && key < 10000, "toma A debajo de 10000");
        assert.equal(back.edition, d.edition ?? null);
        assert.equal(back.id, d.edition == null ? d.id : null);
        assert.equal(back.holo, holo);
        assert.equal(finish(key, 0) === 3, holo, "finishes.finish lee el holo");
        if (mark(d) === 1 || mark(d) === 5)
          assert.notEqual(edge(key, "x"), "x", "el canto lee la marca");
        assert.equal(back.badge, mark(d));
        assert.equal(parse(key + 10000).second, true);
        const was = seen.get(key);
        assert.ok(
          !was,
          `choque: ${JSON.stringify(d)} y ${JSON.stringify(was)} → ${key}`,
        );
        seen.set(key, d);
      }
  // Las marcas caben en un dígito y no se pisan entre sí.
  assert.deepEqual(
    MARKS.map((m) => mark(m)),
    [0, 1, 2, 3, 4, 5],
  );
});

test("F1 · rango válido de las llaves: ids < 80, ediciones < 20 (hoy la hoja tiene 4)", () => {
  // Hoy: 57 personajes (0–56) y 4 ediciones (80–83). La hoja editions.webp
  // es de 2×2 (game.js: x = i % 2, y = i >= 82).
  assert.ok(names.length <= 80, "un id ≥ 80 se lee como edición");
  assert.ok(editions.length <= 4, "editions.webp solo tiene 4 caras");
  assert.ok(80 + editions.length <= 100, "80 + edición tiene que ser < 100");
  // Un id ≥ 80 se lee como la edición id − 80: el choque es silencioso.
  assert.deepEqual(parse(art({ id: 80 })), parse(art({ id: 0, edition: 0 })));
  // Y uno ≥ 100 se lee como holográfico.
  assert.equal(parse(art({ id: 100 })).holo, true);
});

test("F1 · el catálogo no se acerca al choque: queda lugar para una familia más (8 ids) antes de 80", () => {
  // Falla con margen: cuando ya no cabe otra familia de ocho debajo de 80,
  // F5 (artKey/parseArtKey) tiene que entrar antes de sumar personajes.
  const FAMILY = 8;
  assert.ok(
    names.length + FAMILY <= 80,
    `el catálogo tiene ${names.length} ids; con una familia más llega a ` +
      `${names.length + FAMILY} y el id 80 choca con la primera edición. ` +
      "Haz F5 (artKey/parseArtKey) antes de agregar personajes.",
  );
});
