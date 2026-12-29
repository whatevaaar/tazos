// Cuánto cuesta cada cuadro de una partida normal (chapas de plástico, contra
// Lola) en una pantalla de iPhone, por momento: reposo, apuntando, soltar,
// vuelo, impacto y asentarse.
//
//   node tools/cuadros.mjs A.html [B.html …] [--rate 4] [--tope 30]
//     [--dedo 60] [--pantalla 393x852] [--rondas 3] [--motor webkit] [--sin-gpu]
//
// Con varias páginas las mide intercaladas (A, B, A, B…) y da la mediana por
// ronda: es la forma de comparar un antes y un después. --rate limita la CPU
// (solo Chromium). --tope 30 entrega uno de cada dos cuadros, como WebKit con
// el ahorro de batería (ver HANDOFF §5, «Rendimiento en iPhone»).
// --dedo: cuántos movimientos del dedo llegan por segundo. --sin-gpu dibuja
// con SwiftShader. El WebKit de Playwright en Windows no es el de iOS: otra
// GPU y otro Canvas 2D. Sirve para ver que nada truene, no para dar cuadros.
import * as playwright from "playwright";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { fresh, offer, stock } from "../src/collection.js";
import { round } from "../src/match/rules.js";
import { grant } from "../src/progress/bus.js";
import { draw, seeded } from "../src/rng.js";
import { migrate } from "../src/save.js";

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    rate: { type: "string", default: "4" },
    tope: { type: "string", default: "60" },
    dedo: { type: "string", default: "60" },
    pantalla: { type: "string", default: "393x852" },
    rondas: { type: "string", default: "3" },
    motor: { type: "string", default: "chromium" },
    "sin-gpu": { type: "boolean", default: false },
  },
});
const paginas = positionals.length ? positionals : ["Tazos.html"],
  [W, H] = o.pantalla.split("x").map(Number),
  DPR = 3,
  PLASTICO = [24, 25, 26],
  // La partida que se mide (ms; alturas, sobre la de la pantalla): cuánto
  // reposo, cuánto apuntar (el dedo va y viene: qué tan lejos en px y cada
  // cuánto), cómo suelta y hasta cuándo se sigue el tiro.
  GUION = {
    ...{ calma: 2500, reposo: 1500, apunta: 2000, tiro: 4000, impacto: 500 },
    ...{ y: 0.74, sube: 120, dx: 60, cadaX: 300, dy: 50, cadaY: 400 },
    ...{ alto: 0.19, pasos: 6, paso: 10, desde: 3000, suelta: 3065 },
  },
  SEGUNDO = 1000,
  HZ = 60,
  PEOR = 0.95;

function partida() {
  const s = {
    ...migrate(fresh(seeded(1)), seeded(1)),
    ...{ warmed: true, coach: 9, quiet: true, foe: "lola" },
  };
  const mias = grant(
    s,
    PLASTICO.map((id) => ({ id, k: 0, got: { how: "sobre", at: 0 } })),
  );
  s.launcher = mias[0].uid;
  stock(s, s.foe, seeded(2));
  s.active = round(mias, offer(s, mias), false, 0);
  s.active.rival = s.foe;
  return s;
}

// En la página, antes que el juego.
function prepara({ save, rng, cada, impacto }) {
  localStorage.setItem("tazos.v1", save);
  const paso = new Function(`return ${rng}`)(),
    caja = { s: 7 };
  Math.random = () => paso(caja);
  window.sortea = () => (caja.s = 7);
  const m = (window.medida = { fase: null, filas: {}, ultimo: 0 }),
    fila = () =>
      m.fase &&
      (m.filas[m.fase] ??= { cuadros: [], js: [], dibujos: 0, dedo: 0 });
  m.fila = fila;
  let cola = [],
    n = 0,
    id = 0,
    golpe = 0;
  const raf = requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) => (cola.push([++id, fn]), id);
  window.cancelAnimationFrame = (k) => (cola = cola.filter(([i]) => i !== k));
  const vuelta = (t) => {
    raf(vuelta);
    if (n++ % cada) return;
    const ahora = cola,
      t0 = performance.now();
    cola = [];
    for (const [, fn] of ahora) fn(t);
    // El retroceso de la mesa dice cuándo pegó.
    if (m.fase === "vuelo" && document.querySelector("canvas").style.transform)
      [m.fase, golpe] = ["impacto", t];
    else if (m.fase === "impacto" && t - golpe > impacto) m.fase = "asienta";
    const f = fila();
    if (f) {
      f.js.push(performance.now() - t0 + m.dedo);
      f.cuadros.push(t - m.ultimo);
    }
    m.dedo = 0;
    m.ultimo = t;
  };
  m.dedo = 0;
  raf(vuelta);
  const limpia = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function (...a) {
    if (this.canvas.className === "over" && fila()) fila().dibujos++;
    return limpia.apply(this, a);
  };
}

// En la página, con la partida lista: apunta 2 s, suelta y sigue el tiro.
async function juega({ W, H, entre, G }) {
  const m = window.medida,
    cv = document.querySelector("canvas"),
    espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  cv.setPointerCapture = () => {};
  const e = (x, y, timeStamp) => ({
      ...{ clientX: x, clientY: y, timeStamp, pointerId: 1 },
      ...{ isPrimary: true, button: 0 },
    }),
    con = (fn) => {
      const t0 = performance.now();
      fn();
      const ms = performance.now() - t0;
      m.dedo += ms;
      return ms;
    };
  m.fase = "reposo";
  await espera(G.reposo);
  m.fase = "apunta";
  const x = W / 2,
    y = H * G.y;
  con(() => cv.onpointerdown(e(x, y, 0)));
  const t0 = performance.now();
  await new Promise((ok) => {
    let i = 0;
    const reloj = setInterval(() => {
      const t = performance.now() - t0;
      if (t > G.apunta) return (clearInterval(reloj), ok());
      if (t < i * entre) return;
      i++;
      con(() =>
        cv.onpointermove(
          e(
            x + G.dx * Math.sin(t / G.cadaX),
            y - G.sube - G.dy * Math.sin(t / G.cadaY),
            t,
          ),
        ),
      );
    }, 1);
  });
  // El tiro, siempre igual: la rapidez sale de estas marcas de tiempo.
  const fin = y - H * G.alto;
  for (let i = 1; i <= G.pasos; i++)
    con(() =>
      cv.onpointermove(
        e(x, y + ((fin - y) * i) / G.pasos, G.desde + i * G.paso),
      ),
    );
  m.fase = "vuelo";
  // El pulso de la mano sale del azar: que cada página tire lo mismo.
  window.sortea();
  m.suelta = con(() => cv.onpointerup(e(x, fin, G.suelta)));
  const turno = () => document.querySelector("#piles").children[0].innerHTML;
  await espera(G.tiro);
  m.fase = null;
  return { filas: m.filas, suelta: m.suelta, turno: turno().length };
}

const motor = playwright[o.motor],
  chromium = o.motor === "chromium",
  gpu = o["sin-gpu"]
    ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : ["--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await motor.launch(
  chromium ? { executablePath: process.env.CHROME, args: gpu } : {},
);
const mediana = (v) => [...v].sort((a, b) => a - b)[v.length >> 1],
  p95 = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length * PEOR)],
  media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
async function mide(html) {
  const context = await browser.newContext({
      viewport: { width: W, height: H },
      ...{ deviceScaleFactor: DPR, hasTouch: true, isMobile: true },
    }),
    page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.addInitScript(prepara, {
    save: JSON.stringify(partida()),
    ...{ rng: draw.toString(), cada: HZ / Number(o.tope) },
    impacto: GUION.impacto,
  });
  await page.goto(pathToFileURL(path.resolve(html)).href + "?prueba");
  await page.waitForFunction(
    () =>
      !document.querySelector("#boot") &&
      /tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(GUION.calma);
  let cdp, antes;
  const tarea = async () =>
    (await cdp.send("Performance.getMetrics")).metrics.find(
      (m) => m.name === "TaskDuration",
    ).value * SEGUNDO;
  if (chromium) {
    cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(o.rate) });
    antes = await tarea();
  }
  const r = await page.evaluate(juega, {
    ...{ W, H, G: GUION, entre: SEGUNDO / Number(o.dedo) },
  });
  const hilo = chromium ? (await tarea()) - antes : NaN;
  await context.close();
  const out = { soltar: { "js máx": r.suelta }, total: { "hilo ms": hilo } };
  for (const [fase, f] of Object.entries(r.filas))
    out[fase] = {
      ...{ cuadros: f.cuadros.length, "cuadro ms": media(f.cuadros) },
      ...{ "cuadro p95": p95(f.cuadros), "cuadro máx": Math.max(...f.cuadros) },
      ...{
        "js ms": media(f.js),
        "js p95": p95(f.js),
        "js máx": Math.max(...f.js),
      },
      "dibujos/cuadro": f.dibujos / f.cuadros.length,
    };
  return out;
}
const todo = paginas.map(() => []);
for (let i = 0; i < Number(o.rondas); i++)
  for (const [k, html] of paginas.entries()) todo[k].push(await mide(html));
const FASES = [
    "reposo",
    "apunta",
    "soltar",
    "vuelo",
    "impacto",
    "asienta",
    "total",
  ],
  CAMPOS = ["cuadros", "cuadro ms", "cuadro p95", "cuadro máx", "js ms"].concat(
    ["js p95", "js máx", "dibujos/cuadro", "hilo ms"],
  );
console.log(
  `${o.motor} · ${o.pantalla} a ${DPR}x · CPU ${chromium ? o.rate : 1}x · ` +
    `tope ${o.tope} · dedo ${o.dedo}/s · ${o.rondas} rondas` +
    (o["sin-gpu"] ? " · sin GPU" : ""),
);
const tabla = {};
for (const fase of FASES)
  for (const [k, html] of paginas.entries()) {
    const fila = (tabla[`${fase} · ${path.basename(html, ".html")}`] = {});
    for (const c of CAMPOS) {
      const v = todo[k].map((r) => r[fase]?.[c]).filter(Number.isFinite);
      fila[c] = v.length ? +mediana(v).toFixed(1) : "";
    }
  }
console.table(tabla);
await browser.close();
