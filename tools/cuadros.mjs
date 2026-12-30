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
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { fresh } from "../src/collection.js";
import { offer, stock } from "../src/modes/calle/apuesta.js";
import { round } from "../src/match/rules.js";
import { grant } from "../src/progress/bus.js";
import { seeded } from "../src/rng.js";
import { migrate } from "../src/save.js";

const DPR = 3,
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
  PEOR = 0.95,
  OPCIONES = {
    rate: { type: "string", default: "4" },
    tope: { type: "string", default: "60" },
    dedo: { type: "string", default: "60" },
    pantalla: { type: "string", default: "393x852" },
    rondas: { type: "string", default: "3" },
    motor: { type: "string", default: "chromium" },
    "sin-gpu": { type: "boolean", default: false },
  };

export function partida() {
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

// El azar de la página, ya sorteado: a la página van números, no código. Son
// de sobra para una partida; si se acaban, vuelven a empezar.
const SORTEOS = 8192,
  SEMILLA = 7;
export function azares() {
  const r = seeded(SEMILLA);
  return Array.from({ length: SORTEOS }, () => r());
}

// En la página, antes que el juego.
export function prepara({ save, azar, cada, impacto }) {
  localStorage.setItem("tazos.v1", save);
  let sorteo = 0;
  Math.random = () => azar[sorteo++ % azar.length];
  window.sortea = () => (sorteo = 0);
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
export async function juega({ W, H, entre, G }) {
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
  await espera(G.tiro);
  m.fase = null;
  return { filas: m.filas, suelta: m.suelta };
}

const mediana = (v) => [...v].sort((a, b) => a - b)[v.length >> 1],
  p95 = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length * PEOR)],
  media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
// Una partida: por momento, los cuadros y el trabajo del juego en cada uno.
function resume({ suelta, filas }, hilo) {
  const out = { soltar: { "js máx": suelta }, total: { "hilo ms": hilo } };
  for (const [fase, { cuadros, js, dibujos }] of Object.entries(filas))
    out[fase] = {
      ...{ cuadros: cuadros.length, "cuadro ms": media(cuadros) },
      ...{ "cuadro p95": p95(cuadros), "cuadro máx": Math.max(...cuadros) },
      ...{ "js ms": media(js), "js p95": p95(js), "js máx": Math.max(...js) },
      "dibujos/cuadro": dibujos / cuadros.length,
    };
  return out;
}
const lista = () =>
  !document.querySelector("#boot") &&
  /tu turno/i.test(document.querySelector("#turno").textContent);
async function mide(browser, html, o, chromium) {
  const [W, H] = o.pantalla.split("x").map(Number),
    context = await browser.newContext({
      viewport: { width: W, height: H },
      ...{ deviceScaleFactor: DPR, hasTouch: true, isMobile: true },
    }),
    page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.addInitScript(prepara, {
    save: JSON.stringify(partida()),
    ...{ azar: azares(), cada: HZ / Number(o.tope) },
    impacto: GUION.impacto,
  });
  await page.goto(pathToFileURL(path.resolve(html)).href + "?prueba");
  await page.waitForFunction(lista, null, { timeout: 60000 });
  await page.waitForTimeout(GUION.calma);
  const cdp = chromium && (await context.newCDPSession(page)),
    tarea = async () =>
      chromium
        ? (await cdp.send("Performance.getMetrics")).metrics.find(
            (m) => m.name === "TaskDuration",
          ).value * SEGUNDO
        : Number.NaN;
  if (chromium) {
    await cdp.send("Performance.enable");
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(o.rate) });
  }
  const antes = await tarea(),
    r = await page.evaluate(juega, {
      ...{ W, H, G: GUION, entre: SEGUNDO / Number(o.dedo) },
    }),
    hilo = (await tarea()) - antes;
  await context.close();
  return resume(r, hilo);
}

const FASES = ["reposo", "apunta", "soltar", "vuelo", "impacto"].concat([
    "asienta",
    "total",
  ]),
  CAMPOS = ["cuadros", "cuadro ms", "cuadro p95", "cuadro máx", "js ms"].concat(
    ["js p95", "js máx", "dibujos/cuadro", "hilo ms"],
  );
// La mediana de las rondas, una fila por momento y página.
export function tabla(paginas, todo) {
  const out = {};
  for (const fase of FASES)
    for (const [k, html] of paginas.entries()) {
      const fila = (out[`${fase} · ${path.basename(html, ".html")}`] = {});
      for (const c of CAMPOS) {
        const v = todo[k].map((r) => r[fase]?.[c]).filter(Number.isFinite);
        fila[c] = v.length ? +mediana(v).toFixed(1) : "";
      }
    }
  return out;
}

// motores: los de Playwright. Devuelve el encabezado y la tabla.
export async function corre(args, motores) {
  const { values: o, positionals } = parseArgs({
      ...{ args, allowPositionals: true, options: OPCIONES },
    }),
    paginas = positionals.length ? positionals : ["Tazos.html"],
    chromium = o.motor === "chromium",
    gpu = o["sin-gpu"]
      ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
      : ["--enable-gpu", "--ignore-gpu-blocklist"],
    browser = await motores[o.motor].launch(
      chromium ? { executablePath: process.env.CHROME, args: gpu } : {},
    ),
    todo = paginas.map(() => []);
  try {
    for (let i = 0; i < Number(o.rondas); i++)
      for (const [k, html] of paginas.entries())
        todo[k].push(await mide(browser, html, o, chromium));
  } finally {
    await browser.close();
  }
  return {
    que:
      `${o.motor} · ${o.pantalla} a ${DPR}x · CPU ${chromium ? o.rate : 1}x · ` +
      `tope ${o.tope} · dedo ${o.dedo}/s · ${o.rondas} rondas` +
      (o["sin-gpu"] ? " · sin GPU" : ""),
    filas: tabla(paginas, todo),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { que, filas } = await corre(
    process.argv.slice(2),
    await import("playwright"),
  );
  console.log(que);
  console.table(filas);
}
