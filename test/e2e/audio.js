// Regresión del audio que se apagaba (#162) en el juego real (Playwright,
// Tazos.html). test/effects.test.js prueba effects.js con un AudioContext
// falso; aquí es el de Chromium, envuelto para registrar cada contexto, cada
// resume() y cada sonido que arranca (con el estado de su contexto).
//
// 1. El primer toque en un menú (no un tiro) crea el audio y lo pone a sonar.
// 2. A mitad de partida el contexto se suspende o queda «interrupted» (iOS:
//    una llamada, el bloqueo): el siguiente toque en cualquier parte lo
//    reanuda, cada vez, y el tiro siguiente suena.
// 3. Ocultar y volver a la página (visibilitychange, pageshow de bfcache) lo
//    reanuda sin esperar un toque.
// 4. Un contexto cerrado se reemplaza en el siguiente toque y se sigue oyendo.
// 5. Dormido no se agenda nada: la jugada del rival no suena de golpe al
//    despertar.
// 6. Recargar a mitad de tiro (replay) no deja la sesión muda.
// 7. El ajuste Sonido no/sí se respeta, también tras recargar.
//
// Cada caso abre su propia página y se reporta aparte; al final falla si
// alguno falló. node test/e2e/audio.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { episode } from "../../src/modes/canal99/encounters.js";
import { fresh } from "../../src/collection.js";
import { draw } from "../../src/rng.js";

// Por HTTP, no por file:// (ver caracterizacion.js): la recarga a mitad de
// tiro necesita el localStorage. 127.0.0.1: sin service worker.
const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const t0 = Date.now();

// Antes de cualquier script de la página: el guardado inicial, Math.random
// con semilla, el registro de escrituras de tazos.v1 y el AudioContext espía.
// window.__audio: los contextos creados (ctxs), cada resume() y cada fuente
// que arranca (starts: contexto, su estado y ms desde su último resume()).
// Chromium headless no aplica la política de autoplay; el espía la imita como
// un teléfono: sin un gesto del jugador (un evento isTrusted; no
// navigator.userActivation, que page.evaluate enciende) el contexto nace
// suspendido y resume() no lo arranca. ctx.force("interrupted") simula a
// iOS: lo suspende de verdad (el reloj se detiene) y reporta ese estado
// hasta el siguiente resume(). document.hidden: window.__hidden.
function prime({ save, seed, rng }) {
  if (localStorage.getItem("tazos.v1") == null)
    localStorage.setItem("tazos.v1", save);
  const step = new Function(`return ${rng}`)(),
    box = { s: seed };
  Math.random = () => step(box);
  window.__writes = [];
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "tazos.v1") window.__writes.push(String(v));
    return set.call(this, k, v);
  };
  const A = (window.__audio = { ctxs: [], resumes: [], starts: [] });
  let touched = false;
  for (const type of ["pointerdown", "pointerup", "touchend", "keydown"])
    addEventListener(type, (e) => (touched ||= e.isTrusted), true);
  const Native = window.AudioContext;
  window.AudioContext = class extends Native {
    constructor(...a) {
      super(...a);
      this.id = A.ctxs.push(this);
      this.forced = null;
      this.wokeAt = -Infinity;
      if (!touched) this.force("suspended");
    }
    get state() {
      return this.forced ?? super.state;
    }
    force(state) {
      this.forced = state;
      return super.suspend();
    }
    resume() {
      A.resumes.push({ id: this.id, from: this.state });
      this.wokeAt = performance.now();
      // Sin gesto todavía: la promesa queda pendiente, como en Chrome.
      if (!touched) return new Promise(() => {});
      this.forced = null;
      return super.resume();
    }
  };
  for (const Node of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
    const start = Node.prototype.start;
    Node.prototype.start = function (...a) {
      const c = this.context;
      if (c instanceof window.AudioContext)
        A.starts.push({
          id: c.id,
          state: c.state,
          since: Math.min(performance.now() - c.wokeAt, 1e9), // JSON: sin Infinity
        });
      return start.apply(this, a);
    };
  }
  Object.defineProperty(Document.prototype, "hidden", {
    get: () => !!window.__hidden,
  });
  Object.defineProperty(Document.prototype, "visibilityState", {
    get: () => (window.__hidden ? "hidden" : "visible"),
  });
}

// Pancho en Canal 99, tu turno, nueve tazos en la mesa (como el caso de la
// recarga en caracterizacion.js): el juego abre directo en la mesa.
function pancho() {
  const tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 },
    s = fresh(() => 0.3),
    m = episode(tour);
  m.turn = 0;
  s.coach = 3;
  (s.progress ??= {}).canal99 = {
    v: 1,
    tours: 1,
    wins: 0,
    found: [],
    tour,
    prize: null,
  };
  s.active = m;
  return s;
}
const veteran = () => ({ ...fresh(() => 0.3), warmed: true, coach: 9 });

async function open(save) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, {
    save: JSON.stringify(save),
    seed: 7,
    rng: draw.toString(),
  });
  const session = await context.newCDPSession(page);
  let at = 1_800_000_000;
  const touch = (type, x, y, dt) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      timestamp: at + dt,
    });
  const audio = () =>
    page.evaluate(() => ({
      resumes: window.__audio.resumes,
      starts: window.__audio.starts,
    }));
  const audioOf = () =>
    page.evaluate(() => ({
      made: window.__audio.ctxs.length,
      resumes: window.__audio.resumes.length,
      starts: window.__audio.starts.length,
      state: window.__audio.ctxs.at(-1)?.state ?? null,
    }));
  const turn = () =>
    page.waitForFunction(
      () =>
        /Tu turno/i.test(document.querySelector("#turno").textContent) &&
        !JSON.parse(localStorage.getItem("tazos.v1")).active?.pending,
      null,
      { timeout: 30000 },
    );
  // El tiro fijo de caracterizacion.js, hacia la pila. Espera a que salga
  // (se guarda pendiente) y, salvo en pleno vuelo, a que caiga (la primera
  // escritura sin él).
  async function shoot({ land = true } = {}) {
    await turn();
    const n = await page.evaluate(() => window.__writes.length);
    await touch("touchStart", 195, 625, 0);
    await touch("touchMove", 200, 520, 0.01);
    await touch("touchEnd", 0, 0, 0.02);
    at += 60;
    await page.waitForFunction(
      ([n, land]) => {
        const w = window.__writes.slice(n).map((s) => JSON.parse(s).active);
        const i = w.findIndex((a) => a?.pending);
        return i >= 0 && (!land || w.slice(i + 1).some((a) => !a?.pending));
      },
      [n, land],
      { timeout: 30000 },
    );
  }
  // Un toque que no es tiro: la mitad de arriba de la mesa (girar la vista,
  // o apurar al rival) o el letrero del turno.
  const tap = (where = "mesa") =>
    where === "mesa"
      ? page.touchscreen.tap(195, 200)
      : page.locator("#turno").tap({ force: true });
  const running = (why = "el audio no está corriendo") =>
    page
      .waitForFunction(
        () => window.__audio.ctxs.at(-1)?.state === "running",
        null,
        { timeout: 3000 },
      )
      .catch(() => {
        throw new Error(why);
      });
  await page.goto(url);
  return {
    context,
    page,
    errors,
    audio,
    audioOf,
    turn,
    shoot,
    tap,
    running,
  };
}

// Sonidos que arrancaron después de `from` (un índice de starts), todos en
// el contexto vivo y corriendo.
function heard(a, from, id) {
  const s = a.starts.slice(from);
  assert.ok(s.length > 0, "algo sonó");
  for (const x of s) {
    assert.equal(x.id, id, "en el contexto vivo");
    assert.equal(x.state, "running", "con el contexto corriendo");
  }
}
// Nada se agendó con el contexto dormido, salvo en el segundo que sigue a un
// resume() (el primer sonido de la sesión, ver live() en src/fx/effects.js).
function nothingAsleep(a) {
  const asleep = a.starts.filter((x) => x.state !== "running");
  for (const x of asleep)
    assert.ok(
      x.since < 1000,
      `un sonido se agendó con el contexto «${x.state}» (sonaría al despertar)`,
    );
}

const cases = [];
const it = (name, run) => cases.push({ name, run });

it("el primer toque en un menú despierta el audio", async () => {
  const p = await open(veteran());
  await p.page.locator(".dock").waitFor({ timeout: 30000 });
  assert.notEqual(
    (await p.audioOf()).state,
    "running",
    "mudo antes de un gesto",
  );
  await p.page.getByText("Jugar", { exact: true }).tap();
  await p.running("tocar Jugar no despertó el audio");
  nothingAsleep(await p.audio());
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

it("suspendido o «interrupted» a mitad de partida: cada toque lo reanuda", async () => {
  const p = await open(pancho());
  // El primer tiro crea el audio (también antes del arreglo).
  await p.shoot();
  await p.running();
  const steps = [
    ["interrupted", "mesa"],
    ["suspended", "turno"],
    ["interrupted", "turno"],
    ["suspended", "mesa"],
  ];
  for (const [state, where] of steps) {
    await p.page.evaluate((s) => window.__audio.ctxs.at(-1).force(s), state);
    assert.equal((await p.audioOf()).state, state);
    const before = (await p.audioOf()).resumes;
    await p.tap(where);
    await p.running(`«${state}»: un toque en ${where} no lo reanudó`);
    assert.ok((await p.audioOf()).resumes > before, "pidió resume()");
  }
  const { starts } = await p.audioOf();
  await p.shoot();
  heard(await p.audio(), starts, 1);
  assert.equal((await p.audioOf()).made, 1, "el mismo contexto");
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

it("ocultar y volver a la página lo reanuda (visibilitychange y pageshow)", async () => {
  const p = await open(pancho());
  // El primer tiro crea el audio (también antes del arreglo).
  await p.shoot();
  await p.running();
  // La pestaña se va al fondo: el navegador suspende el audio.
  await p.page.evaluate(async () => {
    await window.__audio.ctxs[0].suspend();
    window.__hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  assert.equal((await p.audioOf()).state, "suspended");
  await p.page.evaluate(() => {
    window.__hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.running("volver a la pestaña no lo reanudó");
  // Vuelve del bfcache (iOS al regresar a la app).
  await p.page.evaluate(async () => {
    await window.__audio.ctxs[0].force("interrupted");
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await p.running("pageshow (bfcache) no lo reanudó");
  const { starts } = await p.audioOf();
  await p.shoot();
  heard(await p.audio(), starts, 1);
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

it("un contexto cerrado se reemplaza en el siguiente toque", async () => {
  const p = await open(pancho());
  // El primer tiro crea el audio (también antes del arreglo).
  await p.shoot();
  await p.running();
  await p.page.evaluate(() => window.__audio.ctxs[0].close());
  assert.equal((await p.audioOf()).state, "closed");
  await p.tap();
  await p.running("el toque no reemplazó el contexto cerrado");
  assert.equal((await p.audioOf()).made, 2, "uno nuevo");
  const { starts } = await p.audioOf();
  await p.shoot();
  heard(await p.audio(), starts, 2);
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

it("dormido no se acumulan sonidos para el despertar", async () => {
  const p = await open(pancho());
  // Tiros hasta que le toque al rival; su jugada pasa con el audio dormido
  // y sin un gesto (que despertaría el contexto).
  for (;;) {
    await p.shoot();
    if (
      await p.page.evaluate(() =>
        /Su turno/i.test(document.querySelector("#turno").textContent),
      )
    )
      break;
  }
  await p.page.evaluate(() => window.__audio.ctxs[0].force("interrupted"));
  const { starts } = await p.audioOf(),
    writes = await p.page.evaluate(() => window.__writes.length);
  await p.turn();
  assert.ok(
    await p.page.evaluate(
      (n) =>
        window.__writes.slice(n).some((w) => JSON.parse(w).active?.pending),
      writes,
    ),
    "el rival tiró",
  );
  const a = await p.audio();
  nothingAsleep({ starts: a.starts.slice(starts) });
  // Despierta con el siguiente toque y el tiro siguiente suena.
  await p.tap();
  await p.running("el toque no lo despertó");
  const woke = (await p.audioOf()).starts;
  await p.shoot();
  heard(await p.audio(), woke, 1);
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

it("recargar a mitad de tiro no deja la sesión muda", async () => {
  const p = await open(pancho());
  // El tiro sale y se recarga en pleno vuelo: replay() lo resuelve en
  // silencio (quiet) al volver.
  await p.shoot({ land: false });
  await p.page.reload();
  await p.page.waitForFunction(() => window.__writes[0], null, {
    timeout: 30000,
  });
  nothingAsleep(await p.audio());
  // El primer toque (no un tiro) trae el sonido; la jugada siguiente suena.
  await p.tap("turno");
  await p.running("tras recargar, un toque no despertó el audio");
  const woke = (await p.audioOf()).starts;
  const rival = await p.page.evaluate(() =>
    /Su turno/i.test(document.querySelector("#turno").textContent),
  );
  if (rival) await p.turn();
  else await p.shoot();
  heard(await p.audio(), woke, 1);
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

it("Sonido no/sí se respeta, también tras recargar", async () => {
  const p = await open(pancho());
  const read = () =>
    p.page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  await p.turn();
  await p.shoot();
  await p.running();
  await p.page.locator("#home").tap();
  await p.page.getByText("Sonido: sí").tap();
  assert.equal((await read()).quiet, true);
  await p.page.getByText("Continuar", { exact: true }).tap();
  let before = await p.audioOf();
  await p.tap();
  await p.shoot();
  let now = await p.audioOf();
  assert.equal(now.starts, before.starts, "apagado no suena");
  assert.equal(now.resumes, before.resumes, "apagado no lo despierta");
  // Tras recargar sigue apagado: ni los toques ni los tiros lo despiertan.
  await p.page.reload();
  await p.turn();
  before = await p.audioOf();
  await p.tap();
  await p.shoot();
  now = await p.audioOf();
  assert.equal(now.starts, 0, "apagado no suena");
  assert.equal(now.resumes, before.resumes, "apagado no lo despierta");
  assert.notEqual(now.state, "running");
  // Prenderlo en la pausa lo despierta ahí mismo y se vuelve a oír.
  await p.page.locator("#home").tap();
  await p.page.getByText("Sonido: no").tap();
  assert.equal((await read()).quiet, false);
  await p.running("prender el sonido no lo despertó");
  await p.page.getByText("Continuar", { exact: true }).tap();
  before = await p.audioOf();
  await p.shoot();
  heard(await p.audio(), before.starts, 1);
  assert.deepEqual(p.errors, []);
  await p.context.close();
});

const failed = [];
try {
  for (const { name, run } of cases) {
    try {
      await run();
      console.log(`✔ ${name} (${Date.now() - t0} ms)`);
    } catch (e) {
      failed.push(name);
      console.log(`✘ ${name}\n  ${e.message.split("\n")[0]}`);
    }
  }
} finally {
  await browser.close();
  server.close();
}
if (failed.length) {
  console.error(`${failed.length} de ${cases.length} casos fallaron`);
  process.exit(1);
}
