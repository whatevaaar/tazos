// Lo que ayuda a apuntar (src/render/aim.js) con un contexto que anota: dónde
// cae el aro, cuándo se enseña el rebote y qué lugar pide para no quedar
// tapado. El dibujo entero, en e2e/dibujo.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { pen } from "./dom.js";
import { createAim, cross } from "../src/render/aim.js";
import { createView } from "../src/render/view.js";

const at = (x, y, z, kind = 0) => ({ kind, translation: () => ({ x, y, z }) });
function rig(known) {
  const view = Object.assign(createView(), { W: 390, H: 844 }),
    asked = [];
  view.fit([]);
  const aim = createAim(
    view,
    (points, v) => {
      assert.equal(v, view);
      asked.push(points);
    },
    known,
  );
  return { view, aim, asked, c: pen() };
}
const said = (c) =>
  c.log.filter(([k]) => k === "fillText").map(([, text]) => text);
const target = (view, x, z, o) => {
  const [sx, sy] = view.project({ x, y: 0, z });
  return { ...{ x: sx, y: sy, power: 0.5, angle: 0, tilt: 0.6 }, ...o };
};

test("guía: el aro sube a lo alto del tazo que tiene debajo", () => {
  const { view, aim, asked, c } = rig(),
    t = target(view, 0, 0);
  aim.guide(c, t, 195, 0, [], false, false);
  aim.guide(c, t, 195, 0, [at(0, 1, 0), at(9, 5, 9)], false, false);
  const [low, high] = asked.map(([ring]) => ring[1]);
  assert.equal(low, t.y);
  assert.ok(Math.abs(low - high - 0.6 * view.S * 1.09) < 1e-9);
  assert.equal(asked[0].length, 2, "el aro y tu lanzador");
  assert.equal(c.count("save"), c.count("restore"));
});

test("guía: Rayos X la pinta dorada, sin letrero", () => {
  const { view, aim, c } = rig(),
    aros = (exact) => {
      const b = pen();
      aim.guide(b, target(view, 0, 0), 195, 0, [], exact, false);
      return b.count("ellipse");
    };
  aim.guide(c, target(view, 0, 0), 195, 0, [], true, false);
  assert.deepEqual(said(c), []);
  assert.ok(aros(true) > aros(false));
});

test("Rayos X: la marca se pinta siempre, y cerca se lleva el aro a ella", () => {
  const { view, aim, c } = rig(),
    pieces = [at(5, 0, 5), at(0, 1, 0)],
    vistos = [],
    look = (fijo) => (p) => {
      vistos.push(p);
      return { i: 1, x: 0, z: 0.86, fijo };
    },
    t = target(view, 1, 1);
  // Sin apuntar todavía, y apuntando lejos: la marca, y el tiro como iba.
  assert.equal(aim.lens(c, null, pieces, look(null)), null);
  assert.equal(aim.lens(c, t, pieces, look(null)), null);
  assert.equal(vistos[0], null);
  assert.ok(Math.hypot(vistos[1].x - 1, vistos[1].z - 1) < 1e-6);
  const [x, y] = view.project({ x: 0, y: 1, z: 0 }),
    lente = c.log.find(([k]) => k === "ellipse");
  assert.deepEqual(lente.slice(1, 3), [x, y], "sobre la chapa que dice");
  // Cerca: el mismo tiro, puesto en la marca con su inclinación.
  const [mx, my] = view.project({ x: 0, y: 0, z: 0.86 });
  assert.deepEqual(aim.lens(c, t, pieces, look({ tilt: 0.7 })), {
    ...t,
    ...{ x: mx, y: my, tilt: 0.7 },
  });
  assert.equal(c.count("save"), c.count("restore"));
  assert.deepEqual(said(c), [], "sin explicación escrita");
  // Sin chapas no hay marca.
  const nada = pen();
  assert.equal(
    aim.lens(nada, t, [], () => null),
    null,
  );
  assert.equal(nada.log.length, 0);
});

test("guía: el regreso del muro solo sale al apuntarle", () => {
  const text = (z, angle, side = 1) => {
    const { view, aim, c } = rig();
    aim.guide(c, target(view, side, z, { angle }), 195, 0, [], false, true);
    return [said(c), c.log.find(([k]) => k === "textAlign")?.[1]];
  };
  assert.deepEqual(text(-3.7, 0), [["REBOTE: DOBLE"], "right"]);
  assert.deepEqual(text(-3.7, 0, -1), [["REBOTE: DOBLE"], "left"]);
  assert.deepEqual(text(0, 0)[0], [], "al centro no hay rebote");
});

test("medidores: junto a la mano y dentro de la pantalla", () => {
  const { aim, asked, c } = rig(() => 2);
  aim.gauge(c, 195, 0, 0.5, 0.8);
  aim.gauge(c, 380, 1, 0.5);
  assert.deepEqual(said(c).slice(0, 4), [
    "MARTILLO",
    "BARRIDO",
    "FUERTE",
    "SUAVE",
  ]);
  assert.equal(asked[0].length, 4);
  assert.equal(asked[1][0][0], 390 - 32, "no se sale por la derecha");
  const dots = c.log.filter(([k]) => k === "arc").map(([, , y]) => y);
  assert.ok(dots[1] < dots[3], "más fuerza, más arriba");
});

test("medidores: verde solo donde muerde, y lo no explicado, tenue y sin nombre", () => {
  const VERDE = "#2f9e6e",
    pinta = (sabe, tilt) => {
      const { aim, c } = rig(() => sabe);
      aim.gauge(c, 195, 0, tilt, 0.8);
      // Cada tramo: su color, qué tan tenue va y entre qué alturas.
      const tramos = [];
      let color, alpha, desde;
      for (const [k, ...v] of c.log) {
        if (k === "strokeStyle") [color] = v;
        if (k === "globalAlpha") [alpha] = v;
        if (k === "moveTo") [, desde] = v;
        if (k === "lineTo") tramos.push({ color, alpha, desde, hasta: v[1] });
      }
      return { dice: said(c).filter(Boolean), tramos };
    },
    alto = (tilt) => 844 * (0.655 + (0.145 * (tilt - 0.14)) / 1.1),
    de = (p, color) => p.tramos.filter((t) => t.color === color);
  const nuevo = pinta(0, 0.7),
    [verde] = de(nuevo, VERDE);
  assert.ok(Math.abs(verde.desde - alto(0.55)) < 1e-6);
  assert.ok(Math.abs(verde.hasta - alto(0.92)) < 1e-6);
  // El pulgar en reposo (0.48) queda fuera del verde.
  assert.ok(alto(0.48) < verde.desde);
  assert.deepEqual(nuevo.dice, ["FUERTE", "SUAVE"]);
  const tenues = (p) =>
    ["#ff9950", "#65dbfc"].map((color) => de(p, color)[0].alpha < 1);
  assert.deepEqual(tenues(nuevo), [true, true]);
  const uno = pinta(1, 0.7);
  assert.deepEqual(uno.dice, ["MARTILLO", "FUERTE", "SUAVE"]);
  assert.deepEqual(tenues(uno), [false, true]);
  assert.deepEqual(tenues(pinta(2, 0.7)), [false, false]);
  // La fuerza buena es otra con cada técnica.
  const fuerza = (tilt) => de(pinta(2, tilt), VERDE)[1].hasta;
  assert.ok(fuerza(0.2) < fuerza(0.7) && fuerza(1.1) < fuerza(0.7));
});

test("Profesor: el pin cuenta los turnos y dice cuánto ocupa", () => {
  const { aim, c, view } = rig(),
    [l, r, t, b] = aim.pin(c, { x: 0, y: 0, z: 0 }, 2);
  aim.pin(c, { x: 0, y: 0, z: 0 }, 1);
  assert.deepEqual(said(c), ["COPIA EN 2 TURNOS", "COPIA EN 1 TURNO"]);
  const [x, y] = view.project({ x: 0, y: 0, z: 0 });
  assert.ok(l < x && x < r && t < b && b < y);
});

test("Calentar: el blanco se marca, y su cara sube, se va y termina", () => {
  let now = 1000;
  mock.method(performance, "now", () => now);
  const { aim, c } = rig();
  aim.ring(c, at(1, 0, 1, 2));
  assert.equal(c.count("ellipse"), 1);
  const p = { x: 0, y: 0, z: 0 };
  assert.equal(aim.face(c, p, "cara", 1000), true);
  now = 1700;
  assert.equal(aim.face(c, p, "cara", 1000), true);
  const [first, later] = c.log.filter(([k]) => k === "drawImage");
  assert.ok(later[3] < first[3], "va hacia arriba");
  now = 2400;
  const n = c.log.length;
  assert.equal(aim.face(c, p, "cara", 1000), false);
  assert.equal(c.log.length, n, "terminada, no pinta");
  mock.restoreAll();
});

test("la cruz de gis va donde pegó el último tiro", () => {
  const c = pen();
  cross(c, [100, 50]);
  assert.deepEqual(
    c.log.filter(([k]) => /To$/.test(k)),
    [
      ["moveTo", 92, 44],
      ["lineTo", 108, 56],
      ["moveTo", 107, 43],
      ["lineTo", 93, 56],
    ],
  );
});
