// UX-4 · la pausa de la calle y el globo del poder (Playwright, Tazos.html).
//
// 1. De a mentís: el menú en pleno tiro no abre la pausa (queda «Pausa al
//    caer»); al caer el tazo se abre sola, y es la de Canal 99: Continuar a
//    todo lo ancho, Sonido como ícono y Abandonar en la fila de abajo.
// 2. Las Chicas a 390×660 (la etiqueta del poder no cabe): tocar el ícono
//    saca la etiqueta completa como globo; no se come toques, se cierra al
//    tocar la mesa sin estorbar el tiro, y se cierra solo. Con movimiento
//    reducido no se anima.
//
// node test/e2e/pausa.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { dedo } from "./dedo.js";
import { episode } from "../../src/modes/canal99/encounters.js";
import { fresh } from "../../src/collection.js";

const url = new URL("../../Tazos.html", import.meta.url).href + "?prueba";
const W = 390,
  H = 660;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const t0 = Date.now();
const done = (name) => console.log(`✔ ${name} (${Date.now() - t0} ms)`);

// Una página con un guardado conocido (solo si el storage está vacío).
async function open(save) {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((save) => {
    if (localStorage.getItem("tazos.v1") == null)
      localStorage.setItem("tazos.v1", save);
  }, JSON.stringify(save));
  await page.goto(url);
  const session = await context.newCDPSession(page);
  const touch = dedo(session);
  const swipe = async () => {
    const x = W / 2,
      y = H * 0.74;
    await touch("touchStart", x, y);
    for (let i = 1; i <= 6; i++) {
      await touch("touchMove", x, y - H * 0.05 * i);
      await page.waitForTimeout(16);
    }
    await touch("touchEnd");
  };
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  const myTurn = async () => {
    for (;;) {
      await page.waitForFunction(
        () =>
          !document.querySelector("#ask").hidden ||
          /Tu turno/i.test(document.querySelector("#turno").textContent),
        null,
        { timeout: 60000 },
      );
      if (await page.locator("#ask").isHidden()) return;
      await page.getByText("Así se queda", { exact: true }).tap();
    }
  };
  return { context, page, errors, touch, swipe, read, myTurn };
}
const veteran = () => ({ ...fresh(), warmed: true, coach: 9 });

try {
  // ── 1. Pausa de la calle ────────────────────────────────────────────────
  {
    const { context, page, errors, swipe, read, myTurn } =
      await open(veteran());
    const tap = (t) => page.getByText(t, { exact: true }).first().tap();
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await tap("Jugar");
    await tap("De a mentís");
    await page.getByText(/^Jugar con /).tap();
    await myTurn();
    await page.waitForTimeout(400);
    const home = page.locator("#home");
    await swipe();
    // El ☰ en el mismo instante en que sale el tazo, y lo que se ve justo
    // después, de una vez (sin esperar entre lecturas: el aviso dura 1.8 s).
    const flight = await page.evaluate(() => {
      const b = document.querySelector("#home");
      b.click();
      return {
        aire: !!JSON.parse(localStorage.getItem("tazos.v1")).active.pending,
        pausa: !document.querySelector("section").hidden,
        presionado: b.getAttribute("aria-pressed"),
        aviso: b.dataset.hold,
      };
    });
    // En pleno tiro: nada de pausa todavía, el ☰ presionado y el aviso.
    assert.deepEqual(flight, {
      aire: true,
      pausa: false,
      presionado: "true",
      aviso: "Pausa al caer",
    });
    await page.locator("section.pausa").waitFor({ timeout: 15000 });
    assert.equal(await home.getAttribute("aria-pressed"), null);
    assert.equal((await read()).active.pending ?? null, null, "ya cayó");
    // La de Canal 99: la regla en su tarjeta y la misma fila de acciones.
    assert.match(
      await page.locator("section .regla").innerText(),
      /Tres chapas por lado[\s\S]*Gana quien se lleve más/,
    );
    // De a mentís no hay nada en juego (de a devis: ui.test.js).
    assert.doesNotMatch(
      await page.locator("section .regla").innerText(),
      /En juego/,
    );
    const box = (sel) => page.locator("section .actions " + sel).boundingBox();
    const row = await page.locator("section .actions").boundingBox(),
      go = await box(".gold"),
      sound = await box("button.sound"),
      quit = await box("button:text-is('Abandonar')");
    assert.ok(Math.abs(go.width - row.width) < 2, "Continuar a todo lo ancho");
    assert.ok(Math.abs(sound.y - quit.y) < 2, "Sonido y Abandonar, una fila");
    assert.ok(sound.y > go.y + go.height - 1, "la fila va bajo Continuar");
    assert.ok(sound.width >= 44 && sound.height >= 44, "Sonido se toca");
    assert.equal(
      await page
        .locator("section .actions button.sound")
        .evaluate((b) => getComputedStyle(b).fontSize),
      "0px",
      "Sonido es un ícono",
    );
    // El DOM y no un tap: ver club.js (Chromium descarta a veces el clic que
    // sigue a un tiro por CDP).
    await page.getByText("Sonido: sí").evaluate((b) => b.click());
    assert.equal((await read()).quiet, true);
    await page.locator("section .actions button.sound.off").waitFor();
    await page
      .getByText("Continuar", { exact: true })
      .evaluate((b) => b.click());
    assert.equal(await page.locator("section").isHidden(), true);
    assert.deepEqual(errors, []);
    await context.close();
    done("pausa de la calle: espera al caer y es la de Canal 99");
  }

  // ── 2. Globo del poder de las Chicas ────────────────────────────────────
  {
    const tour = { id: 101, seed: 7, eps: ["chicas", "tito"], at: 0 },
      m = episode(tour);
    m.turn = 0;
    const save = veteran();
    (save.progress ??= {}).canal99 = {
      v: 1,
      tours: 0,
      wins: 0,
      found: [],
      prize: null,
      tour,
    };
    save.active = m;
    const { context, page, errors, swipe, read } = await open(save);
    const out = page.locator("output"),
      tip = out.locator(".poder"),
      chip = out.locator(".activa");
    await page.waitForFunction(
      () => /Tu turno/i.test(document.querySelector("#turno").textContent),
      null,
      { timeout: 30000 },
    );
    // A 660 px de alto solo hay ícono; el marcador entero se toca (≥ 44 px).
    assert.equal(await chip.isHidden(), true);
    assert.equal(await tip.isVisible(), true);
    assert.ok((await out.boundingBox()).height >= 44, "área táctil");
    assert.equal(await tip.getAttribute("aria-expanded"), "false");
    await tip.tap();
    assert.equal(await chip.isVisible(), true);
    // En altas y bajas, no en mayúsculas como el marcador (decisión del PO).
    assert.match(
      await chip.innerText(),
      /^Itzel: gravedad 75 % · sigue [A-Z][a-z]+ en \d turno/,
    );
    assert.equal(await tip.getAttribute("aria-expanded"), "true");
    // No se come toques: lo de abajo sigue siendo la mesa o la fila 2.
    const g = await chip.boundingBox();
    assert.equal(
      await page.evaluate(
        ([x, y]) => !!document.elementFromPoint(x, y).closest(".activa"),
        [g.x + g.width / 2, g.y + g.height / 2],
      ),
      false,
    );
    // Se cierra solo a los 3 s (medido en la página: abre y cronometra).
    const solo = await page.evaluate(
      () =>
        new Promise((done) => {
          const out = document.querySelector("output");
          // Cerrado si sigue abierto del toque de arriba; un toque lo abre
          // con el reloj en cero.
          if (out.classList.contains("globo")) out.click();
          out.click();
          const t = performance.now();
          (function mira() {
            if (out.classList.contains("globo")) requestAnimationFrame(mira);
            else done(performance.now() - t);
          })();
        }),
    );
    assert.ok(solo > 2900 && solo < 3600, "se cierra a los 3 s: " + solo);
    assert.equal(await tip.getAttribute("aria-expanded"), "false");
    // Con movimiento reducido sale sin animación.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await tip.tap();
    assert.equal(
      await chip.evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    // Tocar la mesa lo cierra y el tiro sale igual.
    await swipe();
    assert.ok((await read()).active.pending, "el tiro salió");
    assert.equal(await chip.isHidden(), true);
    assert.deepEqual(errors, []);
    await context.close();
    done("globo del poder: se lee, no estorba el tiro, se cierra solo");
  }
} finally {
  await browser.close();
}
