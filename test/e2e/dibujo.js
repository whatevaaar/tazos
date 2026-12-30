// Lo que se dibuja sobre la mesa, cuadro por cuadro (Playwright, Tazos.html):
// las llamadas al contexto 2D, no los píxeles, así que no depende de la GPU
// ni de la versión de Chromium. Sin WebGL (también se prueba el respaldo de
// Canvas 2D), con Math.random sembrado y el reloj en la mano de la prueba.
//
// Cada escena gira la vista, apunta, suelta y sigue el tiro hasta que la mesa
// descansa. Se compara con fixtures/golden/dibujo.json: cuántas llamadas y un
// hash por lienzo (la mesa, lo que va encima, y el conjunto de los que se
// pintan aparte: caras, banqueta, pisos), más los parámetros del tiro de
// cada gesto. Si cambia a propósito: node test/e2e/dibujo.js --update, y el
// diff se explica en el PR. VOLCADO=dir deja las llamadas de cada lienzo en
// texto, para ver qué línea cambió.
//
// node test/e2e/dibujo.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { mesa } from "./canal-mesas.js";
import * as run from "../../src/modes/club/run.js";
import { fresh } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { grant } from "../../src/progress/bus.js";
import { round } from "../../src/match/rules.js";
import { draw, seeded } from "../../src/rng.js";

const html = fs.readFileSync(
  process.env.TAZOS ?? new URL("../../Tazos.html", import.meta.url),
);
const golden = new URL("../fixtures/golden/dibujo.json", import.meta.url);
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html?prueba&club`;
const W = 390,
  H = 844;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});

// ── Lo que corre en la página, antes que el juego ─────────────────────────
function prime({ save, rng }) {
  localStorage.setItem("tazos.v1", save);
  const step = new Function(`return ${rng}`)(),
    box = { s: 7 };
  Math.random = () => step(box);
  // Lo que se imprime en ratos libres llegaría cuando quisiera.
  window.requestIdleCallback = () => 0;
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...o) {
    return kind === "2d" ? get.call(this, kind, ...o) : null;
  };
  // El piso del Club repinta la mesa cuando carga (ground(), en game.js). Ese
  // aviso llega con el reloj de verdad: si caía después de tomarlo, sumaba un
  // cuadro. La prueba espera a que no falte ninguno.
  const alCargar = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "onload",
  );
  window.porCargar = 0;
  Object.defineProperty(HTMLImageElement.prototype, "onload", {
    ...alCargar,
    set(fn) {
      window.porCargar++;
      alCargar.set.call(this, (e) => {
        fn.call(this, e);
        window.porCargar--;
      });
    },
  });
  const logs = new Map();
  // El reloj: corre solo hasta que la prueba lo toma (reloj.toma).
  const real = {
      now: performance.now.bind(performance),
      raf: requestAnimationFrame.bind(window),
      caf: cancelAnimationFrame.bind(window),
      set: setTimeout.bind(window),
      clear: clearTimeout.bind(window),
    },
    FRAME = 1000 / 60,
    // El rival tira solo a los 850 ms. Con la máquina cargada, lo hacía antes
    // de que la prueba tomara el reloj: aquí solo tira cuando ella lo apura.
    RIVAL = 850;
  let t = null,
    id = 1e6,
    frames = [],
    timers = [];
  performance.now = () => t ?? real.now();
  window.requestAnimationFrame = (fn) =>
    t == null ? real.raf(fn) : (frames.push([++id, fn]), id);
  window.cancelAnimationFrame = (n) => {
    real.caf(n);
    frames = frames.filter(([k]) => k !== n);
  };
  window.setTimeout = (fn, ms = 0, ...a) =>
    t == null
      ? ms === RIVAL
        ? 0
        : real.set(fn, ms, ...a)
      : (timers.push([++id, t + ms, () => fn(...a)]), id);
  window.clearTimeout = (n) => {
    real.clear(n);
    timers = timers.filter(([k]) => k !== n);
  };
  window.reloj = {
    toma() {
      t = 10000;
      box.s = 7;
      // Lo dibujado con el reloj de verdad no se repite; las caras, sí.
      for (const c of document.querySelectorAll("main > canvas"))
        logs.delete(c);
    },
    corre(n) {
      for (; n > 0; n--) {
        t += FRAME;
        const due = timers.filter(([, at]) => at <= t);
        timers = timers.filter(([, at]) => at > t);
        for (const [, , fn] of due.sort((a, b) => a[1] - b[1])) fn();
        const now = frames;
        frames = [];
        for (const [, fn] of now) fn(t);
      }
    },
  };
  // Cada llamada y cada propiedad que cambia, en texto y por lienzo.
  const show = (v) =>
    typeof v === "number"
      ? (Math.round(v * 10) / 10 + 0).toString()
      : typeof v === "string" || typeof v === "boolean" || v == null
        ? String(v)
        : Array.isArray(v)
          ? "[" + v.map(show) + "]"
          : v instanceof DOMMatrix
            ? "m" + [v.a, v.b, v.c, v.d, v.e, v.f].map(show)
            : v instanceof HTMLImageElement
              ? `img${v.naturalWidth}x${v.naturalHeight}`
              : v instanceof HTMLCanvasElement
                ? `cv${v.width}x${v.height}`
                : v.constructor.name;
  const note = (canvas, text) => {
    if (!logs.has(canvas)) logs.set(canvas, []);
    logs.get(canvas).push(text);
  };
  const P = CanvasRenderingContext2D.prototype;
  for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(P))) {
    if (k === "canvas" || k === "constructor") continue;
    if (d.set)
      Object.defineProperty(P, k, {
        ...d,
        set(v) {
          note(this.canvas, k + "=" + show(v));
          d.set.call(this, v);
        },
      });
    else if (typeof d.value === "function")
      P[k] = function (...a) {
        // Leer no pinta, y los píxeles sí dependen de la versión.
        if (!/^(get|measure|is|createImageData|put)/.test(k))
          note(this.canvas, k + "(" + a.map(show) + ")");
        const out = d.value.apply(this, a);
        if (out instanceof CanvasGradient || out instanceof CanvasPattern)
          out.canvas = this.canvas;
        return out;
      };
  }
  for (const [T, k] of [
    [CanvasGradient, "addColorStop"],
    [CanvasPattern, "setTransform"],
  ]) {
    const f = T.prototype[k];
    T.prototype[k] = function (...a) {
      note(this.canvas, k + "(" + a.map(show) + ")");
      return f.apply(this, a);
    };
  }
  window.dibujo = {
    // Lo acumulado desde la última vez: la mesa, lo de encima y lo demás.
    saca() {
      const mesa = document.querySelector("main > canvas"),
        encima = document.querySelector("canvas.over"),
        aparte = [...logs]
          .filter(([c]) => c !== mesa && c !== encima)
          .map(([, l]) => l.join("\n"))
          .sort();
      const out = {
        mesa: (logs.get(mesa) ?? []).join("\n"),
        encima: (logs.get(encima) ?? []).join("\n"),
        aparte: aparte.join("\n--\n"),
      };
      logs.clear();
      return out;
    },
  };
}

// ── Las escenas ───────────────────────────────────────────────────────────
const account = () => ({
  ...migrate(fresh(seeded(1)), seeded(1)),
  warmed: true,
  coach: 9,
});
// Sin sonido: decodificar un clip a destiempo cambiaría el azar gastado.
const mudo = (s) => ({ ...s, quiet: true });
// La pila en fila, con alguno ya boca abajo: cuenta como volteado al caer.
const spread = (m, down = []) =>
  m.table.map((_, i) => ({
    p: {
      x: ((i % 3) - 1) * 2.1,
      y: 0.091,
      z: (Math.floor(i / 3) - 0.5) * 2.1,
    },
    q: down.includes(i)
      ? { x: 1, y: 0, z: 0, w: 0 }
      : { x: 0, y: 0, z: 0, w: 1 },
  }));
// theirs: lo que pone Lola, fijo: la mesa no depende de cómo elige (apuesta.js).
function calle(pieces, theirs, { turn = 0, down } = {}) {
  const s = account();
  s.foe = "lola";
  const mine = grant(
    s,
    pieces.map((d) => ({ ...d, got: { how: "sobre", at: 0 } })),
  );
  s.launcher = mine[0].uid;
  s.active = round(
    mine.slice(0, 3),
    theirs.map((d, i) => ({ k: 0, holo: false, ...d, rid: 101 + i })),
    true,
    turn,
  );
  s.active.rival = "lola";
  if (down) s.active.positions = spread(s.active, down);
  return s;
}
// Dos en un teléfono: siempre tira una mano, así que cada gesto es un tiro.
function reta() {
  const s = calle(
    [24, 25, 26].map((id) => ({ id, k: 0 })),
    [{ id: 29 }, { id: 15 }, { id: 23 }],
  );
  s.active.real = false;
  s.active.duo = ["Ana", "Beto"];
  for (const d of s.active.table) {
    delete d.uid;
    delete d.rid;
  }
  return s;
}
function club() {
  const s = account();
  run.begin(s, { seed: 5 });
  run.match(s).turn = 0;
  run.slot(s).run.live = true;
  return s;
}
const ad = (id) => (m) => (m.mods.canal99.ad = id);
const FUERTE = [195, 625, 200, 470],
  LADO = [195, 625, 330, 540];
const escenas = {
  // Plástico, jumbo y metálico; dos que ya van volteados: «+1» y polvo.
  calle: [
    () =>
      calle(
        [
          { id: 24, k: 0 },
          { id: 5, k: 1 },
          { id: 26, k: 2 },
        ],
        [{ id: 29 }, { id: 27, k: 1 }, { id: 35, k: 2 }],
        { down: [0, 4] },
      ),
    { gira: 70, gesto: FUERTE },
  ],
  // Holográfico y Aqua en la mano y en la mesa; tira el rival.
  rival: [
    () =>
      calle(
        [
          { id: 60, k: 0, aqua: true },
          { id: 3, k: 0, holo: true },
          { id: 25, k: 0 },
        ],
        [{ id: 63, aqua: true }, { id: 8, holo: true }, { id: 29 }],
        { turn: 1 },
      ),
    {},
  ],
  calentar: [account, { hash: "#practica", gesto: FUERTE }],
  // Los muros, la guía del rebote, la mecha y la explosión.
  rocco: [
    () => mesa("rocco", { set: ad("dinamita") }),
    { gira: -40, gesto: [195, 640, 230, 380], tira: FUERTE },
  ],
  rayos: [() => mesa("pancho", { set: ad("rayos") }), { gesto: FUERTE }],
  pegatodo: [
    () =>
      mesa("rocco", {
        turn: 1,
        down: [0, 1],
        set: (m) => {
          m.first = 1;
          ad("pegatodo")(m);
        },
      }),
    {},
  ],
  // Las marcas: blanco del Profesor, escudo entero y roto, y las dos torres.
  profesor: [() => mesa("profesor"), { gesto: LADO }],
  mandibula: [
    () =>
      mesa("mandibula", {
        set: (m) => {
          const [a] = m.table.filter((d) => d.shield);
          a.shield = false;
          a.cracked = true;
        },
      }),
    { gesto: FUERTE },
  ],
  mugre: [() => mesa("mugre"), { gesto: LADO }],
  gallo: [
    () => mesa("gallo", { set: (m) => (m.mods.charge.charge[0] = 2) }),
    { gesto: FUERTE },
  ],
  // El estudio y la estática de su última manga, que se abre al apuntar.
  tito: [
    () =>
      mesa("tito", {
        set: (m) =>
          Object.assign(m.fmt.series, {
            ...{ manga: 2, shots: [1, 1], pts: [0, 0], mangas: [1, 1] },
          }),
      }),
    { gesto: FUERTE },
  ],
  club: [club, { gesto: FUERTE }],
};
// Gestos fijos para los parámetros del tiro: origen, final y milisegundos.
const gestos = [
  [195, 625, 195, 520, 60],
  [195, 625, 200, 420, 40],
  [120, 700, 180, 500, 90],
  [300, 560, 250, 430, 50],
  [195, 640, 330, 560, 80],
  [60, 610, 90, 380, 120],
  [330, 720, 150, 520, 30],
  [195, 500, 195, 470, 100],
];

async function open(save, hash = "") {
  const context = await browser.newContext({
      viewport: { width: W, height: H },
      hasTouch: true,
      isMobile: true,
    }),
    page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, {
    save: JSON.stringify(save),
    rng: draw.toString(),
  });
  await page.goto(url + hash);
  // Con guardado, el arranque ya espera el arte de su mesa (el del Club, su
  // puerta): hay turno cuando hay mesa.
  await page.waitForFunction(
    (mesa) =>
      !document.querySelector("#boot") &&
      !window.porCargar &&
      (!mesa || document.querySelector("#turno").textContent),
    !!(save.active || save.progress?.club),
    { timeout: 60000 },
  );
  await page.evaluate(() => {
    const cv = document.querySelector("main > canvas");
    cv.setPointerCapture = () => {};
    // El dedo, con su propio reloj: [x, y] al empezar y al terminar.
    window.dedo = {
      e: (x, y, timeStamp) => ({
        ...{ clientX: x, clientY: y, timeStamp, pointerId: 1 },
        ...{ isPrimary: true, button: 0 },
      }),
      baja([x, y]) {
        cv.onpointerdown(this.e(x, y, 0));
      },
      mueve([x, y, a, b], ms = 60, steps = 6) {
        for (let i = 1; i <= steps; i++)
          cv.onpointermove(
            this.e(
              x + ((a - x) * i) / steps,
              y + ((b - y) * i) / steps,
              (ms * i) / steps,
            ),
          );
      },
      sube([, , a, b], ms = 60) {
        cv.onpointerup(this.e(a, b, ms));
      },
    };
  });
  return { context, page, errors };
}
const hash = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
};

const out = { escenas: {}, tiros: [] },
  t0 = Date.now();
async function escena(name, [make, { gira, gesto, tira, hash: at }]) {
  const { context, page, errors } = await open(mudo(make()), at);
  await page.evaluate(() => {
    window.reloj.toma();
    window.onresize();
    window.reloj.corre(60);
  });
  const parts = {};
  const saca = async (part) => {
    const d = await page.evaluate(() => window.dibujo.saca());
    parts[part] = Object.fromEntries(
      Object.entries(d).map(([k, s]) => [
        k,
        s ? s.split("\n").length + ":" + hash(s) : "",
      ]),
    );
    if (process.env.VOLCADO)
      for (const [k, s] of Object.entries(d)) {
        fs.mkdirSync(process.env.VOLCADO, { recursive: true });
        fs.writeFileSync(`${process.env.VOLCADO}/${name}-${part}-${k}.txt`, s);
      }
  };
  await saca("reposo");
  if (gira) {
    await page.evaluate((dx) => {
      const g = [195, 300, 195 + dx, 300];
      window.dedo.baja(g);
      window.dedo.mueve(g);
      window.dedo.sube(g);
      window.reloj.corre(2);
    }, gira);
    await saca("gira");
  }
  if (gesto) {
    await page.evaluate((g) => {
      window.dedo.baja(g);
      window.dedo.mueve(g);
      window.reloj.corre(2);
    }, gesto);
    await saca("apunta");
  }
  await page.evaluate(
    ([g, tira]) => {
      // Suelta subiendo: bajar y soltar no es un tiro (gesture.js, slip).
      if (tira) window.dedo.mueve([g[2], tira[3] + 100, tira[2], tira[3]]);
      if (g) window.dedo.sube(tira ?? g);
      // En su turno, un toque apura al rival.
      else window.dedo.baja([195, 625]);
      window.reloj.corre(240);
    },
    [gesto, tira],
  );
  await saca("tiro");
  assert.deepEqual(errors, [], name);
  await context.close();
  out.escenas[name] = parts;
}

try {
  const cola = Object.entries(escenas);
  await Promise.all(
    [0, 1, 2].map(async () => {
      while (cola.length) await escena(...cola.shift());
    }),
  );
  // El mismo gesto, el mismo tiro: con la mesa derecha y girada.
  for (const gira of [0, 55]) {
    const { context, page, errors } = await open(mudo(reta())),
      tiros = await page.evaluate(
        ([gestos, gira]) => {
          const active = () =>
              JSON.parse(localStorage.getItem("tazos.v1")).active,
            ask = document.querySelector("#ask");
          window.reloj.toma();
          window.onresize();
          window.reloj.corre(60);
          if (gira) {
            const g = [195, 300, 195 + gira, 300];
            window.dedo.baja(g);
            window.dedo.mueve(g);
            window.dedo.sube(g);
          }
          return gestos.map(([x, y, a, b, ms]) => {
            const g = [x, y, a, b];
            window.dedo.baja(g);
            window.dedo.mueve(g, ms);
            window.dedo.sube(g, ms);
            const tiro = active().pending;
            for (let i = 0; i < 100 && active()?.pending; i++)
              window.reloj.corre(10);
            if (!ask.hidden)
              document.querySelector("#ask .no").onclick({ detail: 0 });
            return tiro;
          });
        },
        [gestos, gira],
      );
    assert.deepEqual(errors, []);
    out.tiros.push(...tiros);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
// Los parámetros del tiro, hasta la millonésima.
out.tiros = JSON.parse(
  JSON.stringify(out.tiros, (_, v) =>
    typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v,
  ),
);
out.escenas = Object.fromEntries(
  Object.keys(escenas).map((k) => [k, out.escenas[k]]),
);
if (process.argv.includes("--update")) {
  fs.writeFileSync(golden, JSON.stringify(out, null, 2) + "\n");
  console.log("dibujo.json actualizado: explica el diff en el PR.");
} else {
  const want = JSON.parse(fs.readFileSync(golden, "utf8"));
  for (const k of Object.keys(escenas))
    assert.deepEqual(out.escenas[k], want.escenas[k], "escena " + k);
  assert.deepEqual(out.tiros, want.tiros, "gesto → tiro");
}
console.log(
  `✔ ${Object.keys(escenas).length} escenas y ${out.tiros.length} tiros (${Date.now() - t0} ms)`,
);
