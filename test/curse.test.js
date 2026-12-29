import test from "node:test";
import assert from "node:assert/strict";
import { pen } from "./dom.js";
import { inspectCurse, seal, rim } from "../src/render/curse.js";
import { impactCurse, stains } from "../src/render/curse-match.js";

function canvas() {
  const el = {
    style: {},
    dataset: {},
    isConnected: true,
    cloneNode: canvas,
    toDataURL: () => "data:image/png;base64,seal",
  };
  const context = pen(el);
  el.getContext = () => context;
  return el;
}
function clock(t) {
  let now = 0,
    next;
  t.mock.method(performance, "now", () => now);
  globalThis.Path2D = class {
    constructor() {
      return pen();
    }
  };
  globalThis.document = { createElement: canvas };
  globalThis.requestAnimationFrame = (fn) => {
    next = fn;
  };
  t.after(() => {
    delete globalThis.Path2D;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
  });
  return (ms) => {
    now += ms;
    const run = next;
    next = null;
    run?.(now);
    return !!next;
  };
}
const art = (key) => key;
function display(id, reduce = false, reveal = false) {
  let el;
  const disc = {
    querySelector: () => ({
      prepend: (c) => {
        el = c;
      },
    }),
    getBoundingClientRect: () => ({
      left: 10,
      top: 20,
      width: 160,
      height: 160,
    }),
  };
  const light = inspectCurse(id, disc, art, { matches: reduce }, reveal);
  light(0, 0);
  return { el, light, c: el.getContext() };
}
const touch = { clientX: 50, clientY: 100 };
const draws = (c) =>
  c.log.filter(([op]) => op === "drawImage").map((row) => row[1]);
test("Vitrina · un toque gira, la pulsación revela una sola vez y la cara se regenera", (t) => {
  const tick = clock(t);
  const { el, c, light } = display(70);
  tick(50);
  assert.equal(el.dataset.revealed, "false");
  assert.ok(c.count("fillRect") > 0);
  light.press(touch, assert.fail);
  assert.equal(light.release(), false);
  let signals = 0;
  light.press(touch, () => signals++);
  tick(600);
  assert.equal(signals, 0);
  assert.ok(c.log.some(([k, v]) => k === "strokeStyle" && v === "#ad38ff"));
  assert.ok(draws(c).includes("c70@b"));
  assert.equal(c.count("save"), c.count("restore"));
  tick(900);
  tick(100);
  assert.equal(signals, 1);
  assert.equal(el.dataset.revealed, "true");
  assert.equal(light.release(), true);
  assert.equal(light.release(), false);
  tick(1000);
  assert.equal(draws(c).at(-1), "c70@b");
  tick(1100);
  assert.equal(el.dataset.revealed, "false");
  tick(1500);
  assert.ok(draws(c).slice(-2).includes("c70"));
  el.isConnected = false;
  assert.equal(tick(100), false);
});
test("Redención · reduce movimiento, conserva el cambio y no repinta en reposo", (t) => {
  const tick = clock(t);
  const { el, c, light } = display(77, true);
  tick(50);
  tick(50);
  assert.deepEqual(draws(c), ["c77", "c77@b"]);
  assert.equal(c.count("fillRect"), 0);
  assert.ok(c.log.some(([k, v]) => k === "strokeStyle" && v === "#ffbd32"));
  light.press(touch, () => {});
  tick(250);
  assert.equal(el.dataset.revealed, "true");
  light.release();
  tick(2300);
  assert.equal(el.dataset.revealed, "false");
});
test("Sobre · el sello y el anillo no interceptan el toque", (t) => {
  const tick = clock(t);
  const back = seal();
  assert.equal(back.width, 320);
  assert.equal(back.height, 320);
  assert.match(back.src, /^data:image/);
  const { c, light } = display(77, false, true);
  tick(1200);
  assert.ok(draws(c).includes("c77@b"));
  light.press(touch, () => {});
  tick(1500);
  assert.equal(light.release(), true);
  tick(100);
  rim(c, 77);
  assert.equal(c.count("rotate"), 24);
  assert.equal(c.count("save"), c.count("restore"));
});
test("Mesa · se conserva la impresión por copia tras rearmar y se libera al salir", (t) => {
  const tick = clock(t);
  const target = { id: 70, uid: 1 },
    other = { id: 70, uid: 2 },
    launcher = { id: 77, rid: 1 };
  const m = { table: [target, other] },
    before = JSON.stringify(m);
  const body = {
    translation: () => ({ x: 0, y: 0, z: 0 }),
    rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }),
  };
  const hit = {
    event: "hit",
    target: 0,
    at: { x: 0.4, y: 0, z: 0 },
    impulse: 15,
  };
  const world = { pieces: [body, body] },
    gone = [];
  const frame = (match = m, reduce = false) => {
    const list = [other, { ...target }, launcher, { id: 0 }].map((copy) => ({
      copy,
    }));
    const running = stains(list, match, art, reduce, (el) => gone.push(el));
    return { list, running };
  };
  frame();
  impactCurse({ ...hit, event: "roll" }, m, world, body, launcher);
  assert.equal(frame().list[1].print, undefined);
  impactCurse(hit, m, world, body, launcher);
  assert.equal(frame().running, true);
  tick(400);
  // Una impresión por cuadro: el lanzador, en el siguiente.
  frame();
  const { list, running } = frame();
  assert.equal(running, false);
  assert.equal(list[0].print, undefined);
  const c = list[1].print.getContext();
  assert.notEqual(list[1].print, list[2].print);
  assert.ok(draws(c).includes("c70@b"));
  const len = c.log.length;
  assert.equal(frame().list[1].print, list[1].print);
  assert.equal(c.log.length, len);
  impactCurse({ ...hit, at: { x: -0.4, y: 0, z: 0 } }, m, world, null, null);
  frame(m, true);
  assert.ok(
    draws(c).some(
      (el) =>
        typeof el === "object" && draws(el.getContext()).includes(c.canvas),
    ),
  );
  impactCurse({ ...hit, impulse: 80 }, m, world, body, launcher);
  frame(m, true);
  assert.equal(draws(c).at(-1), "c70@b");
  const full = c.log.length;
  impactCurse(hit, m, world, body, launcher);
  frame();
  assert.equal(c.log.length, full);
  assert.equal(JSON.stringify(m), before);
  assert.equal(frame({}).list[1].print, undefined);
  // Cada una con su lienzo y su boceto.
  assert.equal(gone.length, 4);
});

test("Mesa · en vuelo se pinta un boceto a la mitad; en calma, la impresión entera", (t) => {
  const tick = clock(t);
  const target = { id: 70, uid: 11 },
    launcher = { id: 77, uid: 12 },
    m = { table: [target] };
  const body = {
    translation: () => ({ x: 0, y: 0, z: 0 }),
    rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }),
  };
  const hit = {
    ...{ event: "hit", target: 0, impulse: 15 },
    at: { x: 0.4, y: 0, z: 0 },
  };
  const frame = (calm) => {
    const list = [target, launcher].map((copy) => ({ copy }));
    const more = stains(list, m, art, false, () => {}, calm);
    return { more, sides: list.map((d) => d.print?.width) };
  };
  frame(false);
  impactCurse(hit, m, { pieces: [body] }, body, launcher);
  // Uno por cuadro; el que espera no se queda en blanco.
  assert.deepEqual(frame(false), { more: true, sides: [160, undefined] });
  assert.deepEqual(frame(false).sides, [160, 160]);
  tick(400);
  frame(false);
  frame(false);
  assert.deepEqual(frame(false), { more: true, sides: [160, 160] });
  // Cae el lanzador: cada una pasa a la entera, y ahí termina.
  assert.deepEqual(frame(true), { more: true, sides: [320, 160] });
  assert.deepEqual(frame(true).sides, [320, 320]);
  assert.equal(frame(true).more, false);
  // El siguiente golpe parte de lo que se veía.
  impactCurse(hit, m, { pieces: [body] }, null, null);
  assert.deepEqual(frame(false).sides, [160, 320]);
});
