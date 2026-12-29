// La mesa (src/render/table.js) y el tazo sin WebGL (flat.js) con un contexto
// que anota. El dibujo entero, llamada por llamada, en e2e/dibujo.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { pen } from "./dom.js";
import { concrete, createTable } from "../src/render/table.js";
import { createFlat } from "../src/render/flat.js";
import { handSpot, handTurn } from "../src/render/hand.js";
import { createView } from "../src/render/view.js";

function rig(roof = 0) {
  const made = [];
  globalThis.document = {
    createElement: () => {
      const c = pen(),
        canvas = { getContext: () => c, pen: c };
      made.push(canvas);
      return canvas;
    },
  };
  globalThis.DOMMatrix = class {
    constructor(v) {
      this.v = v;
    }
    translate() {
      return this;
    }
    scale(k) {
      this.k = k;
      return this;
    }
  };
  const view = Object.assign(createView(), { W: 390, H: 844 });
  view.fit([]);
  const table = createTable(view, () => roof);
  table.resize();
  return { view, table, made, c: pen() };
}
const said = (c) => c.log.filter(([k]) => k === "fillText");

test("mesa: sin piso, la banqueta y sus juntas; con piso, su azulejo una vez", () => {
  const { table, c, made } = rig(),
    late = { complete: false },
    img = { complete: true, naturalWidth: 1024, naturalHeight: 1024 };
  assert.equal(table.floor(c, null), false);
  assert.deepEqual(c.log[0], ["drawImage", table.slab(), 0, 0]);
  assert.equal(c.count("moveTo"), 2 * 9 * 2, "dos pasadas, nueve por lado");
  assert.equal(table.floor(pen(), late), false, "mientras no llega");
  const n = made.length;
  for (let i = 0; i < 3; i++) assert.equal(table.floor(c, img), true);
  assert.equal(made.length, n + 1, "la copia del piso se pinta una vez");
  assert.equal(c.count("createPattern"), 1);
});

test("mesa: el piso gira con la vista", () => {
  const { table, view, c } = rig(),
    img = { complete: true, naturalWidth: 1000, naturalHeight: 1000 },
    at = () => c.log.findLast(([k]) => k === "pattern")[1].v;
  table.floor(c, img);
  assert.deepEqual(at().slice(1, 3), [-0, 0]);
  view.yaw = Math.PI / 2;
  table.floor(c, img);
  assert.ok(Math.abs(at()[1] + 0.8 * view.S) < 1e-9);
});

test("banqueta: se pinta a la medida y con el azar de la partida", () => {
  rig();
  const random = Math.random;
  let n = 0;
  Math.random = () => (n++, 0.5);
  try {
    const t = concrete(300, 90);
    assert.deepEqual([t.width, t.height], [300, 90]);
    // Una mota por cada 900 px (tres sorteos) y tres grietas de 22 trazos.
    assert.equal(n, 30 * 3 + 3 * (3 + 22));
    assert.equal(t.pen.count("lineTo"), 66);
  } finally {
    Math.random = random;
  }
});

test("círculo: dos pasadas; con muros, el letrero solo en el del fondo", () => {
  const plain = rig();
  plain.table.circle(plain.c, false);
  assert.equal(plain.c.count("beginPath"), 2);
  assert.equal(said(plain.c).length, 0);
  assert.equal(plain.c.count("save"), plain.c.count("restore"));
  const { table, view, c } = rig();
  table.circle(c, true);
  assert.equal(said(c).length, 1);
  const y = said(c)[0][3];
  assert.ok(y < view.project({ x: 0, y: 0, z: 0 })[1], "arriba, al fondo");
  // Con el HUD encima, el letrero baja.
  const low = rig(500);
  low.table.circle(low.c, true);
  assert.equal(said(low.c)[0][3], 520);
});

test("la luz del estudio va sobre el círculo, y la sombra no depende del DPR", () => {
  const { table, view, c } = rig();
  table.light(c);
  const [, x, , w] = c.log.find(([k]) => k === "fillRect");
  assert.equal(x + w / 2, view.project({ x: 0, y: 0, z: 0 })[0]);
  const soft = (dpr) => {
    const p = pen({ width: 390 * dpr });
    table.shade(p, 0, 0, 20, 8);
    return p.log.find(([k]) => k === "createRadialGradient")[6];
  };
  assert.equal(soft(1), 28);
  assert.equal(soft(2), 24, "el desenfoque se contaba en píxeles del equipo");
});

test("mesa: quieta no se repinta; con cualquier cambio, sí", () => {
  const { table, view } = rig(),
    c = pen({ width: 780, height: 1688 }),
    p = { x: 1, y: 0.1, z: 0 },
    r = 1,
    b = { translation: () => ({ ...p }) },
    how = { list: [{ b, r }], alone: true, walled: false, studio: false };
  let extra = {};
  const pinta = () => {
    const antes = c.count("clearRect");
    table.paint(c, { ...how, ...extra });
    return c.count("clearRect") - antes;
  };
  assert.equal(pinta(), 1);
  assert.equal(pinta(), 0);
  p.y += 0.001;
  assert.deepEqual([pinta(), pinta()], [1, 0], "se movió una chapa");
  view.yaw += 0.01;
  assert.deepEqual([pinta(), pinta()], [1, 0], "giró la vista");
  table.resize();
  assert.deepEqual([pinta(), pinta()], [1, 0], "el lienzo se borró");
  table.forget();
  assert.deepEqual([pinta(), pinta()], [1, 0], "el contexto volvió");
  extra = { walled: true };
  assert.deepEqual([pinta(), pinta()], [1, 0], "llegaron los muros");
  // Sin WebGL las chapas van en este lienzo, y el paño del Club es suyo.
  let cloth = 0;
  extra = { cloth: () => cloth++ };
  assert.deepEqual([pinta(), pinta(), cloth], [1, 1, 2]);
  extra = { alone: false };
  assert.deepEqual([pinta(), pinta()], [1, 1]);
  extra = {};
  assert.equal(pinta(), 1, "después de otro, siempre");
});

test("la mano: la tuya bajo el pulgar; la del rival, al otro lado", () => {
  const view = Object.assign(createView(), { W: 390, H: 844, yaw: 0.7 });
  view.fit([]);
  const [x, y] = view.project({ ...handSpot(view, false, 0), y: 0 });
  assert.ok(Math.abs(x - 195) < 1e-9 && y > 844 / 2);
  assert.ok(view.project({ ...handSpot(view, true, 0), y: 0 })[1] < 844 / 2);
  const q = handTurn(view, 0.4, 0.9);
  assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-9);
});

function flat() {
  const c = pen(),
    asked = [],
    disc = createFlat(
      Object.assign(createView(), { W: 390, H: 844, S: 60 }),
      {
        artwork: (key) => "cara " + key,
        reverse: (key) => "reverso " + key,
        print: (key, style) => (asked.push(style), "impresa " + key),
      },
      0.035,
    ),
    body = (q, kind = 0) => ({ kind, rotation: () => q });
  return { c, disc, body, asked };
}
const UP = { x: 0, y: 0, z: 0, w: 1 },
  DOWN = { x: 1, y: 0, z: 0, w: 0 };
const images = (c) => c.log.filter(([k]) => k === "drawImage").map((x) => x[1]);

test("sin WebGL: de cara o de reverso, según cómo cayó", () => {
  const { c, disc, body } = flat();
  disc(c, 0, 0, 60, "c3", body(UP));
  disc(c, 0, 0, 60, "c3", body(DOWN));
  assert.deepEqual(images(c), ["cara c3", "reverso c3"]);
  assert.equal(c.count("save"), c.count("restore"));
});

test("sin WebGL: el acabado se imprime una vez por cara", () => {
  const { c, disc, body, asked } = flat();
  for (let i = 0; i < 3; i++) disc(c, 0, 0, 60, "c3+holo", body(UP));
  assert.deepEqual(images(c), Array(3).fill("impresa c3+holo"));
  assert.equal(asked.length, 1);
});

test("sin WebGL: la segunda toma entra en tiras, o se funde si es chico", () => {
  const big = flat(),
    small = flat();
  big.disc(big.c, 0, 0, 60, "c48", big.body(UP), 0.5);
  small.disc(small.c, 0, 0, 20, "c48", small.body(UP), 0.5);
  assert.deepEqual(images(big.c), ["cara c48", "cara c48@b"]);
  assert.equal(big.c.count("rect"), 24);
  assert.equal(small.c.count("rect"), 0);
  assert.ok(small.c.log.some(([k, v]) => k === "globalAlpha" && v === 0.5));
});

test("sin WebGL: el contorno del Club va en cada capa del canto", () => {
  const { c, disc, body } = flat();
  disc(c, 0, 0, 60, "c3", body(UP), 0, "#abc");
  assert.equal(
    c.log.filter(([k, v]) => k === "strokeStyle" && v === "#abc").length,
    6,
  );
});
