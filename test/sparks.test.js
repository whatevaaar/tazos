// Las partículas y las marcas (src/render/sparks.js) con el reloj en la mano:
// cuánto viven, quién pide los cuadros y qué dicen. El dibujo entero, en
// e2e/dibujo.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { pen } from "./dom.js";
import { createSparks } from "../src/render/sparks.js";
import { createView } from "../src/render/view.js";

const FRAME = 1000 / 60,
  HERE = { x: 0, y: 0, z: 0 };
function rig({ reduce = false, roof = 0 } = {}) {
  mock.timers.enable({ apis: ["setTimeout"] });
  let now = 1000,
    queue = [];
  mock.method(performance, "now", () => now);
  globalThis.requestAnimationFrame = (fn) => queue.push(fn);
  const view = Object.assign(createView(), { W: 390, H: 844 }),
    t = { shot: null, frames: 0, view };
  view.fit([]);
  t.sparks = createSparks(view, {
    render: () => (t.frames++, t.draw()),
    flying: () => !!t.shot,
    roof: () => roof,
    reduce: { matches: reduce },
  });
  // Un cuadro de la mesa: lo que quedó pintado después de él.
  t.draw = () => t.sparks.paint((t.c = pen()), t.shot);
  t.said = () => t.c.log.filter(([k]) => k === "fillText").map((x) => x[1]);
  t.run = (ms) => {
    for (const end = now + ms; now < end;) {
      now += FRAME;
      const due = queue;
      queue = [];
      for (const fn of due) fn(now);
    }
  };
  t.idle = () => !queue.length;
  return t;
}
const on = (name, opts, body) =>
  test("chispas · " + name, () => {
    const t = rig(opts);
    try {
      body(t);
    } finally {
      mock.timers.reset();
      mock.restoreAll();
    }
  });

on("cada volteo da su «+1», y al acabar no queda nada", {}, (t) => {
  t.sparks.celebrate([]);
  assert.ok(t.idle());
  t.sparks.celebrate([
    [100, 100],
    [200, 100],
  ]);
  t.run(100);
  assert.deepEqual(t.said(), ["+1"], "de uno en uno");
  t.run(200);
  assert.deepEqual(t.said(), ["+1", "+1"]);
  t.run(1200);
  assert.deepEqual(t.said(), []);
  assert.ok(t.idle(), "deja de pedir cuadros");
});

on("tres o más van en grande, y la mesa entera, en claro", {}, (t) => {
  const three = [1, 2, 3].map((x) => [x * 50, 100]),
    width = () => t.c.log.find(([k]) => k === "lineWidth")[1];
  t.sparks.celebrate(three.slice(0, 1));
  t.draw();
  assert.equal(width(), 4);
  t.run(1500);
  t.sparks.celebrate(three);
  t.draw();
  assert.equal(width(), 6);
  t.run(1800);
  t.sparks.celebrate(three, true);
  t.draw();
  assert.equal(width(), 9);
  mock.timers.tick(1000);
});

// ¡Pum! y ¡Pegada! se dicen sobre la mesa (canal99/instantes.js).
on("cada marca se nombra, y se va a su hora", {}, (t) => {
  for (const [kind, text, ms] of [
    ["boom", "", 750],
    ["gold", "EXACTO", 1100],
    ["gum", "", 1300],
    ["zap", "¡DESCARGA!", 900],
    ["bank", "¡REBOTE!", 900],
  ]) {
    t.sparks.mark(kind, HERE);
    t.run(ms - 100);
    assert.deepEqual(t.said(), [text]);
    assert.equal(t.c.count("save"), t.c.count("restore"));
    t.run(200);
    assert.deepEqual(t.said(), [], kind);
  }
});

on("bajo el marcador, la marca se lee debajo", { roof: 800 }, (t) => {
  t.sparks.mark("bank", HERE);
  t.draw();
  const y = t.c.log.find(([k]) => k === "fillText")[3];
  assert.ok(y > t.view.project(HERE)[1]);
});

on("el polvo depende del golpe y del tazo", {}, (t) => {
  const dots = (...hit) => {
    t.sparks.dust(HERE, ...hit);
    t.draw();
    const n = t.c.count("arc"),
      tones = new Set(
        t.c.log.filter(([k]) => k === "fillStyle").map(([, v]) => v),
      );
    t.run(600);
    t.draw();
    assert.equal(t.c.count("arc"), 0, "medio segundo");
    return [n, tones.size];
  };
  assert.deepEqual(dots(1, 0, false), [20, 1]);
  assert.deepEqual(dots(0.5, 1, false), [18, 1]);
  assert.deepEqual(dots(0, 2, false), [8, 1]);
  assert.deepEqual(dots(0, 0, true), [8, 3], "holográfico, de tres colores");
});

const flying = { isEnabled: () => true, translation: () => HERE };
on("la mecha sigue al tiro, y se apaga una vez", {}, (t) => {
  assert.equal(t.sparks.snuff(), false);
  t.sparks.light();
  t.shot = flying;
  for (let i = 0; i < 30; i++) t.draw();
  assert.equal(t.c.count("arc"), 16, "de este largo");
  assert.equal(t.sparks.snuff(), true);
  assert.equal(t.sparks.snuff(), false);
  t.draw();
  assert.equal(t.c.count("arc"), 0);
});
on("con movimiento reducido no hay mecha", { reduce: true }, (t) => {
  t.sparks.light();
  t.shot = flying;
  t.draw();
  assert.equal(t.c.count("arc"), 0);
});
// Rocco: el rebote marca el muro a medio vuelo y el tiro cae con la marca
// viva. El «+1» se quedaba pintado hasta el siguiente cuadro de alguien más.
on("lo que nace en pleno tiro sigue vivo cuando cae", {}, (t) => {
  t.shot = flying;
  t.sparks.mark("bank", HERE);
  t.run(300);
  assert.equal(t.frames, 0, "en el aire, los cuadros los pinta el tiro");
  t.shot = null;
  t.sparks.celebrate([[100, 100]]);
  t.run(400);
  assert.ok(t.said().includes("+1"));
  t.run(1500);
  assert.deepEqual(t.said(), [], "no se queda pintado");
  assert.ok(t.idle());
});
on("una marca viva se borra aunque el tiro no voltee nada", {}, (t) => {
  t.shot = flying;
  t.sparks.mark("bank", HERE);
  t.run(300);
  t.shot = null;
  t.draw();
  assert.deepEqual(t.said(), ["¡REBOTE!"]);
  t.run(1000);
  assert.deepEqual(t.said(), []);
});
