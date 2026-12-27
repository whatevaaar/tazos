// C2 · la invitación al Club del Último Tazo en el navegador (Playwright,
// Tazos.html, sin ?club: como un jugador).
//
// 1. Un sobre cruza el umbral (9 → 10 tazos nuevos): la invitación queda
//    pendiente al abrirlo, pero la carta no tapa el sobre; sale al volver
//    al menú, después del resultado.
// 2. La carta, el gesto y la recarga: sale en el inicio (ya sin la pantalla
//    de carga), guardada como entregada; recargar a medio gesto la vuelve a
//    mostrar cerrada; cruzar el umbral la guarda abierta antes de animarse;
//    recargar justo después ya no la muestra y el Club queda en «Jugar»;
//    «Presentarse» abre el expediente. Capturas (CAPTURAS=dir) a 320×568 y
//    390×844: cerrada, gesto y abierta.
// 3. La alternativa: «Más tarde» la deja en «Jugar» («Una carta para ti»);
//    con movimiento reducido y teclado (Enter sobre el lacre) se abre sin
//    animación.
// 4. Victoria de Canal 99 con el premio sin abrir: primero la bolsa; la
//    carta espera a que se cobre.
// 5. Perfiles anteriores (v3, v4 y v5) que ya cumplían: la carta llega una
//    vez, en el inicio; con una partida a medias (v4), primero la mesa.
//
// node test/e2e/invitacion.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fresh, names, STARTER } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { seeded, draw } from "../../src/rng.js";
import { modes } from "../../src/modes/index.js";
import * as tv from "../../src/modes/canal99/canal.js";

const ID = modes.club.unlock.id;
const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html?prueba`;
const fixtures = new URL("../fixtures/saves/", import.meta.url);
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(f, fixtures)));

// El guardado inicial (si el storage está vacío) y Math.random con semilla.
function prime({ save, seed, rng }) {
  if (localStorage.getItem("tazos.v1") == null)
    localStorage.setItem("tazos.v1", save);
  const step = new Function(`return ${rng}`)(),
    box = { s: seed };
  Math.random = () => step(box);
  // Cuándo apareció la carta: ¿todavía estaba la pantalla de carga?
  new MutationObserver(() => {
    if (window.__carta == null && document.querySelector(".carta"))
      window.__carta = { boot: !!document.getElementById("boot") };
  }).observe(document, { subtree: true, childList: true });
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
async function open(save, { W = 390, H = 844, seed = 7, reduced } = {}) {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    hasTouch: true,
    isMobile: true,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, {
    save: JSON.stringify(save),
    seed,
    rng: draw.toString(),
  });
  await page.goto(url);
  const tap = (t) =>
    page.getByRole("button", { name: t, exact: true }).first().click();
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  return { context, page, errors, tap, read };
}
const t0 = Date.now();
const done = (name) => console.log(`✔ ${name} (${Date.now() - t0} ms)`);
const veteran = () => ({
  ...migrate(fresh(seeded(1)), seeded(1)),
  warmed: true,
  coach: 9,
});
const letter = (s) => s.inbox.find((e) => e.id === ID) ?? null;
const letters = (s) => s.inbox.filter((e) => e.id === ID).length;
async function snap(page, name) {
  if (process.env.CAPTURAS)
    await page.screenshot({ path: `${process.env.CAPTURAS}/${name}.png` });
}
// Sube el lacre `dy` px con el dedo (el ratón: los eventos de puntero son
// los mismos), sin soltar.
async function pull(page, dy) {
  const b = await page.locator(".lacre").boundingBox(),
    x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - dy, { steps: 6 });
}
const carta = (page) => page.locator(".carta").waitFor({ timeout: 30000 });

try {
  // ── 1. Un sobre cruza el umbral ─────────────────────────────────────────
  {
    const s = veteran();
    s.stats["designs.new"] = 9;
    const { context, page, errors, tap, read } = await open(s);
    await page.locator(".dock .ready").waitFor({ timeout: 30000 });
    assert.equal(await page.locator(".carta").count(), 0);
    await page.locator(".dock .ready").click();
    await page.locator(".packet").waitFor();
    const opened = await read();
    assert.ok(opened.stats["designs.new"] >= 10, "el sobre trae uno nuevo");
    assert.equal(letter(opened)?.state, "pending", "pendiente al abrirlo");
    await page.locator(".packet").tap();
    const deadline = Date.now() + 90000;
    while (Date.now() < deadline) {
      assert.equal(await page.locator(".carta").count(), 0, "no tapa");
      if (await page.locator(".lift").count()) {
        await page.waitForTimeout(800);
        await page.locator(".lift").tap();
        await page.waitForTimeout(600);
        continue;
      }
      if ((await page.locator(".spill .tags em").count()) === 3) break;
      const down = page.locator(".spill .tz:not(.shown)");
      if (await down.count()) await down.first().dispatchEvent("click");
      await page.waitForTimeout(1500);
    }
    assert.equal(await page.locator(".carta").count(), 0);
    await tap("Menú principal");
    await carta(page);
    assert.equal(letter(await read()).state, "delivered");
    assert.deepEqual(errors, []);
    await context.close();
    done("un sobre cruza 9 → 10: la carta, después del sobre");
  }

  // ── 2. La carta, el gesto y la recarga (y capturas) ─────────────────────
  for (const [W, H] of [
    [320, 568],
    [390, 844],
  ]) {
    const s = veteran();
    s.stats["matches.won"] = 10;
    const { context, page, errors, tap, read } = await open(s, { W, H });
    await carta(page);
    assert.deepEqual(await page.evaluate(() => window.__carta), {
      boot: false,
    });
    assert.equal(await page.locator(".dock").count(), 0);
    let saved = await read();
    assert.equal(letter(saved).state, "delivered", "entregada al mostrarse");
    assert.equal(letters(saved), 1);
    await page.waitForTimeout(400);
    await snap(page, `carta-${W}x${H}-1-cerrada`);
    // El contenedor transparente deja ver el fondo sobre el sobre cerrado.
    const paper = await page.locator(".carta .hoja").evaluate((el) => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.boxShadow, style.borderTopWidth];
    });
    assert.deepEqual(paper, ["rgba(0, 0, 0, 0)", "none", "0px"]);
    // A medio gesto: el lacre sube, la solapa se tensa.
    await pull(page, 30);
    const t = await page
      .locator(".carta")
      .evaluate((el) => el.style.getPropertyValue("--t"));
    assert.ok(+t > 0.3 && +t < 1, "tensión " + t);
    await snap(page, `carta-${W}x${H}-2-gesto`);
    // Recargar durante el gesto: la carta sigue cerrada y vuelve.
    await page.reload();
    await carta(page);
    assert.equal(
      await page.locator(".carta").getAttribute("data-estado"),
      "cerrada",
    );
    assert.equal(letter(await read()).state, "delivered");
    // Soltar antes del umbral la regresa.
    await pull(page, 20);
    await page.mouse.up();
    await page.waitForTimeout(300);
    assert.equal(
      await page.locator(".carta").getAttribute("data-estado"),
      "cerrada",
    );
    // Cruzar el umbral: abierta, guardada antes de la animación.
    await pull(page, 90);
    await page.mouse.up();
    assert.equal(
      await page.locator(".carta").getAttribute("data-estado"),
      "abierta",
    );
    saved = await read();
    assert.equal(letter(saved).state, "opened", "abierta antes de animar");
    await page.waitForTimeout(550);
    await snap(page, `carta-${W}x${H}-3-abriendo`);
    await page.locator('.carta[data-estado="leida"]').waitFor();
    await snap(page, `carta-${W}x${H}-4-abierta`);
    assert.match(
      await page.locator(".hoja").innerText(),
      /Hemos estado observando tus partidas\.\s*Trae un tazo\.\s*Ven solo\.\s*El Club del Último Tazo/i,
    );
    // La hoja cabe en la pantalla, sobre los botones.
    const [hoja, boton] = await Promise.all([
      page.locator(".hoja").boundingBox(),
      page.getByRole("button", { name: "Presentarse" }).boundingBox(),
    ]);
    assert.ok(hoja.y >= 0 && hoja.y + hoja.height <= boton.y, "cabe");
    await tap("Presentarse");
    await page.locator(".expediente-hub").waitFor({ timeout: 30000 });
    // Recargar: ninguna carta más; el Club, en «Jugar» para siempre.
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await page.waitForTimeout(800);
    assert.equal(await page.locator(".carta").count(), 0);
    await tap("Jugar");
    await tap("El Club del Último Tazo");
    await page.locator(".expediente-hub").waitFor({ timeout: 30000 });
    await tap("Presentarse al examen");
    await page.locator(".hoja .reglas").waitFor();
    assert.equal(letters(await read()), 1, "el examen no repite la carta");
    assert.deepEqual(errors, []);
    await context.close();
    done(`la carta a ${W}×${H}: gesto, recarga, apertura y acceso`);
  }
  {
    // Recargar justo después de romper el lacre: ya está abierta.
    const s = veteran();
    s.stats["matches.won"] = 12;
    const { context, page, errors, tap, read } = await open(s);
    await carta(page);
    await pull(page, 90);
    await page.mouse.up();
    await page.reload();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await page.waitForTimeout(800);
    assert.equal(await page.locator(".carta").count(), 0);
    assert.equal(letter(await read()).state, "opened");
    await tap("Jugar");
    await page.getByText("El Club del Último Tazo", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    await context.close();
    done("recargar a media apertura: abierta, sin repetir");
  }

  // ── 3. «Más tarde», teclado y movimiento reducido ───────────────────────
  {
    const s = veteran();
    s.stats["designs.new"] = 10;
    const { context, page, errors, tap, read } = await open(s, {
      reduced: true,
    });
    await carta(page);
    await tap("Más tarde");
    await page.locator(".dock").waitFor();
    await page.waitForTimeout(800);
    assert.equal(await page.locator(".carta").count(), 0, "no vuelve sola");
    await tap("Jugar");
    assert.equal(
      await page.getByText("El Club del Último Tazo", { exact: true }).count(),
      0,
    );
    await tap("Una carta para ti");
    await carta(page);
    // Con movimiento reducido el lacre no sigue al dedo.
    await pull(page, 30);
    assert.equal(
      await page
        .locator(".carta")
        .evaluate((el) => el.style.getPropertyValue("--t")),
      "",
    );
    await page.mouse.up();
    // Teclado: Enter sobre el lacre. Abierta al instante, sin animación.
    await page.locator(".lacre").focus();
    await page.keyboard.press("Enter");
    await page.locator('.carta[data-estado="leida"]').waitFor({ timeout: 300 });
    assert.equal(letter(await read()).state, "opened");
    assert.deepEqual(errors, []);
    await context.close();
    done("«Más tarde», teclado y movimiento reducido");
  }

  // ── 4. Canal 99 ganado con el premio sin abrir: la carta espera ─────────
  {
    const s = veteran(),
      c = tv.canalOf(s),
      d = { id: 48, k: 0, uid: s.next++, got: { how: "canal" } };
    s.bag.push(d);
    c.wins = 1;
    c.prize = { tour: 1, uid: d.uid, opened: false, eps: ["pancho", "tito"] };
    s.stats["runs.canal99"] = 1;
    const { context, page, errors, tap, read } = await open(s);
    await page.locator(".bolsa").waitFor({ timeout: 30000 });
    await page.waitForTimeout(1200);
    assert.equal(await page.locator(".carta").count(), 0, "el premio primero");
    assert.notEqual(letter(await read())?.state, "delivered");
    await tap("Saltar");
    await tap("Menú principal");
    await carta(page);
    assert.equal(letter(await read()).state, "delivered");
    assert.deepEqual(errors, []);
    await context.close();
    done("Canal 99 con premio pendiente: la carta, después de cobrarlo");
  }

  // ── 5. Perfiles anteriores que ya cumplían ──────────────────────────────
  {
    const v3 = fixture("v3-m5-maestrias.json");
    const v4 = fixture("v4-a-medias-pancho.json");
    const extra = names
      .map((_, id) => id)
      .filter((id) => id < 48 && !STARTER.includes(id))
      .filter((id) => !v4.designs.includes(id))
      .slice(0, 10);
    let uid = Math.max(...v4.bag.map((d) => d.uid)) + 1;
    for (const id of extra) v4.bag.push({ id, k: 0, uid: uid++ });
    v4.next = uid;
    v4.designs.push(...extra);
    v4.stats["designs.new"] += extra.length;
    const v5 = fixture("v5-m8f-salir-y-seguir.json");
    v5.canal.wins = 1;
    v5.stats["runs.canal99"] = 1;
    for (const [v, save] of [
      ["v3", v3],
      ["v5", v5],
    ]) {
      const { context, page, errors, read } = await open(save);
      await carta(page);
      assert.deepEqual(await page.evaluate(() => window.__carta), {
        boot: false,
      });
      const after = await read();
      assert.equal(after.version, 6, v);
      assert.equal(letters(after), 1, v);
      assert.equal(letter(after).state, "delivered", v);
      await page.reload();
      await carta(page);
      assert.equal(letters(await read()), 1, v + ": una sola");
      assert.deepEqual(errors, [], v);
      await context.close();
    }
    // v4 con un programa a medias: la mesa primero, sin carta encima.
    const { context, page, errors, read } = await open(v4);
    await page.waitForSelector("#boot", { state: "detached" });
    await page.waitForSelector("footer[hidden]", { state: "attached" });
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(".carta").count(), 0, "no en la mesa");
    assert.notEqual(letter(await read())?.state, "delivered");
    assert.deepEqual(errors, []);
    await context.close();
    done("perfiles v3, v4 y v5: una carta, en el inicio");
  }
  console.log("invitacion.js: ok");
} finally {
  await browser.close();
  server.close();
}
