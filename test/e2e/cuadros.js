// Cuánto trabajo hace el juego en cada cuadro (Playwright, Tazos.html): se
// cuenta, no se cronometra, así que da lo mismo en cualquier máquina. Con el
// reloj en la mano de la prueba y WebGL por software, en la pantalla de un
// iPhone y a 30 cuadros, como iOS con el ahorro de batería:
//
// - en reposo no se dibuja ni se pide ningún cuadro;
// - al apuntar, muchos movimientos del dedo son un solo dibujo, sin rehacer
//   la mesa, y la guía ya va en el cuadro siguiente al movimiento;
// - soltar no dibuja de más ni asienta el mundo del tiro en ese instante;
// - en el tiro, un dibujo por cuadro y una sola cara por chapa;
// - el «+1» no vuelve a mandar las chapas ni la mesa.
//
// La mano que enseña a lanzar se anima sin que la mesa dibuje. Y el medidor de
// Ajustes: se abre con cinco toques, convive con «Cómo se lanza», copia y se
// cierra.
//
// node test/e2e/cuadros.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { draw } from "../../src/rng.js";
import { partida } from "../../tools/cuadros.mjs";
import { mesa } from "./canal-mesas.js";

const html = path.resolve(process.env.TAZOS ?? "Tazos.html"),
  W = 393,
  H = 852,
  FPS = 30,
  DEDO = 4; // movimientos por cuadro: 120 por segundo
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({
    viewport: { width: W, height: H },
    ...{ deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  }),
  page = await context.newPage(),
  errors = [];
page.on("pageerror", (e) => errors.push(e.message));

// En fila y con una ya boca abajo: al caer cuenta como volteada, así que hay
// «+1» voltee lo que voltee el tiro.
function volteada() {
  const s = partida();
  s.active.positions = s.active.table.map((_, i) => ({
    p: { x: ((i % 3) - 1) * 2.1, y: 0.091, z: i < 3 ? -1.05 : 1.05 },
    q: i ? { x: 0, y: 0, z: 0, w: 1 } : { x: 1, y: 0, z: 0, w: 0 },
  }));
  return s;
}
await page.addInitScript(
  ({ save, rng, ms }) => {
    if (!localStorage.getItem("tazos.v1"))
      localStorage.setItem("tazos.v1", save);
    const paso = new Function(`return ${rng}`)(),
      caja = { s: 7 };
    Math.random = () => paso(caja);
    window.requestIdleCallback = () => 0;
    const real = {
      now: performance.now.bind(performance),
      raf: requestAnimationFrame.bind(window),
      set: setTimeout.bind(window),
    };
    let t = null,
      id = 1e6,
      cola = [],
      turnos = [];
    performance.now = () => t ?? real.now();
    window.requestAnimationFrame = (fn) =>
      t == null ? real.raf(fn) : (cola.push([++id, fn]), id);
    const cancela = cancelAnimationFrame.bind(window);
    window.cancelAnimationFrame = (n) => {
      cancela(n);
      cola = cola.filter(([k]) => k !== n);
    };
    window.setTimeout = (fn, d = 0, ...a) =>
      t == null
        ? real.set(fn, d, ...a)
        : (turnos.push([++id, t + d, () => fn(...a)]), id);
    const limpia = clearTimeout.bind(window);
    window.clearTimeout = (n) => {
      limpia(n);
      turnos = turnos.filter(([k]) => k !== n);
    };
    const cuenta = (window.cuenta = { mesa: 0, encima: 0, gl: 0 });
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...a) {
      const { canvas } = this;
      if (canvas.className === "over") cuenta.encima++;
      else if (canvas.matches("main > canvas")) cuenta.mesa++;
      return clear.apply(this, a);
    };
    for (const k of ["drawElements", "drawArrays"]) {
      const f = WebGL2RenderingContext.prototype[k];
      WebGL2RenderingContext.prototype[k] = function (...a) {
        cuenta.gl++;
        return f.apply(this, a);
      };
    }
    window.reloj = {
      toma: () => (t = real.now()),
      suelta: () => (t = null),
      cola: () => cola.length,
      // Un cuadro: lo que dibujó. Los turnos vencidos corren antes.
      cuadro() {
        t += ms;
        const antes = { ...cuenta },
          vencen = turnos.filter(([, at]) => at <= t);
        turnos = turnos.filter(([, at]) => at > t);
        for (const [, , fn] of vencen) fn();
        const ahora = cola;
        cola = [];
        for (const [, fn] of ahora) fn(t);
        return Object.fromEntries(
          Object.entries(cuenta).map(([k, v]) => [k, v - antes[k]]),
        );
      },
      corre: (n) => Array.from({ length: n }, () => window.reloj.cuadro()),
    };
  },
  { save: JSON.stringify(volteada()), rng: draw.toString(), ms: 1000 / FPS },
);
await page.goto(pathToFileURL(html).href + "?prueba");
await page.waitForFunction(
  () =>
    !document.querySelector("#boot") &&
    /tu turno/i.test(document.querySelector("#turno").textContent),
  null,
  { timeout: 60000 },
);
// Lo que se baja y se imprime en ratos libres, antes de tomar el reloj.
await page.waitForTimeout(1500);

const r = await page.evaluate(
  ({ W, H, DEDO }) => {
    const { reloj, cuenta } = window,
      cv = document.querySelector("canvas"),
      out = {};
    cv.setPointerCapture = () => {};
    const e = (x, y, timeStamp) => ({
      ...{ clientX: x, clientY: y, timeStamp, pointerId: 1 },
      ...{ isPrimary: true, button: 0 },
    });
    // Lo que hubo mientras corría fn, fuera de un cuadro.
    const suelto = (fn) => {
      const antes = { ...cuenta };
      fn();
      return Object.fromEntries(
        Object.entries(cuenta).map(([k, v]) => [k, v - antes[k]]),
      );
    };
    reloj.toma();
    reloj.corre(30);
    out.reposo = reloj.corre(30);
    out.pedidos = reloj.cola();
    const x = W / 2,
      y = H * 0.74;
    cv.onpointerdown(e(x, y, 0));
    reloj.cuadro();
    out.apunta = [];
    out.mueve = [];
    for (let i = 0; i < 30; i++) {
      out.mueve.push(
        suelto(() => {
          for (let j = 0; j < DEDO; j++)
            cv.onpointermove(e(x + i + j / DEDO, y - 100 - i, i * 33 + j * 8));
        }),
      );
      out.apunta.push(reloj.cuadro());
    }
    for (let i = 1; i <= 6; i++)
      cv.onpointermove(e(x, y - (i * H * 0.19) / 6, 3000 + i * 10));
    out.suelta = suelto(() => cv.onpointerup(e(x, y - H * 0.19, 3065)));
    const turno = () => document.querySelector("#piles").textContent;
    out.tiro = [];
    // Hasta que la mesa responde otra vez: el tiro terminó.
    const vuelos = () => document.querySelectorAll(".fly").length;
    for (let i = 0; i < 400 && !vuelos(); i++) out.tiro.push(reloj.cuadro());
    out.festejo = reloj.corre(10);
    out.piezas = 6;
    out.turno = turno();
    reloj.suelta();
    return out;
  },
  { W, H, DEDO },
);
const total = (v, k) => v.reduce((a, c) => a + c[k], 0),
  max = (v, k) => Math.max(...v.map((c) => c[k]));
console.log("reposo:", total(r.reposo, "encima"), "dibujos");
console.log("apuntando, por cuadro:", r.apunta.at(-1));
console.log("tiro:", r.tiro.length, "cuadros; GL máx", max(r.tiro, "gl"));
console.log("festejo, por cuadro:", r.festejo.at(-1));

for (const k of ["mesa", "encima", "gl"])
  assert.equal(total(r.reposo, k), 0, "en reposo no se dibuja: " + k);
assert.equal(r.pedidos, 0, "en reposo no se piden cuadros");
assert.equal(total(r.mueve, "encima"), 0, "mover el dedo no dibuja solo");
for (const c of r.apunta) {
  assert.equal(c.encima, 1, "un dibujo por cuadro, en el siguiente");
  assert.equal(c.mesa, 0, "la mesa quieta no se rehace al apuntar");
}
// Por chapa: el contorno, el canto y la cara que se ve; las dos, de perfil.
const CHAPA = 3,
  PERFIL = 1,
  enJuego = r.piezas + 1;
assert.ok(max(r.apunta, "gl") <= enJuego * CHAPA + PERFIL);
assert.equal(r.suelta.encima, 0, "soltar no dibuja un cuadro que no se ve");
assert.ok(r.tiro.length > 20, "el tiro se vio");
assert.equal(max(r.tiro, "encima"), 1, "un dibujo por cuadro en el tiro");
assert.ok(max(r.tiro, "gl") <= enJuego * CHAPA + 3 * PERFIL);
assert.ok(max(r.festejo, "encima") >= 1, "el «+1» sí se anima");
assert.ok(max(r.festejo, "encima") <= 1);
assert.equal(total(r.festejo.slice(2), "mesa"), 0, "la mesa ya estaba");
assert.equal(total(r.festejo.slice(2), "gl"), 0, "las chapas ya estaban");

// ── La mano que enseña ────────────────────────────────────────────────────
// Es CSS: se anima sobre una mesa quieta, que no dibuja ni un cuadro.
const seMueve = (donde) =>
  page.evaluate(async (donde) => {
    const vivas = () =>
        document
          .querySelector(donde)
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === "running"),
      t0 = vivas().map((a) => a.currentTime);
    await new Promise((ok) => setTimeout(ok, 300));
    return t0.length > 0 && vivas().some((a, i) => a.currentTime > t0[i]);
  }, donde);
await page.evaluate(() => localStorage.setItem("tazos.v1", "{}"));
await page.goto(pathToFileURL(html).href + "?prueba#practica");
await page.reload();
// `ms`: cuánto se vigila la mesa mientras la mano se mueve.
const sinDibujar = async (que, ms) => {
  await page.locator("#mano.tiro:not([hidden])").waitFor();
  await page.waitForTimeout(1500);
  const quieta = await page.evaluate(() => ({ ...window.cuenta }));
  assert.ok(await seMueve("#mano"), que + " se anima");
  await page.waitForTimeout(ms);
  assert.deepEqual(
    await page.evaluate(() => ({ ...window.cuenta })),
    quieta,
    que + ": la mesa no dibuja por ella",
  );
};
await sinDibujar("la mano", 0);
// Con dos torres va inclinada: un ciclo entero, de la mano a la palomita.
const CICLO = 3500,
  dos = mesa("mugre");
Object.assign(dos, { coach: 0, warmed: false, ayuda: { canto: 0 } });
await page.evaluate(
  (s) => localStorage.setItem("tazos.v1", s),
  JSON.stringify(dos),
);
await page.goto(pathToFileURL(html).href + "?prueba");
await sinDibujar("la mano inclinada", CICLO);
assert.ok(
  await page.evaluate(
    () =>
      Math.abs(
        parseFloat(
          document.querySelector("#mano").style.getPropertyValue("--lado"),
        ),
      ) > 20,
  ),
  "va de lado, hacia una torre",
);
console.log("la mano, derecha e inclinada: 0 dibujos");
await page.evaluate(() => localStorage.setItem("tazos.v1", "{}"));
await page.goto(pathToFileURL(html).href + "?prueba#practica");
await page.reload();
await page.locator("#mano:not([hidden])").waitFor();

// ── El medidor ────────────────────────────────────────────────────────────
await page.locator("#home").tap();
await page.locator(".gear").tap();
await page.evaluate(() => {
  window.copiado = null;
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async (t) => (window.copiado = t) },
  });
});
const titulo = page.locator("section h1");
assert.equal(await titulo.textContent(), "Ajustes");
const toca = async (n) => {
  for (let i = 0; i < n; i++) await titulo.tap();
};
await toca(4);
assert.equal(await page.locator("#medidor").count(), 0, "cuatro no bastan");
await toca(1);
await page.getByText(/fps · tope/).waitFor();
const caja = await page.locator("#medidor").boundingBox();
assert.ok(caja.x >= 0 && caja.x + caja.width <= W && caja.y + caja.height <= H);
if (process.env.FOTO) await page.screenshot({ path: process.env.FOTO });
// Con el medidor abierto, «Cómo se lanza» entra, anima y regresa.
await page.getByText("Cómo se lanza").tap();
await page.locator(".ensayo .mano").waitFor();
assert.ok(await seMueve(".ensayo"), "la demostración se anima");
await page.getByText("Volver", { exact: true }).tap();
assert.equal(await titulo.textContent(), "Ajustes");
assert.equal(await page.locator("#medidor").count(), 1);
await page.getByText("Copiar informe").tap();
await page.getByText("Copiado").waitFor();
const texto = await page.evaluate(() => window.copiado);
for (const parte of [
  ...["informe de rendimiento", "Tope en reposo", "Pantalla: 393x852 a 3x"],
  ...["Lienzo: 786x1704", "WebGL: sí", "[reposo]", "Los peores cuadros"],
])
  assert.ok(texto.includes(parte), parte + "\n" + texto);
await page.getByText("Cerrar").tap();
assert.equal(await page.locator("#medidor").count(), 0);
assert.deepEqual(errors, []);
await browser.close();
console.log("✔ trabajo por cuadro y medidor");
