import test from "node:test";
import assert from "node:assert/strict";
import { pen } from "./dom.js";
import { inspectCurse, seal, rim } from "../src/render/curse.js";
import {
  impactCurse,
  printed,
  stained,
  stains,
} from "../src/render/curse-match.js";
import { arrival, outline, veins } from "../src/render/curse-cracks.js";
import {
  HIT,
  TIME,
  WOUNDS,
  advance,
  covered,
  createCurse,
  grow,
  step,
  wound,
} from "../src/render/curse-wounds.js";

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
    delete globalThis.requestIdleCallback;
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
function display(id, reduce = false, print = null) {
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
  const light = inspectCurse(id, disc, art, { matches: reduce }, print);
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
  assert.equal(draws(c).at(-1), "c70");
  el.isConnected = false;
  assert.equal(tick(100), false);
});
test("Vitrina · se mueve en cada cuadro, sin saltos al soltar ni al volver a tocar", (t) => {
  const tick = clock(t),
    seen = [];
  const { el, light, c } = display(77, false, (_, curse) => {
    seen.push(curse.list[0].shown);
    return "impresa";
  });
  const frames = (n) => {
    for (let i = 0; i < n; i++) tick(1000 / 60);
  };
  light.press(touch, () => {});
  frames(50);
  light.release();
  frames(12);
  light.press({ clientX: 120, clientY: 40 }, () => {});
  frames(90);
  assert.equal(el.dataset.revealed, "true");
  light.release();
  frames(200);
  assert.equal(seen.length, 352, "uno por cuadro");
  assert.equal(seen.at(-1), 0);
  assert.equal(draws(c).at(-1), "impresa");
  const jumps = seen.slice(1).map((v, i) => Math.abs(v - seen[i]));
  assert.ok(Math.max(...jumps) < 0.07, "salto de " + Math.max(...jumps));
});
test("Redención · reduce movimiento, conserva el cambio y no repinta en reposo", (t) => {
  const tick = clock(t);
  const { el, c, light } = display(77, true);
  tick(50);
  tick(50);
  assert.deepEqual(draws(c), ["c77"]);
  assert.equal(c.count("fillRect"), 0);
  light.press(touch, () => {});
  tick(250);
  assert.equal(el.dataset.revealed, "true");
  assert.equal(c.count("fillRect"), 0);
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
  const { c, light } = display(77);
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

// Los impulsos de una partida (HANDOFF, Mazmorra Infinita): un golpe normal va
// de 20 a 45; el más suave ronda 2 y el más fuerte pasa de 100.
const NORMAL = [20, 30, 45],
  hits = (impulse) => {
    let p = 0,
      n = 0;
    for (; p < 1; n++) p = advance(p, impulse);
    return n;
  };
test("Golpes · tres o cuatro normales; ninguno completa solo y todos se notan", () => {
  for (const impulse of NORMAL) assert.ok([3, 4].includes(hits(impulse)));
  assert.equal(advance(0, 1e6), HIT.strongest);
  assert.ok(hits(1e6) >= 3);
  assert.equal(advance(0, 0), HIT.weakest);
  assert.ok(hits(0) <= WOUNDS);
  assert.ok(step(10) < step(30) && step(30) < step(55));
});
const spots = [
  [0.88, 0],
  [0.87, 0.05],
  [-0.2, 0.1],
  [0.88, 0],
];
test("Golpes · cada uno abre lo que le toca, aunque caiga donde el anterior", () => {
  const s = createCurse(70);
  let shown = 0;
  for (const [i, at] of spots.slice(0, 3).entries()) {
    const before = s.list.map((w) => w.to);
    assert.equal(wound(s, at, 20, i * 5000), false);
    s.list.forEach((w, k) => assert.ok(w.to >= (before[k] ?? 0)));
    grow(s, i * 5000 + 4000, false);
    const now = covered(s.list);
    assert.ok(now - shown > HIT.weakest, "se nota: " + (now - shown));
    assert.ok(Math.abs(now - s.progress) < 0.05);
    shown = now;
  }
});
test("Golpes · la herida arranca rápido, frena y nunca retrocede", () => {
  const s = createCurse(70),
    shown = [];
  let now = 0;
  const run = (ms) => {
    for (const end = now + ms; now < end; now += 1000 / 60) {
      grow(s, now, false);
      shown.push(s.wounds[2]);
    }
  };
  wound(s, spots[2], 40, now);
  run(200);
  // Otro golpe a media animación sigue desde lo que se ve.
  wound(s, spots[0], 40, now);
  run(TIME.cool + 100);
  const steps = shown.slice(1).map((v, i) => v - shown[i]);
  assert.ok(steps.every((d) => d >= 0));
  assert.ok(steps[0] > 2 * steps[10]);
  assert.ok(s.resting && s.heat === 0 && s.flash === 0 && !s.whole);
  const { stamp } = s;
  assert.equal(grow(s, now + 1e4, false), false);
  assert.equal(s.stamp, stamp, "en reposo no se redibuja");
});
test("Golpes · el que completa destella y deja solo la otra cara", () => {
  const s = createCurse(77);
  let now = 0,
    n = 0;
  while (!wound(s, spots[n % 4], 5, (now += 2000))) {
    grow(s, now + 1900, false);
    assert.equal(s.flash, 0);
    n++;
  }
  assert.equal(n + 1, WOUNDS);
  assert.equal(s.list.length, WOUNDS);
  grow(s, now + TIME.flash / 4, false);
  assert.ok(s.flash > 0.5 && !s.whole);
  grow(s, now + TIME.cool, false);
  assert.ok(s.whole && s.resting && s.flash === 0);
  assert.equal(wound(s, spots[0], 90, now + 5000), false);
});
test("Golpes · con movimiento reducido va directo al estado nuevo", () => {
  const s = createCurse(70);
  wound(s, spots[2], 40, 0);
  assert.equal(grow(s, 0, true), false);
  assert.equal(s.wounds[2], Math.fround(s.list[0].to));
  assert.equal(s.heat, 0);
  for (let i = 0; i < 3; i++) wound(s, spots[2], 90, 0);
  grow(s, 0, true);
  assert.ok(s.whole && s.flash === 0);
});
test("Grieta · el borde crece con la abertura y cubre la chapa entera", () => {
  assert.equal(arrival(0, 0, 0), 0);
  const size = (front) => outline(front).map(([x, y]) => Math.hypot(x, y));
  const half = size(0.5),
    more = size(0.6);
  assert.ok(half.every((r, i) => r > 0.35 && r < 0.68 && r <= more[i]));
  assert.ok(Math.max(...half) - Math.min(...half) > 0.05, "quebrado");
  assert.ok(veins().every((s) => s.to > s.from));
});

const level = {
  translation: () => ({ x: 0, y: 0, z: 0 }),
  rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }),
};
const hit = {
  ...{ event: "hit", target: 0, impulse: 30 },
  at: { x: 0.4, y: 0, z: 0 },
};
const world = { pieces: [level, level] };
function table(id = 70, thrown = 77) {
  const target = { id, uid: 1 },
    other = { id, uid: 2 },
    launcher = { id: thrown, rid: 1 },
    m = { table: [target, other] },
    up = [];
  // Los ratos libres los da la prueba.
  const idles = [];
  globalThis.requestIdleCallback = (f) => idles.push(f);
  const rest = () => (idles.length ? (idles.shift()(), true) : false);
  // Rearmar la pila cambia el orden y los cuerpos; las copias son las mismas.
  const frame = ({
    match = m,
    reduce = false,
    calm = true,
    faces = art,
  } = {}) => {
    const list = [other, { ...target }, launcher, { id: 0 }].map((copy) => ({
      copy,
    }));
    const moving = stains(
      ...[list, match, faces, { matches: reduce }, (f) => up.push(f), calm],
    );
    return { list, moving };
  };
  return { m, launcher, frame, up, rest };
}
test("Mesa · cuentan la golpeada y el lanzador, y lo ganado dura la partida", (t) => {
  const tick = clock(t),
    { m, launcher, frame, rest } = table(),
    before = JSON.stringify(m);
  impactCurse({ ...hit, event: "roll" }, m, world, level, launcher);
  while (frame().moving) rest();
  assert.equal(frame().list[1].curse, undefined);
  impactCurse(hit, m, world, level, launcher);
  assert.equal(frame().moving, true);
  tick(TIME.cool);
  const { list, moving } = frame();
  assert.equal(moving, false);
  assert.equal(list[0].curse, undefined, "la otra copia sigue intacta");
  assert.equal(list[3].curse, undefined);
  const [target, thrown] = [list[1].curse, list[2].curse];
  assert.equal(target.progress, step(30));
  assert.equal(thrown.progress, step(30));
  // Del otro lado de la mesa: la que era blanco ahora se lanza.
  impactCurse({ ...hit, target: 1 }, m, world, level, m.table[0]);
  assert.equal(target.progress, 2 * step(30));
  assert.equal(thrown.progress, step(30));
  // Salir a la práctica no la borra; otra partida empieza limpia.
  frame({ match: null });
  assert.equal(frame().list[1].curse, target);
  assert.equal(JSON.stringify(m), before);
  assert.equal(frame({ match: { table: [] } }).list[1].curse, undefined);
});
test("Mesa · avisa del golpe que completa, una vez", (t) => {
  const tick = clock(t),
    { m, frame } = table();
  const told = Array.from({ length: 5 }, () => {
    tick(2000);
    return impactCurse({ ...hit, impulse: 60 }, m, world, null, null);
  });
  assert.deepEqual(told, [false, false, true, false, false]);
  assert.equal(frame({ reduce: true }).list[1].curse.whole, true);
});
test("Mesa · la otra cara sube en un rato libre y en calma, nunca en vuelo", (t) => {
  const tick = clock(t),
    { m, launcher, frame, up, rest } = table(71, 80);
  // El paquete de las segundas caras aún no llega: art() da la primera.
  const late = (key) => key.replace("@b", "");
  assert.equal(frame({ faces: late }).moving, false);
  assert.equal(rest(), false, "no hay nada que subir");
  // Llega en calma, pero el tiro sale antes del rato libre.
  assert.equal(frame().moving, true);
  impactCurse(hit, m, world, level, launcher);
  assert.equal(frame({ calm: false }).list[1].curse.other, "c71");
  rest();
  assert.deepEqual(up, []);
  tick(TIME.cool);
  while (frame().moving) rest();
  assert.deepEqual(up, ["c71@b", "c80@b"]);
  assert.equal(frame({ calm: false }).list[1].curse.other, "c71@b");
});
test("Mesa · sin WebGL y al salir de la mesa, la misma chapa en Canvas 2D", (t) => {
  const tick = clock(t),
    { m, frame } = table();
  assert.equal(stained(m.table[1], art), undefined);
  impactCurse(hit, m, world, null, null);
  tick(100);
  const { curse } = frame().list[1],
    canvas = printed(curse, art),
    c = canvas.getContext(),
    n = c.log.length;
  assert.deepEqual(draws(c), ["c70", "c70@b"]);
  assert.equal(c.count("save"), c.count("restore"));
  assert.equal(printed(curse, art), canvas);
  assert.equal(c.log.length, n, "sin cambios no se repinta");
  assert.match(stained(m.table[0], art), /^data:image/);
  assert.ok(curse.resting);
  assert.equal(stained({ id: 5, uid: 1 }, art), undefined);
});
