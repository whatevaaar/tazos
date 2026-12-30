// Refactor F1 · caracterización en el navegador (Playwright, Tazos.html).
//
// Independiente de mobile.js: cada caso abre su propia página con un
// guardado conocido y espera condiciones (escrituras al storage, el cartel
// de turno), nunca un tiempo fijo.
//
// 1. Arranque con cada fixture de fixtures/saves/ (el lado del navegador de
//    saves.test.js): desde F4 todos arrancan, con el original respaldado; la
//    colección de los históricos carga y el del futuro no se pisa.
// 2. Recargar a mitad de tiro: el tiro pendiente se guarda antes de soltarlo
//    y, al recargar en pleno vuelo, replay() lo resuelve igual que sin
//    recargar (mismas posiciones, capturas y turno, bit a bit).
// 3. Regresión del flake de mobile.js («reading 'translation'»).
//
// node test/e2e/caracterizacion.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { episode } from "../../src/modes/canal99/encounters.js";
import { fresh } from "../../src/collection.js";
import { draw } from "../../src/rng.js";
import { BACKUP, WARN } from "../../src/save.js";

// Tazos.html por HTTP, no por file://: en Linux, Chromium a veces abre con
// el localStorage vacío al recargar una página file:// (una página de tres
// líneas lo pierde ~1 de cada 15 veces en CI; por HTTP, nunca). Eso, no el
// juego, hacía fallar la recarga a mitad de tiro. 127.0.0.1 y no localhost:
// sin service worker, como antes (el juego solo lo registra en localhost).
const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html`;
const fixtures = new URL("../fixtures/saves/", import.meta.url);
const raw = (name) => fs.readFileSync(new URL(name, fixtures), "utf8");

// Antes de cualquier script de la página: el guardado inicial (solo si el
// storage está vacío: cada caso abre un contexto nuevo, y al recargar ya
// hay guardado), Math.random con semilla y un registro de cada escritura
// de tazos.v1.
function prime({ save, seed, rng }) {
  window.__primed = localStorage.getItem("tazos.v1") == null;
  if (window.__primed) localStorage.setItem("tazos.v1", save);
  // draw de rng.js, como texto: el init script no puede importar.
  const step = new Function(`return ${rng}`)(),
    box = { s: seed };
  Math.random = () => step(box);
  window.__writes = [];
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "tazos.v1") window.__writes.push(String(v));
    return set.call(this, k, v);
  };
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
async function open(save, seed = 7) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, { save, seed, rng: draw.toString() });
  return { context, page, errors };
}
const stored = (page) => page.evaluate(() => localStorage.getItem("tazos.v1"));
const t0 = Date.now();
const done = (name) => console.log(`✔ ${name} (${Date.now() - t0} ms)`);

try {
  // ── 1. Arranque con cada fixture ────────────────────────────────────────
  // Todos arrancan sin errores (F4). migrada: la colección del guardado
  // carga, sube a v6 y se escribe al arrancar, con el original respaldado.
  // reparada / corrupto: arranca con aviso y el original respaldado.
  // futura: arranca con aviso, en memoria, sin escribir nunca el guardado.
  const EXPECT = {
    "actual-fase73.json": "migrada",
    "campos-de-mas.json": "migrada",
    "campos-de-menos.json": "migrada",
    "v1-fase6.json": "migrada",
    "v2-antes-album.json": "migrada",
    "v2-fase12-tres-rivales.json": "migrada",
    "v2-fase7-un-rival.json": "migrada",
    "v2-tito-sin-plan.json": "migrada",
    "v3-m5-maestrias.json": "migrada",
    // M8f: un programa a medias de cada show, en v4 (saves.test.js).
    "v4-a-medias-chicas.json": "migrada",
    "v4-a-medias-gallo.json": "migrada",
    "v4-a-medias-mandibula.json": "migrada",
    "v4-a-medias-mugre.json": "migrada",
    "v4-a-medias-pancho.json": "migrada",
    "v4-a-medias-profesor.json": "migrada",
    "v4-a-medias-rocco.json": "migrada",
    "v4-a-medias-tito-manga-1.json": "migrada",
    "v4-a-medias-tito-manga-2.json": "migrada",
    "v4-a-medias-tito-manga-3.json": "migrada",
    "sin-bag.json": "reparada",
    "corrupto.txt": "corrupto",
    // M11: v5 (M8f), con state.canal todavía fuera de su slot.
    "v5-m8f-salir-y-seguir.json": "migrada",
    "v5-m8f-tito.json": "migrada",
    // Los cupos por rival y Rebe: v6 de antes, con una de a devis a medias.
    "v6-antes-de-los-cupos.json": "migrada",
    "version-futura.json": "futura",
  };
  const WARNING = {
    reparada: WARN.reparado,
    corrupto: WARN.corrupto,
    futura: WARN.futura,
  };
  assert.deepEqual(Object.keys(EXPECT).sort(), fs.readdirSync(fixtures).sort());
  const saved = (page) =>
    page.evaluate((prefix) => {
      const keys = Object.keys(localStorage).filter((k) =>
        k.startsWith(prefix),
      );
      return keys.map((k) => localStorage.getItem(k));
    }, BACKUP);
  for (const [name, expect] of Object.entries(EXPECT)) {
    const save = raw(name),
      { context, page, errors } = await open(save);
    await page.goto(url);
    await page.waitForSelector("#boot", { state: "detached" });
    assert.deepEqual(errors, [], name);
    // Un error al armar la mesa no llega a pageerror: game.js lo dice aquí.
    const roto = page.getByText("No se pudo cargar el juego");
    assert.equal(await roto.count(), 0, name + ": arranca");
    assert.deepEqual(
      await saved(page),
      [save],
      name + ": respaldo del original",
    );
    if (expect === "futura") {
      await page.getByText(WARNING.futura).waitFor();
      assert.equal(await page.evaluate(() => window.__writes.length), 0);
      assert.equal(await stored(page), save, "nunca se pisa");
    } else if (expect === "migrada") {
      const before = JSON.parse(save),
        after = JSON.parse(await stored(page));
      assert.equal(after.version, 6, name);
      assert.deepEqual(after.bag, before.bag, name + ": la colección sigue");
      if (before.canal)
        assert.deepEqual(
          after.progress.canal99.found,
          before.canal.found,
          name,
        );
      if (name === "v2-tito-sin-plan.json")
        assert.equal(after.active.mods.tito.plan.length, 3);
      if (name === "v1-fase6.json")
        // La partida v1 a medias se retoma sobre la mesa.
        await page.waitForSelector("footer[hidden]", { state: "attached" });
    } else {
      await page.getByText(WARNING[expect]).waitFor();
      assert.equal(JSON.parse(await stored(page)).version, 6, name);
    }
    await context.close();
  }
  done(`arranque con los ${Object.keys(EXPECT).length} fixtures de guardado`);

  // ── 2. Recargar a mitad de tiro ─────────────────────────────────────────
  // Pancho, tu turno, la pila completa. El tiro está fijado: la hora de los
  // eventos fija el gesto y Math.random con semilla fija el pulso.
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
  const start = JSON.stringify(s);
  async function shoot(page) {
    await page.goto(url);
    await page.waitForFunction(
      () => /Tu turno/i.test(document.querySelector("#turno").textContent),
      null,
      { timeout: 20000 },
    );
    const session = await page.context().newCDPSession(page),
      at = 1_800_000_000,
      touch = (type, x, y, dt) =>
        session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x, y }],
          timestamp: at + dt,
        });
    await touch("touchStart", 195, 625, 0);
    await touch("touchMove", 200, 520, 0.01);
    await touch("touchEnd", 0, 0, 0.02);
    // El tiro se guarda antes de soltarlo: la primera escritura con pending.
    await page.waitForFunction(() =>
      window.__writes.some((w) => JSON.parse(w).active?.pending),
    );
  }
  // La primera escritura con el tiro ya resuelto.
  const resolved = (page) =>
    page
      .waitForFunction(
        () => {
          const i = window.__writes.findIndex(
              (w) => JSON.parse(w).active?.pending,
            ),
            after = window.__writes
              .slice(i + 1)
              .find((w) => !JSON.parse(w).active?.pending);
          return i >= 0 && after;
        },
        null,
        { timeout: 30000 },
      )
      .then((h) => h.jsonValue())
      .then(JSON.parse);
  const pendingOf = (page) =>
    page.evaluate(() =>
      JSON.parse(window.__writes.find((w) => JSON.parse(w).active?.pending)),
    );

  // a) Sin recargar: el tiro corre en vivo, cuadro a cuadro.
  const live = await open(start);
  await shoot(live.page);
  const livePending = await pendingOf(live.page),
    liveResult = await resolved(live.page);
  assert.deepEqual(live.errors, []);
  await live.context.close();

  // b) Recargando en pleno vuelo: el guardado ya tiene el tiro y, al volver,
  //    replay() lo resuelve sin animación.
  const reload = await open(start);
  await shoot(reload.page);
  const reloadPending = await pendingOf(reload.page);
  const inFlight = await reload.page.evaluate(
    () =>
      window.__writes.filter((w) => JSON.parse(w).active?.pending).length ===
        1 && !!JSON.parse(localStorage.getItem("tazos.v1")).active.pending,
  );
  assert.ok(inFlight, "se recarga con el tiro todavía en el aire");
  await reload.page.reload();
  // Tras recargar, __writes vuelve a empezar: la primera escritura ya es la
  // del tiro resuelto.
  const afterReload = await reload.page
    .waitForFunction(() => window.__writes[0], null, { timeout: 30000 })
    .then((h) => h.jsonValue())
    .then(JSON.parse);
  assert.deepEqual(reload.errors, []);
  assert.equal(
    await reload.page.evaluate(() => window.__primed),
    false,
    "la recarga abre el guardado con el tiro pendiente, no el inicial",
  );
  await reload.context.close();

  assert.deepEqual(
    reloadPending.active.pending,
    livePending.active.pending,
    "el mismo tiro en las dos corridas",
  );
  assert.ok(!afterReload.active || !afterReload.active.pending);
  // No se deshizo: la mesa ya no es la de antes del tiro.
  assert.notDeepEqual(
    afterReload.active.positions,
    reloadPending.active.positions,
  );
  for (const k of ["table", "won", "turn", "positions", "fmt", "mods"])
    assert.deepEqual(
      afterReload.active[k],
      liveResult.active[k],
      `recargar en pleno vuelo da el mismo ${k} que no recargar`,
    );
  console.log(
    `  tiro: ${liveResult.active.won[0].length} tuyos, ` +
      `${liveResult.active.table.length} en la mesa, turno ${liveResult.active.turn}`,
  );
  done("recargar a mitad de tiro resuelve el mismo tiro");

  // ── 3. Regresión del flake de mobile.js ─────────────────────────────────
  // «Cannot read properties of undefined (reading 'translation')»: al
  // arrancar se dibuja la torre de Calentar y su blanco (un índice de 0 a 4).
  // Al salir de una partida al menú, `match` queda en null pero el mundo
  // sigue siendo el de la partida hasta el próximo reset(); el primer
  // render() (aquí, un resize) leía game.pieces[blanco] más allá de sus
  // piezas. Con esta semilla el blanco es > 0 y la mesa tiene una pieza.
  {
    const tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 },
      s = fresh(() => 0.3),
      m = episode(tour);
    m.turn = 0;
    m.won = [m.table.slice(1), []];
    m.table = m.table.slice(0, 1);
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
    const { context, page, errors } = await open(JSON.stringify(s), 1);
    await page.goto(url);
    await page.waitForSelector("footer[hidden]", { state: "attached" });
    await page.locator("#home").tap();
    await page.getByText("Guardar y salir").tap();
    await page.getByText("Jugar", { exact: true }).waitFor();
    await page.setViewportSize({ width: 400, height: 844 });
    // Dos cuadros después del resize: render() ya corrió.
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    assert.deepEqual(
      errors,
      [],
      "volver al menú desde una partida y redibujar",
    );
    await context.close();
  }
  done("el blanco de Calentar no se lee sobre la mesa de una partida");
} finally {
  await browser.close();
  server.close();
}
