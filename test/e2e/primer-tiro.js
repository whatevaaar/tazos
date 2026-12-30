// El primer tiro de la partida no repite (ADR 0009), en el juego de verdad
// (Playwright, Tazos.html): voltear al abrir deja lo volteado y pasa el
// turno, y se dice; el siguiente tiro que voltea sí repite; recargar en pleno
// primer tiro da lo mismo; y una partida guardada antes de la regla sigue
// repitiendo desde el primero.
//
// El gesto es fijo (la hora de los eventos fija la fuerza) y Math.random
// vale siempre un cuarto de vuelta: el pulso no se mueve.
//
// node test/e2e/primer-tiro.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fresh } from "../../src/collection.js";
import { offer } from "../../src/modes/calle/apuesta.js";
import { round } from "../../src/match/rules.js";
import { migrate } from "../../src/save.js";
import { seeded } from "../../src/rng.js";
import { mesa } from "./canal-mesas.js";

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
const STILL = 0.25;

function street({ duo, old } = {}) {
  const s = {
      ...migrate(fresh(seeded(1)), seeded(1)),
      warmed: true,
      coach: 9,
      foe: "lola",
    },
    mine = s.bag.slice(1, 4);
  s.active = round(mine, offer(s, mine, s.foe), false, 0);
  if (duo) s.active.duo = duo;
  else s.active.rival = s.foe;
  if (old) delete s.active.opening;
  return s;
}
async function open(save) {
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    }),
    page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    ({ save, still }) => {
      if (!localStorage.getItem("tazos.v1"))
        localStorage.setItem("tazos.v1", save);
      Math.random = () => still;
      window.pulsos = [];
      navigator.vibrate = (p) => (window.pulsos.push(p), true);
    },
    { save: JSON.stringify(save), still: STILL },
  );
  await page.goto(url);
  await page.waitForSelector("#boot", { state: "detached", timeout: 60000 });
  const session = await context.newCDPSession(page);
  let clock = 1_800_000_000;
  const text = (q) => page.locator(q).textContent(),
    until = (q, re) =>
      page.waitForFunction(
        ([q, re]) => new RegExp(re).test(document.querySelector(q).textContent),
        [q, re.source],
        { timeout: 30000 },
      );
  return {
    context,
    page,
    errors,
    text,
    until,
    // Sin los avisos de parar (0).
    pulses: () => page.evaluate(() => window.pulsos.filter(Array.isArray)),
    read: () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")).active),
    // Del borde cercano, a medio canto y a fuerza media: voltea dos de la torre.
    async flip() {
      const touch = (type, y, dt) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x: 195, y }],
          timestamp: clock + dt,
        });
      await touch("touchStart", 642, 0);
      for (let i = 1; i <= 5; i++)
        await touch("touchMove", 642 - 22 * i, 0.034 * i);
      await touch("touchEnd", 0, 0.172);
      clock += 60;
    },
  };
}
const failed = [];
async function test(name, save, body) {
  const t = await open(save),
    t0 = Date.now();
  try {
    await body(t);
    assert.deepEqual(t.errors, []);
    console.log(`✔ ${name} (${Date.now() - t0} ms)`);
  } catch (e) {
    failed.push(name);
    console.log(`✖ ${name}\n  ${e.message.split("\n").join("\n  ")}`);
  } finally {
    await t.context.close();
  }
}

try {
  await test(
    "la calle: volteas al abrir y le toca a Lola",
    street(),
    async (t) => {
      await t.until("#turno", /Tu turno/);
      await t.flip();
      await t.until("p", /^El primer tiro no repite · \+\d$/);
      // Agarra, suelta, golpea, cae tu lanzador y captura: un pulso cada uno.
      const pulses = await t.pulses(),
        [, , hit, land] = pulses;
      console.log("  pulsos " + JSON.stringify(pulses));
      assert.equal(pulses.length, 5, "nada más vibra en el tiro");
      assert.equal(land.length, 1);
      assert.ok(
        land[0] >= 12 && land[0] < hit[0],
        "cae, más suave que el golpe",
      );
      assert.equal(await t.text("#turno"), "Su turno");
      const m = await t.read();
      assert.equal(m.turn, 1);
      assert.ok(m.won[0].length > 0, "lo que volteaste es tuyo");
      assert.equal("opening" in m, false);
    },
  );
  await test(
    "recargar en pleno primer tiro: el turno pasa igual",
    street(),
    async (t) => {
      await t.until("#turno", /Tu turno/);
      await t.flip();
      await t.page.waitForFunction(
        () => JSON.parse(localStorage.getItem("tazos.v1")).active.pending,
      );
      assert.equal((await t.read()).opening, true, "todavía es el primero");
      await t.page.reload();
      await t.page.waitForFunction(
        () => !JSON.parse(localStorage.getItem("tazos.v1")).active.pending,
        null,
        { timeout: 30000 },
      );
      const m = await t.read();
      if (m.turn === 1) assert.deepEqual(await t.pulses(), [], "no vibra");
      assert.equal(m.won[0].length > 0, true);
      assert.equal(m.won[1].length > 0 || m.turn === 1, true);
      assert.equal("opening" in m, false);
    },
  );
  await test(
    "la reta: se dice a quién le toca, y el segundo sí repite",
    street({ duo: ["Ana", "Beto"] }),
    async (t) => {
      await t.until("#turno", /Tira Ana/);
      await t.flip();
      await t.until("p", /^El primer tiro no repite · \+\d · Le toca a Beto/);
      assert.equal(await t.text("#turno"), "Tira Beto");
      await t.flip();
      await t.until("p", /^Beto repite · \+\d/);
      assert.equal(await t.text("#turno"), "Tira Beto");
    },
  );
  await test(
    "guardada antes de la regla: repites",
    street({ old: true }),
    async (t) => {
      await t.until("#turno", /Tu turno/);
      await t.flip();
      await t.until("p", /^Vuelves a tirar · \+\d/);
      assert.equal(await t.text("#turno"), "Tu turno");
    },
  );
  await test(
    "Canal 99: el turno pasa sin tiro extra",
    mesa("rocco", { opening: true, down: [0, 1] }),
    async (t) => {
      await t.until("#turno", /Tu turno/);
      await t.flip();
      await t.page.waitForFunction(
        () => !JSON.parse(localStorage.getItem("tazos.v1")).active.opening,
        null,
        { timeout: 30000 },
      );
      const m = await t.read();
      assert.deepEqual(m.fmt.shots, [1, 0]);
      assert.equal(m.turn, 1);
      assert.equal(m.fmt.free, false);
    },
  );
} finally {
  await browser.close();
  server.close();
}
if (failed.length) {
  console.error(`${failed.length} casos fallaron`);
  process.exitCode = 1;
}
