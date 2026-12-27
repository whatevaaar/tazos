// M3 (F5) · contrato de las llaves de arte (src/artkeys.js).
//
// La cara de un tazo se pide con una llave de texto, un campo por parte:
// personaje o edición, holo, marca de Canal 99 y toma. Reemplaza al entero
// empaquetado de F1 (80 + edición, +100, +1000, +10000), que chocaba sin
// avisar desde el id 80. Este test fija: todo el catálogo ida y vuelta sin
// choques, ids ≥ 80 y ≥ 100 sin sorpresas, errores claros en entradas
// inválidas, y que ya nadie arma ni deshace llaves con aritmética.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { names } from "../src/collection.js";
import { editions } from "../src/mastery.js";
import { finish, edge } from "../src/render/finishes.js";
import {
  artKey,
  parseArtKey,
  variant,
  maskId,
  badge,
  tazoArt,
  TAKES,
  MARKS,
} from "../src/artkeys.js";

// Todas las marcas que puede llevar un tazo hoy (canal.js: escudo, blanco
// del Profesor, torres 0 y 1 de Mugre y Pelusa, escudo roto).
const FLAGS = [
  {},
  { shield: true },
  { mark: true },
  { tower: 0 },
  { tower: 1 },
  { cracked: true },
];
const faces = [
  ...names.map((_, id) => ({ id })),
  ...editions.map((e, edition) => ({ id: e.id, edition })),
];

test("M3 · las marcas de un tazo, como antes: 0–5 y caben en MARKS", () => {
  assert.deepEqual(
    FLAGS.map((d) => badge(d)),
    [0, 1, 2, 3, 4, 5],
  );
  assert.equal(MARKS, FLAGS.length);
});

test("M3 · todo el catálogo ida y vuelta, sin choques", () => {
  const seen = new Map();
  for (const face of faces)
    for (const holo of [false, true])
      for (const flags of FLAGS)
        for (const take of TAKES) {
          const d = { ...face, holo, ...flags },
            mark = badge(d),
            key = variant(tazoArt(d), { take }),
            back = parseArtKey(key);
          assert.equal(typeof key, "string");
          assert.deepEqual(back, {
            id: d.edition == null ? d.id : null,
            edition: d.edition ?? null,
            holo,
            mark,
            take,
          });
          assert.equal(artKey(back), key, "una sola forma por cara");
          assert.equal(finish(key, 0) === 3, holo, "finishes.finish lee holo");
          assert.equal(finish(key, 2), holo ? 3 : 2);
          assert.equal(edge(key, "x") !== "x", mark === 1 || mark === 5);
          assert.equal(maskId(key), d.edition == null ? d.id : null);
          const was = seen.get(key);
          assert.ok(!was, `choque: ${JSON.stringify(d)} y ${was} → ${key}`);
          seen.set(key, JSON.stringify(d));
        }
  assert.equal(seen.size, faces.length * 2 * FLAGS.length * TAKES.length);
});

test("M3 · ids ≥ 80 y ≥ 100 ya funcionan (el Club trae tazos nuevos)", () => {
  for (const id of [57, 79, 80, 83, 99, 100, 101, 180, 1000, 10000]) {
    const key = artKey({ id });
    assert.deepEqual(parseArtKey(key), {
      id,
      edition: null,
      holo: false,
      mark: 0,
      take: "a",
    });
    assert.equal(finish(key, 0), 0, "un id ≥ 100 no se lee como holo");
    assert.equal(edge(key, "x"), "x", "un id ≥ 1000 no se lee como marca");
  }
  // Antes, el id 80 era la edición 0.
  assert.notEqual(artKey({ id: 80 }), artKey({ id: 0, edition: 0 }));
  // Ediciones más allá de las 4 de hoy también tienen llave propia.
  assert.equal(parseArtKey(artKey({ id: 0, edition: 20 })).edition, 20);
});

test("M3 · la toma B es un campo: variantes sin aritmética", () => {
  const a = artKey({ id: 52, holo: true, mark: 1 }),
    b = variant(a, { take: "b" });
  assert.deepEqual(parseArtKey(b), { ...parseArtKey(a), take: "b" });
  assert.equal(variant(b, { take: "a" }), a);
  assert.equal(variant(a, { holo: false }), artKey({ id: 52, mark: 1 }));
  // Una toma nueva (p. ej. otra imagen del Eclipse del Club) es una entrada
  // más en TAKES, no otro sumando.
  TAKES.push("eclipse");
  try {
    const e = variant(a, { take: "eclipse" });
    assert.equal(parseArtKey(e).take, "eclipse");
    assert.equal(variant(e, { take: "a" }), a);
  } finally {
    TAKES.pop();
  }
  assert.throws(() => artKey({ id: 1, take: "eclipse" }), /take/);
});

test("M3 · entradas inválidas: error claro, nunca una llave que choque", () => {
  const bad = [
    [{}, /id/],
    [{ id: -1 }, /id/],
    [{ id: 1.5 }, /id/],
    [{ id: "7" }, /id/],
    [{ id: NaN }, /id/],
    [{ id: 2 ** 53 }, /id/],
    [{ id: 0, edition: -1 }, /edition/],
    [{ id: 0, edition: "1" }, /edition/],
    [{ id: 0, holo: 1 }, /holo/],
    [{ id: 0, mark: MARKS }, /mark/],
    [{ id: 0, mark: -1 }, /mark/],
    [{ id: 0, mark: 1.5 }, /mark/],
    [{ id: 0, take: "c" }, /take/],
  ];
  for (const [input, field] of bad)
    assert.throws(
      () => artKey(input),
      (e) => e instanceof RangeError && field.test(e.message),
      JSON.stringify(input),
    );
  // badge fuera de rango (una torre que no existe) no se cuela.
  assert.throws(() => tazoArt({ id: 0, tower: 3 }), RangeError);
  for (const key of [
    7,
    "",
    "7",
    "x7",
    "c",
    "c07",
    "c-1",
    "c7+m0",
    "c7+m6",
    "c7@a",
    "c7@z",
    "c7+m1+holo",
    "e1.5",
    null,
    undefined,
  ])
    assert.throws(
      () => parseArtKey(key),
      (e) => e instanceof RangeError && /parseArtKey/.test(e.message),
      String(key),
    );
});

test("M3 · nadie arma ni deshace llaves con aritmética", () => {
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
  const sources = [
    "../game.js",
    "../src/render/discs.js",
    "../src/render/finishes.js",
  ].map(read);
  for (const src of sources)
    for (const old of [
      /% ?100\b/,
      /% ?1000\b/,
      /\b10000\b/,
      /\b80 \+/,
      / >= 80\b/,
    ])
      assert.ok(!old.test(src), "aritmética de llaves: " + old);
  assert.match(sources[0], /from "\.\/src\/artkeys\.js"/);
  // La toma B del lenticular sale de la llave, no de un sumando.
  assert.match(sources[1], /variant\(key, \{ take: "b" \}\)/);
});

test("C5 · Eclipse: el tazo del Club pide su segunda imagen con @b", async () => {
  const { MEMBER, PACKED, twoTake } = await import("../src/collection.js");
  // Una cara del catálogo como cualquier otra, de plástico y sin marca.
  const a = tazoArt({ id: MEMBER, k: 0 }),
    b = variant(a, { take: "b" });
  assert.equal(a, "c" + MEMBER);
  assert.equal(b, "c" + MEMBER + "@b");
  assert.deepEqual(parseArtKey(b), {
    id: MEMBER,
    edition: null,
    holo: false,
    mark: 0,
    take: "b",
  });
  assert.equal(variant(b, { take: "a" }), a);
  assert.equal(maskId(b), MEMBER);
  assert.equal(finish(b, 0), 0, "Eclipse no es un material: plástico");
  assert.equal(edge(b, "x"), "x");
  // El acabado lo dice el diseño, no la llave: la misma toma B sirve al
  // lenticular y al Eclipse (ADR 0005 §4), cada uno con su render.
  assert.equal(twoTake(parseArtKey(b).id), "eclipse");
  assert.equal(
    twoTake(parseArtKey(variant(b, { id: PACKED })).id),
    "lenticular",
  );
  assert.notEqual(b, variant(artKey({ id: PACKED }), { take: "b" }));
  // Sin sumandos: art.js pone sus dos tomas donde el id las busca, la A en
  // fronts[57 - 12] (fuera de la lista que lee tools/masks.py) y la B en
  // flips[57 - 48], justo después de la última de Canal 99.
  const art = fs.readFileSync(new URL("../art.js", import.meta.url), "utf8");
  assert.ok(!/\b10000\b/.test(art));
  assert.match(art, /c9bcanal99,\s+k0eclipse,\s+\]\.map\(load\)/);
  assert.match(art, /c9canal99,\s+\]\.map\(load\)/, "fronts: 12…56");
  assert.match(art, /fronts\.push\(load\(k0front\)\)/);
  // El render de la mesa reconoce el diseño (discs.js → uniforme eclipse).
  const discs = fs.readFileSync(
    new URL("../src/render/discs.js", import.meta.url),
    "utf8",
  );
  assert.match(discs, /u\.eclipse\.value = twoTake\(id\) === "eclipse"/);
});
