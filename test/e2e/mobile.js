import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { family, members, finish4, names } from "../../src/collection.js";
import {
  lineup,
  plan,
  repaso,
  SIDE,
  shows,
} from "../../src/modes/canal99/canal.js";
import { episode } from "../../src/modes/canal99/encounters.js";
import { draw } from "../../src/rng.js";
// Las capturas van a artifacts/ (gitignored), no a la raíz del repo.
mkdirSync("artifacts", { recursive: true });
const capture = (name) => "artifacts/" + name;
// A first schedule whose Pancho you open (fase 65): the walk used to wait up
// to a minute for "Tu turno" when the volado gave Pancho the first throw,
// and his streak could even close the show first. Seeded, not lucky.
const opener = () => {
  for (let seed = 1; ; seed++) {
    const eps = lineup({ tours: 0 }, seed);
    if (episode({ id: 1, seed, eps, at: 0 }).first === 0) return seed;
  }
};
// The seed of a show (M8f: in its own state, m.mods.canal99).
const seedOf = (m) => m.mods.canal99.seed;
// Profesor Desastre on its last shot, three copies on the table, 0–0.
const tied = () => {
  const m = episode({ id: 99, seed: 5, eps: ["profesor", "tito"], at: 0 });
  m.turn = 0;
  m.fmt.shots = [SIDE - 1, SIDE];
  m.mods.canal99.turns = 1;
  m.mods.copies.copies = 3;
  m.table = m.table.map((d) => ({ ...d, mark: false }));
  for (const d of m.table.slice(0, 3)) m.table.push({ ...d, copy: true });
  return m;
};
// Tito's last manga at 1–1, your last shot and 3–0 up: any throw wins it.
const finale = () => {
  const m = episode({ id: 96, seed: 5, eps: ["pancho", "tito"], at: 1 });
  m.turn = 0;
  m.fmt.series = { manga: 2, shots: [2, 3], pts: [3, 0], mangas: [1, 1] };
  return m;
};
// Tito's first manga, your last shot of it and 3–0 up: any throw wins it,
// and the second manga opens with you.
const manga = () => {
  const m = episode({ id: 95, seed: 5, eps: ["pancho", "tito"], at: 1 });
  m.turn = 0;
  Object.assign(m.fmt.series, { manga: 0, shots: [2, 3], pts: [3, 0] });
  return m;
};
// Pancho, your turn, 4–0 with three tazos left: he can no longer catch up.
const settled = () => {
  const m = episode({ id: 97, seed: 5, eps: ["pancho", "tito"], at: 0 });
  m.turn = 0;
  m.fmt.shots = [2, 2];
  m.won = [m.table.slice(3, 7), []];
  m.table = m.table.slice(0, 3);
  return m;
};
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await page.addInitScript(() => {
    window.hapticCalls = [];
    Object.defineProperty(navigator, "vibrate", {
      value: (pattern) => (window.hapticCalls.push(pattern), true),
    });
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    new URL("../../Tazos.html", import.meta.url).href + "?prueba#practica",
  );
  await page.waitForSelector("[aria-pressed=true]");
  const session = await page.context().newCDPSession(page);
  // `at` (seconds since the epoch) fixes the event times, and with them the
  // flick speed, for a throw that has to land the same on any runner.
  const touch = (type, x, y, at) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      ...(at && { timestamp: at }),
    });
  const lesson = page.locator("#coach");
  assert.equal(
    await lesson.locator("span").textContent(),
    "Desliza hacia arriba para tirar.",
  );
  await page.touchscreen.tap(195, 610);
  await touch("touchStart", 195, 610);
  await touch("touchMove", 220, 450);
  await touch("touchMove", 195, 610);
  await touch("touchEnd");
  await page.waitForTimeout(150);
  assert.match(await page.locator("output").innerText(), /TIROS 0/);
  assert.ok(
    await page.evaluate(() =>
      window.hapticCalls
        .filter(Array.isArray)
        .every((pulse) => pulse.length === 1 && pulse[0] === 9),
    ),
    "cancelar solo puede emitir el agarre, nunca el lanzamiento",
  );

  assert.ok(await lesson.isVisible(), "cancelar recupera la pista");
  await page.screenshot({ path: capture("start.png") });
  assert.ok(await page.locator("#tv").isHidden(), "la calle no es tele");
  // Fase 68: sound lives in the menus (Ajustes, the pause), not over the
  // table. Shot descriptions are absent in every mode.
  assert.equal(await page.locator("#mute").count(), 0, "sin SFX en la mesa");
  for (const label of ["Plástico", "Jumbo", "Metálico"]) {
    await page.getByLabel("Reiniciar torre").tap();
    await page.getByText(label).tap();
    await touch("touchStart", 95, 310);
    await touch("touchMove", 195, 310);
    await touch("touchEnd");
    await touch("touchStart", 195, 620);
    await touch("touchMove", 195, 451);
    assert.ok(await lesson.isHidden(), "sin pista al apuntar");
    if (label === "Plástico")
      await page.screenshot({ path: capture("aim.png") });
    await touch("touchEnd");
    await page.waitForTimeout(80);
    assert.ok(await lesson.isHidden(), "sin pista durante el vuelo");
    await page.screenshot({ path: capture("mid.png") });
    await page.waitForFunction(
      () => document.querySelector("output").innerText.includes("TIROS 1"),
      null,
      { timeout: 30000 },
    );
    assert.match(await page.locator("output").innerText(), /VOLTEADOS [0-5]/);
    assert.ok(await lesson.isHidden(), "no hay consejos después del tiro");
    assert.equal(await page.locator("#read").count(), 0);
    console.log(await page.locator("output").innerText());
    await page.screenshot({ path: capture(label + ".png") });
  }
  await touch("touchStart", 195, 620);
  await touch("touchMove", 232, 434);
  await touch("touchEnd");
  await page.waitForFunction(() =>
    document.querySelector("output").innerText.includes("TIROS 2"),
  );
  await page.screenshot({ path: capture("scatter.png") });
  // Calentar: a flipped target shows its face for 1.4 s; a new tower in the
  // meantime used to free the bodies under it and throw "null pointer passed
  // to rust" on every frame (CI flake of PR #82). The throw is pinned down:
  // fixed event times fix the flick, and a seeded Math.random fixes the hand
  // shake (rules.scatter) and the target, so it flips the Yeti every run.
  // The page gets rng.js's draw as source: page.evaluate can't import.
  await page.evaluate((source) => {
    const step = new Function(`return ${source}`)(),
      box = { s: 7 };
    Math.unseeded = Math.random;
    Math.random = () => step(box);
  }, draw.toString());
  await page.getByLabel("Reiniciar torre").tap();
  await page.getByText("Plástico").tap();
  await page.waitForTimeout(300);
  const at = await page.evaluate(
    () => (performance.timeOrigin + performance.now()) / 1000,
  );
  await touch("touchStart", 195, 660, at);
  await touch("touchMove", 180, 470, at + 0.01);
  await touch("touchEnd", 0, 0, at + 0.02);
  await page.getByText("¡Volteaste a Yeti!").waitFor({ timeout: 30000 });
  assert.ok(await lesson.isHidden(), "sin pista mientras sube el premio");
  await page.getByLabel("Reiniciar torre").tap();
  await page.evaluate(() => (Math.random = Math.unseeded));
  await page.waitForTimeout(1500);
  assert.deepEqual(errors, [], "la cara revelada no lee una torre liberada");
  for (const [width, height] of [
    [320, 568],
    [430, 932],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.getByLabel("Reiniciar torre").click();
    await page.getByText("Jumbo").click();
    assert.ok(
      await page
        .locator("output")
        .evaluate(
          (o) =>
            o.offsetHeight <=
              2.1 * parseFloat(getComputedStyle(o).lineHeight) &&
            o.getBoundingClientRect().left >
              document.querySelector("header b").getBoundingClientRect().right,
        ),
    );
    await page.screenshot({ path: capture(width + ".png") });
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll("button:not([hidden])")]
          // Buttons inside a hidden box are not on screen.
          .filter((b) => b.getClientRects().length)
          .every((b) => {
            const r = b.getBoundingClientRect();
            return (
              r.left >= 0 &&
              r.right <= innerWidth &&
              r.bottom <= innerHeight &&
              r.height >= 44
            );
          }),
      ),
    );
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.waitForFunction(() => innerWidth === 320 && innerHeight === 568);
  await page.locator("#home").click();
  assert.deepEqual(errors, [], "abrir el inicio desde práctica");
  await page
    .locator(".channel button")
    .waitFor({ timeout: 5000 })
    .catch(async (error) => {
      console.log(errors, page.url(), await page.locator("body").innerText());
      throw error;
    });
  await page.locator(".gear").tap();
  await page.getByText("Vibración: normal", { exact: true }).tap();
  await page.getByText("Vibración: intensa", { exact: true }).tap();
  await page.getByText("Vibración: no", { exact: true }).tap();
  await page.getByText("Vibración: suave", { exact: true }).tap();
  await page.getByText("Vibración en menús: sí", { exact: true }).tap();
  assert.deepEqual(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("tazos.v1")).haptics,
    ),
    { level: "normal", ui: false },
  );
  await page.reload();
  await page.locator(".gear").tap();
  assert.ok(
    await page.getByText("Vibración en menús: no", { exact: true }).isVisible(),
  );
  await page.getByText("Vibración en menús: no", { exact: true }).tap();
  await page.getByText("Volver", { exact: true }).tap();
  // First visit: the warm-up leads the menu.
  assert.ok(await page.getByText("Calentar · aprende a tirar").isVisible());
  await page.getByText("Jugar", { exact: true }).tap();
  await page.getByText("De a devis", { exact: true }).tap();
  // A real stake never starts filled in.
  assert.ok(await page.locator(".gold").isDisabled());
  await page.screenshot({ path: capture("stakes.png") });
  // A first stake goes to Memo, the easiest, listed first.
  assert.equal(
    await page.locator(".foes button").first().getAttribute("data-who"),
    "memo",
  );
  assert.ok(await page.locator(".foes .on[data-who=memo]").isVisible());
  assert.ok(
    await page.locator("#grid").evaluate((g) => {
      const r = g.getBoundingClientRect();
      return [...g.children]
        .slice(0, 3)
        .every((b) => b.getBoundingClientRect().bottom <= r.bottom + 1);
    }),
    "la primera fila de tazos a apostar se ve completa en 320×568",
  );
  assert.ok(
    await page
      .locator(".gold")
      .evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight),
  );
  assert.ok(
    await page
      .locator("#grid button")
      .evaluateAll((nodes) =>
        nodes.every((b) => b.scrollHeight <= b.clientHeight + 1),
      ),
  );
  const tap = (text) => page.getByText(text, { exact: true }).tap();
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  const onAir = async () => (await read()).progress.canal99;
  await tap("Menú principal");
  // The menu keeps one big action; places to visit wait in the dock.
  assert.equal(await page.locator("section > button:not(.gear)").count(), 2);
  await tap("Logros");
  assert.equal(await page.locator(".feat").count(), 21);
  assert.equal(await page.locator("[data-ed]:disabled").count(), 4);
  assert.ok(
    await page
      .locator(".masteries")
      .evaluate(
        (el) =>
          el.getBoundingClientRect().top >=
            document.querySelector("section h1").getBoundingClientRect()
              .bottom -
              12 && el.scrollHeight > el.clientHeight,
      ),
  );
  await tap("Menú principal");
  await page.locator(".dock .ready").tap();
  assert.equal((await read()).bag.length, 11);
  assert.ok(await page.getByText("Ver álbum").isHidden());
  await page.locator(".packet").tap();
  // The tazos fall onto the floor; tap the ones still face down until all show.
  await page.waitForTimeout(2500);
  assert.equal(await page.locator(".spill .tz").count(), 3);
  // Each revealed tazo rises to full size; a tap sets it back down.
  let lifted = 0;
  // Physics runs at the frame rate; slow machines need longer, so wait on
  // the outcome with a deadline rather than a fixed number of rounds.
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (await page.locator(".lift").count()) {
      lifted++;
      await page.waitForTimeout(800);
      const big = await page
        .locator(".lift .disc")
        .evaluate((e) => e.offsetWidth);
      assert.ok(big >= 0.5 * 320, "revelado en grande: " + big);
      await page.locator(".lift").tap();
      await page.waitForTimeout(600);
      continue;
    }
    if ((await page.locator(".spill .tags em").count()) === 3) break;
    const down = page.locator(".spill .tz:not(.shown)");
    // A covered tazo is tapped on its visible part; click it directly.
    if (await down.count()) await down.first().dispatchEvent("click");
    await page.waitForTimeout(1500);
  }
  assert.equal(lifted, 3);
  assert.equal(await page.locator(".spill .tags em").count(), 3);
  // Measured at rest: the labels deal in with a rotation.
  await page.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll(".spill .tags em")].flatMap((t) =>
        t.getAnimations().map((a) => a.finished),
      ),
    ),
  );
  const spill = await page.evaluate(() => {
    const s = document.querySelector("section"),
      tags = [...document.querySelectorAll(".spill .tags em")].map((t) =>
        t.getBoundingClientRect().toJSON(),
      );
    const apart = (a, b) =>
      a.right <= b.left ||
      b.right <= a.left ||
      a.bottom <= b.top ||
      b.bottom <= a.top;
    return {
      ok:
        // Nothing the player can scroll sideways.
        (getComputedStyle(s).overflowX === "hidden" ||
          s.scrollWidth <= s.clientWidth) &&
        document.documentElement.scrollWidth <= innerWidth &&
        tags.every((r) => r.left >= 0 && r.right <= innerWidth) &&
        tags.every((a, i) => tags.every((b, j) => i >= j || apart(a, b))),
      scroll: [s.scrollWidth, s.clientWidth],
      tags,
    };
  });
  assert.ok(
    spill.ok,
    "etiquetas del sobre visibles, sin encimarse ni scroll horizontal: " +
      JSON.stringify(spill),
  );
  await page.screenshot({ path: capture("sobre.png") });
  await tap("Ver álbum");
  await page.screenshot({ path: capture("album.png") });
  const bag = (await read()).bag,
    newest = bag.at(-1),
    f = family(newest.id);
  assert.equal(
    await page.locator("#grid button").count(),
    new Set(bag.map((d) => d.id)).size,
  );
  assert.equal(await page.locator("#grid .missing").count(), 0);
  assert.ok(await page.locator("#grid .new-copy").count());
  await page.locator('[data-view="1"]').tap();
  assert.equal(await page.locator("#grid button").count(), names.length - 1); // C5: sin el del Club
  await page.locator('[data-key="group"]').selectOption(String(f));
  assert.equal(await page.locator("#grid button").count(), members(f).length);
  await page.locator('[data-view="2"]').tap();
  assert.equal(await page.locator("#grid button:enabled").count(), 0);
  await page.locator('[data-view="0"]').tap();
  await page.locator('[data-key="kind"]').selectOption(String(finish4(newest)));
  await page.locator(`#grid [data-id="${newest.id}"]`).tap();
  // Vitrina: the newest copy carries its story; pick it and throw with it.
  await page
    .locator(".copies button", { hasText: "Salió en un sobre" })
    .last()
    .tap();
  assert.ok(
    // Layout width: the disc may still be turning.
    (await page.locator(".vitrina .disc").evaluate((e) => e.offsetWidth)) >=
      0.28 * 568,
  );
  await page.screenshot({ path: capture("inspeccion.png") });
  await page.getByText(/^Lanzar con (este|la copia \d+)$/).tap();
  await tap("Volver al álbum");
  assert.equal(
    await page.locator('[data-key="kind"]').inputValue(),
    String(finish4(newest)),
  );
  assert.equal(
    await page.locator('[data-key="group"]').inputValue(),
    String(f),
  );
  const chosen = await read();
  assert.ok(chosen.albumSeen.includes(newest.uid));
  assert.equal(chosen.bag.find((d) => d.uid === chosen.launcher).id, newest.id);
  await tap("Menú principal");
  await tap("Jugar");
  await tap("De a mentís");
  // Practice comes ready: one tap to play.
  assert.ok(await page.locator(".gold").isEnabled());
  await page.getByText(/^Jugar con /).tap();
  await page.reload();
  await page.waitForSelector("footer[hidden]", {
    state: "attached",
    timeout: 6000,
  });
  assert.equal((await read()).active.table.length, 6);
  await touch("touchStart", 160, 416);
  await touch("touchMove", 160, 302);
  await touch("touchEnd");
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("tazos.v1")).active.positions.some(
        ({ p }) => Math.abs(p.z) > 0.05,
      ) ||
      JSON.parse(localStorage.getItem("tazos.v1")).active.turn === 1 ||
      JSON.parse(localStorage.getItem("tazos.v1")).active.table.length < 6,
    null,
    { timeout: 35000 },
  );
  await page.screenshot({ path: capture("partida.png") });
  // A reload in mid-flight resolves the committed shot instead of undoing it.
  // A dry spell may stop to ask about a new tower; keep the table as it is.
  const myTurn = async () => {
    for (;;) {
      await page.waitForFunction(
        () =>
          !document.querySelector("section").hidden ||
          !document.querySelector("#ask").hidden ||
          /Tu turno|Vuelves|empiezas tú/.test(
            document.querySelector("#turno").textContent,
          ),
        null,
        { timeout: 60000 },
      );
      if (await page.locator("#ask").isHidden()) return;
      await tap("Así se queda");
    }
  };
  await myTurn();
  while (!(await read()).active) {
    await tap("Menú principal");
    await tap("Jugar");
    await tap("De a mentís");
    await page.getByText(/^Jugar con /).tap();
    await myTurn();
  }
  const before = JSON.stringify((await read()).active.positions);
  await touch("touchStart", 160, 416);
  await touch("touchMove", 160, 302);
  await touch("touchEnd");
  await page.waitForTimeout(250);
  assert.ok((await read()).active.pending);
  await page.reload();
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  await page.waitForTimeout(600);
  assert.deepEqual(
    await page.evaluate(() => window.hapticCalls.filter(Array.isArray)),
    [],
    "resolver el tiro pendiente al recargar no vibra",
  );
  const after = (await read()).active;
  assert.ok(!after || !after.pending);
  assert.ok(
    !after || after.turn === 1 || JSON.stringify(after.positions) !== before,
  );
  await page.screenshot({ path: capture("recarga.png") });
  await myTurn();
  if (!(await read()).active) {
    // "Otra" goes straight back to the table with the same stake.
    await tap("Otra");
    await page.waitForSelector("footer[hidden]", { state: "attached" });
    assert.ok((await read()).active);
  }
  await page.locator("#home").tap();
  await tap("Abandonar");
  assert.equal((await read()).active, null);
  assert.equal((await read()).bag.length, 11);
  // Reta: two names, a table from your collection, nobody wins tazos.
  await tap("Jugar");
  await tap("Reta con un amigo");
  await page.locator("#two").fill("Beto");
  await tap("¡A jugar!");
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  const reta = (await read()).active;
  assert.deepEqual(reta.duo, ["Tú", "Beto"]);
  assert.equal(reta.table.length, 6);
  assert.match(await page.locator("p").innerText(), /Beto|Tú/);
  await page.locator("#home").tap();
  await tap("Abandonar");
  assert.equal((await read()).bag.length, 11);
  // De a devis: the stake is sealed by holding, and quitting says what it cost.
  await tap("Jugar");
  await tap("De a devis");
  for (let i = 0; i < 3; i++) await page.locator("#grid button").nth(i).tap();
  await page.getByText(/^Jugar con /).tap();
  assert.equal(await page.locator(".ritual .side > span").count(), 6);
  await tap("Cambiar");
  assert.equal(await page.locator("#grid .selected").count(), 3);
  await page.getByText(/^Jugar con /).tap();
  const hold = await page.locator(".hold").boundingBox();
  const cx = hold.x + hold.width / 2,
    cy = hold.y + hold.height / 2;
  // A quick tap is not a deal.
  await touch("touchStart", cx, cy);
  await page.waitForTimeout(200);
  await touch("touchEnd");
  await page.waitForTimeout(900);
  assert.equal((await read()).active, null);
  // Held well past the 900 ms the seal needs: on a busy CI runner the
  // page timer can fire late, and 1.1 s let it flake (fase 62).
  await touch("touchStart", cx, cy);
  await page.waitForTimeout(1700);
  await touch("touchEnd");
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  assert.equal((await read()).active.real, true);
  await page.locator("#home").tap();
  await tap("Abandonar y ceder los restantes");
  await page.getByText("Abandonaste").waitFor();
  assert.equal((await read()).active, null);
  await page.screenshot({ path: capture("abandono.png") });
  // Canal 99: borrowed tazos, one revancha per show, then the signal cuts.
  await tap("Menú principal");
  // The guide's draw is fixed to a schedule you open: no volado to wait on.
  await page.evaluate((next) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    (s.progress ??= {}).canal99 = { v: 1, tours: 0, wins: 0, found: [], next };
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, opener());
  await page.reload();
  await tap("Jugar");
  await tap("Canal 99");
  // The guide shows the five real shows before tuning in, and tuning in
  // keeps them (fase 63: it used to show a Pancho / Tito placeholder).
  const guide = await page.locator(".guia li span").allInnerTexts();
  assert.equal(guide.length, 5);
  const promo = page.locator("section.programacion .promo");
  assert.equal(await promo.getAttribute("data-show"), "pancho");
  await promo.evaluate((img) => img.decode());
  assert.ok(
    await page.locator("section.programacion").evaluate((el) => {
      const b = el.querySelector(".gold").getBoundingClientRect();
      return (
        el.scrollWidth <= el.clientWidth &&
        document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) ===
          el.querySelector(".gold")
      );
    }),
    "se puede sintonizar durante la entrada",
  );
  await page.evaluate(() => (window.hapticCalls.length = 0));
  await tap("Sintonizar");
  assert.deepEqual(
    (await onAir()).tour.eps.map((ep) => shows[ep].name),
    guide,
  );
  // The name is the same text; its lettering is the show's (fase 70).
  assert.equal(await page.locator("section h1").textContent(), "Súper Pancho");
  // The account's first cortinilla says how a show is won, once (fase 68).
  assert.match(await page.locator(".regla").innerText(), /6 tiros por lado/);
  assert.equal((await onAir()).flags.told, true);
  // Fase 70: Pancho's own cortinilla, still in the channel's frame, with
  // its one haptic (impact-jumbo, a menu haptic).
  assert.equal(
    await page.locator("section").getAttribute("class"),
    "cortinilla c-pancho",
  );
  assert.ok(await page.locator("section .tele .live").isVisible());
  assert.ok(
    await page.evaluate(() =>
      window.hapticCalls.some((p) => JSON.stringify(p) === "[33]"),
    ),
    "la cortinilla de Pancho vibra una vez",
  );
  // One tap skips it, at once: the entrance is still playing.
  await tap("¡A jugar!");
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  // Its own cut to the table, which takes no touch and goes away by itself.
  assert.equal(await page.locator("#corte").getAttribute("class"), "c-pancho");
  assert.equal(
    await page
      .locator("#corte")
      .evaluate((el) => getComputedStyle(el).pointerEvents),
    "none",
  );
  await page.locator("#corte").waitFor({ state: "hidden" });
  assert.equal(await page.locator("section").getAttribute("class"), "");
  const ep = (await read()).active;
  assert.equal(ep.enc, "pancho");
  // On the air: the table is seen through the TV frame.
  assert.ok(await page.locator("#tv").isVisible());
  assert.equal(ep.table.length, 9);
  assert.ok(ep.table.every((d) => d.play));
  assert.match(
    await page.locator("output").innerText(),
    /PANCHO 0\s+TIRO 1\/6/,
  );
  // Whose turn it is has its own place, where the corner logo was.
  assert.ok(await page.locator("header b").isHidden());
  // Fase 68: the sign never names the rival; the score does, once.
  assert.match(
    await page.locator("#turno").innerText(),
    /^(TU TURNO|SU TURNO)$/i,
  );
  // No «?» and no SFX chip over the table: both live in the pause.
  assert.equal(await page.locator("#help, #tip, #mute").count(), 0);
  // Fase 68 · composition: the menu opens the header row, centred with the
  // turn sign; the host speaks in a lower third on the nav row, flush with
  // the menu's left edge, clear of the action buttons on its right.
  const layout = await page.evaluate(async () => {
    // Measured at rest: the lower third slides in.
    await Promise.all(
      document
        .querySelector("#say")
        .getAnimations()
        .map((a) => a.finished),
    );
    const r = (q) => document.querySelector(q).getBoundingClientRect(),
      mid = (b) => b.top + b.height / 2,
      [menu, sign, say, nav] = ["#home", "#turno", "#say", "nav"].map(r),
      acts = [...document.querySelectorAll("#stack, #ad")]
        .filter((b) => !b.hidden && b.getClientRects().length)
        .map((b) => b.getBoundingClientRect().left);
    return {
      inHeader: !!document.querySelector("header #home"),
      row: Math.abs(mid(menu) - mid(sign)),
      shown: !document.querySelector("#say").hidden,
      left: Math.abs(say.left - menu.left),
      top: Math.abs(say.top - nav.top),
      clear: acts.every((x) => say.right <= x - 8),
    };
  });
  assert.ok(layout.inHeader, "Menú en la fila del letrero");
  assert.ok(layout.row <= 2, "Menú y letrero en una línea: " + layout.row);
  assert.ok(layout.shown, "el anfitrión saluda en el tercio inferior");
  assert.ok(
    layout.left <= 1 && layout.top <= 1 && layout.clear,
    "tercio en su lugar fijo: " + JSON.stringify(layout),
  );
  // You open this one (seeded above): the pause is open right away.
  assert.equal(ep.turn, 0);
  await page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 15000 },
  );
  // Fase 68: one datum, one place. On the table the rival is named once
  // (in the score): not by the sign, the piles, the chip or the bubble;
  // and the line below says nothing while nothing happened.
  const onTable = () =>
    page.evaluate(() => {
      const seen = (el) =>
        el.getClientRects().length &&
        getComputedStyle(el).visibility !== "hidden" &&
        !el.closest("[hidden], section");
      return [...document.querySelectorAll("main *")]
        .filter((el) => seen(el) && !el.children.length)
        .map((el) => el.textContent.trim())
        .filter(Boolean);
    });
  const hud = await onTable();
  assert.equal(
    hud.filter((t) => /pancho/i.test(t)).length,
    1,
    "Pancho una sola vez en la mesa: " + JSON.stringify(hud),
  );
  // A notice («Volado · empiezas tú») goes away by itself.
  await page.waitForFunction(
    () => document.querySelector("p").textContent === "",
    null,
    { timeout: 6000 },
  );
  // The pause is the help: the show's rule and how it is won, and sound.
  await page.locator("#home").tap();
  assert.match(await page.locator(".regla").innerText(), /con todo/);
  assert.match(
    await page.locator(".regla").innerText(),
    /Gana quien voltee más/,
  );
  await tap("Sonido: sí");
  assert.equal((await read()).quiet, true);
  await tap("Sonido: no");
  assert.equal((await read()).quiet, false);
  await tap("Continuar");
  const owned = (await read()).bag.length;
  await page.locator("#home").tap();
  await page.getByText(/^Rendirse/).tap();
  await page.getByText("Te rendiste").waitFor();
  // The Revancha button is the offer: no line explains the revancha.
  assert.doesNotMatch(
    await page.locator("section").innerText(),
    /tiene revancha/,
  );
  // Without motion the cortinilla keeps its dress but nothing moves, and the
  // cut is a plain fade (fase 70).
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tap("Revancha");
  assert.equal(
    await page
      .locator("section h1")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  // Fase 68: the format was told once; this cortinilla only has the rule.
  assert.doesNotMatch(
    await page.locator(".regla").innerText(),
    /tiros por lado/,
  );
  assert.match(await page.locator(".regla").innerText(), /con todo/);
  await tap("¡A jugar!");
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  assert.equal(
    await page
      .locator("#corte")
      .evaluate((el) => getComputedStyle(el).animationName),
    "c-funde",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Fase 73: the revancha is a new pile (its own seed, not a rerun of the
  // one that beat you), and you open it.
  const rematch = (await read()).active;
  assert.notDeepEqual(rematch.table, ep.table);
  assert.notEqual(seedOf(rematch), seedOf(ep));
  assert.deepEqual(rematch.table, episode((await onAir()).tour).table);
  assert.equal((await read()).active.turn, 0);
  assert.match(await page.locator("p").innerText(), /Revancha · abres tú/);
  // Leaving for later keeps the show as it stood, apart from state.active,
  // and spends nothing; Canal 99 picks it up again.
  await page.locator("#home").tap();
  await tap("Salir y seguir después");
  assert.equal((await read()).active, null);
  // Fase 67: the main menu says a show is waiting, not only Jugar.
  assert.match(
    await page.locator("small.pendiente").innerText(),
    /A medio programa: 07:00 Súper Pancho/,
  );
  assert.deepEqual((await onAir()).parked.table, rematch.table);
  assert.deepEqual(seedOf((await onAir()).parked), seedOf(rematch));
  assert.equal((await onAir()).tour.again, 0, "la revancha sigue en curso");
  assert.match(await page.locator(".channel").innerText(), /PROGRAMA 1\//);
  // One datum, one place: the show already says who you play against.
  assert.doesNotMatch(await page.locator(".channel").innerText(), /Contra/);
  assert.equal(
    (await page.locator(".channel").innerText()).match(/Pancho/g).length,
    1,
  );
  await page.locator(".channel button").tap();
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  assert.deepEqual((await read()).active.table, rematch.table);
  assert.equal((await onAir()).parked, null);
  assert.match(
    await page.locator("p").innerText(),
    /De vuelta en Súper Pancho/,
  );
  await page.locator("#home").tap();
  await page.getByText(/^Rendirse/).tap();
  await page.getByText("Se cortó la señal").waitFor();
  // Fase 68: the cut signal speaks for itself.
  assert.doesNotMatch(await page.locator("section").innerText(), /derrotas/);
  assert.equal((await onAir()).tour, null);
  assert.equal((await read()).bag.length, owned);
  // Commercials: after a win before Tito, two sponsors; the one you keep
  // waits in the nav and is used on your turn.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("tazos.v1")),
      c = s.progress.canal99;
    c.tour = { id: 98, seed: 5, eps: ["pancho", "rocco", "tito"], at: 1 };
    s.active = null;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  });
  await page.reload();
  await tap("Jugar");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tap("Canal 99");
  assert.equal(await promo.getAttribute("data-show"), "rocco");
  assert.equal(
    await page.locator(".guia .now span").textContent(),
    shows.rocco.name,
  );
  assert.equal(
    await page
      .locator(".programacion")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await page.screenshot({ path: capture("programacion.png") });
  await tap("Seguir viendo");
  await page.getByText("Corte comercial").waitFor();
  assert.equal(
    await page
      .locator(".comerciales")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Fase 64: the product itself is the button; one button below confirms.
  assert.equal(await page.locator(".ads button.ad").count(), 2);
  assert.ok(await page.locator("section button.gold").isDisabled());
  const card = page.locator(".ads button.ad").first(),
    kept = await card.getAttribute("data-ad");
  const secondAd = page.locator(".ads button.ad").last();
  await secondAd.tap();
  const backdrop = page.locator(".spot-set");
  assert.equal(
    await backdrop.getAttribute("data-ad"),
    await secondAd.getAttribute("data-ad"),
  );
  await card.tap();
  assert.equal(await backdrop.getAttribute("data-ad"), kept);
  assert.equal(await secondAd.getAttribute("aria-pressed"), "false");
  assert.equal(await card.getAttribute("aria-pressed"), "true");
  await page.screenshot({ path: capture("patrocinador.png") });
  assert.match(
    await page.locator("section button.gold").innerText(),
    /^Llevarme/i,
  );
  assert.equal((await onAir()).tour.seen, undefined, "aún sin confirmar");
  await page.locator("section button.gold").tap();
  assert.equal((await onAir()).tour.seen, 1);
  assert.equal(await page.locator("#corte").getAttribute("class"), "regreso");
  assert.equal((await onAir()).tour.ad, kept);
  await tap("¡A jugar!");
  await page.waitForSelector("footer[hidden]", { state: "attached" });
  assert.equal((await read()).active.turn, 0);
  assert.match(await page.locator("#ad").getAttribute("class"), /ready/);
  await page.locator("#ad .sponsor-art").evaluate((img) => img.decode());
  await page.locator("#ad").tap();
  await page.locator("#ask .yes").tap();
  assert.equal((await read()).active.mods.canal99.ad, kept);
  assert.equal((await onAir()).tour.ad, null);
  assert.equal(await page.locator("#ad").getAttribute("aria-disabled"), "true");
  assert.match(await page.locator("#ad").innerText(), /al aire/i);
  assert.ok(
    await page.evaluate(() =>
      window.hapticCalls.some(
        (p) => JSON.stringify(p) === JSON.stringify([12, 28, 12]),
      ),
    ),
    "patrocinador confirmado",
  );
  // Tapping it again says what it waits for instead of doing nothing
  // (aria-disabled still takes the tap; Playwright needs force for it).
  await page.locator("#ad").tap({ force: true });
  assert.match(await page.locator("p").innerText(), /al aire/);
  await page.screenshot({ path: capture("comercial.png") });
  // Gallo: el poder solo vibra cuando se carga, incluso con movimiento reducido.
  const galloTour = { id: 100, seed: 5, eps: ["gallo", "tito"], at: 0 };
  const gallo = episode(galloTour);
  gallo.turn = 0;
  await page.evaluate(
    ({ m, tour }) => {
      const s = JSON.parse(localStorage.getItem("tazos.v1"));
      s.progress.canal99.tour = tour;
      s.active = m;
      localStorage.setItem("tazos.v1", JSON.stringify(s));
    },
    { m: gallo, tour: galloTour },
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator("#stack .bolt").waitFor();
  await page.getByRole("button", { name: /^Cargar/ }).tap();
  assert.equal((await read()).active.mods.charge.charge[0], 1);
  // Fase 68: the charge shows once, by your score; no chip, no read line.
  assert.match(await page.locator("output").innerText(), /TÚ 0 1\/2/);
  assert.doesNotMatch(await page.locator("output").innerText(), /CARGA/);
  assert.equal(await page.locator("#read").count(), 0);
  assert.ok(
    await page.evaluate(() =>
      window.hapticCalls.some(
        (p) => JSON.stringify(p) === JSON.stringify([16, 30, 24]),
      ),
    ),
    "carga real de Gallo",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // The farewell: all eight discovered, the channel says goodbye once and
  // the Elenco joins the album, safe for good.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    s.progress.canal99.found = [48, 49, 50, 51, 52, 53, 54, 55];
    s.progress.canal99.tour = null;
    s.active = null;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  });
  await page.reload();
  await tap("Jugar");
  await tap("Canal 99");
  await page.getByText("Fin de transmisión").waitFor();
  await tap("Apagar la tele");
  await page.getByText("Elenco de Canal 99").waitFor({ timeout: 5000 });
  const elenco = (await read()).bag.filter((d) => d.id === 56);
  assert.equal(elenco.length, 1);
  assert.ok(elenco[0].safe);
  await page.screenshot({ path: capture("despedida.png") });
  await tap("Sintonizar otra programación");
  assert.equal(await page.locator("section h1").innerText(), "Canal 99");
  // Profesor redraws the board when he speaks. Replay a first throw
  // that captures a piece, then verify both the save and the scoreboard.
  const labTour = { id: 99, seed: 5, eps: ["profesor", "tito"], at: 0 };
  const firstShot = episode(labTour);
  firstShot.turn = 0;
  firstShot.pending = {
    kind: 0,
    x: 0.625,
    z: 0,
    p: 0.9,
    angle: 0,
    tilt: 0.8,
    yaw: 0,
    pos: { x: 0, y: 12, z: 15 },
    rot: { x: 0, y: 0, z: 0, w: 1 },
  };
  await page.evaluate(
    ({ tour, active }) => {
      const s = JSON.parse(localStorage.getItem("tazos.v1"));
      s.progress.canal99.tour = tour;
      s.active = active;
      localStorage.setItem("tazos.v1", JSON.stringify(s));
    },
    { tour: labTour, active: firstShot },
  );
  await page.reload();
  await page.waitForFunction(() => {
    const m = JSON.parse(localStorage.getItem("tazos.v1")).active;
    return !m.pending && m.won[0].length > 0;
  });
  const resolved = (await read()).active;
  assert.equal(resolved.positions.length, resolved.table.length);
  assert.equal(resolved.table.length + resolved.won[0].length, 7);
  assert.match(await page.locator("header").innerText(), /TÚ [1-7]/i);
  // Profesor Desastre: a tie with copies on the table becomes a smaller pile
  // for the tiebreak; the pieces still on screen must not lose their faces.
  await page.evaluate((m) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    s.progress.canal99.tour = {
      id: 99,
      seed: 5,
      eps: ["profesor", "tito"],
      at: 0,
      rematch: true,
    };
    s.active = m;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, tied());
  await page.reload();
  await page.waitForFunction(
    () => /Tu turno/.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 15000 },
  );
  // A throw far to the side: a miss, and 0–0 after your sixth turn.
  const { width: vw, height: vh } = page.viewportSize();
  await touch("touchStart", vw / 2, vh * 0.74);
  await touch("touchMove", vw * 0.72, vh * 0.62);
  await touch("touchMove", vw * 0.9, vh * 0.5);
  await touch("touchEnd");
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("tazos.v1")).active?.fmt?.duel,
    null,
    { timeout: 30000 },
  );
  await page.waitForFunction(
    () => /Desempate · tú/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 10000 },
  );
  assert.equal((await read()).active.table.length, 7);
  await page.locator("#home").tap();
  await page.getByText(/^Rendirse/).tap();
  await page.waitForTimeout(400);
  // Settled early: the next shot, even a miss, closes the show with its
  // score instead of playing out turns that change nothing.
  await page.evaluate((m) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1")),
      c = s.progress.canal99;
    c.tour = { id: 97, seed: 5, eps: ["pancho", "tito"], at: 0 };
    s.active = m;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, settled());
  await page.reload();
  await page.waitForFunction(
    () => /Tu turno/.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 15000 },
  );
  await touch("touchStart", vw / 2, vh * 0.74);
  await touch("touchMove", vw * 0.72, vh * 0.62);
  await touch("touchMove", vw * 0.9, vh * 0.5);
  await touch("touchEnd");
  await page.getByText("¡Ya es tuyo!").first().waitFor({ timeout: 30000 });
  await page.waitForFunction(
    () => document.querySelector("section h1")?.innerText === "¡Ya es tuyo!",
    null,
    { timeout: 10000 },
  );
  assert.equal(
    await page.locator(".marcador").getAttribute("aria-label"),
    "Tú 4 · Pancho 0",
  );
  assert.equal((await onAir()).tour.at, 1);
  await page.screenshot({ path: capture("cierre.png") });
  // Fase 67: a manga that closes on Tito's show. Under its card the sign
  // does not say «Tu turno» while the new pile comes (the throw was ignored
  // without a word), the card tells the manga's score, and once the sign
  // says «Tu turno» the throw is taken.
  await page.evaluate((m) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1")),
      c = s.progress.canal99;
    c.tour = { id: 95, seed: 5, eps: ["pancho", "tito"], at: 1 };
    s.active = m;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, manga());
  await page.reload();
  await page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 15000 },
  );
  await touch("touchStart", vw / 2, vh * 0.74);
  await touch("touchMove", vw * 0.72, vh * 0.62);
  await touch("touchMove", vw * 0.9, vh * 0.5);
  await touch("touchEnd");
  await page.waitForSelector("#flash:not([hidden])", { timeout: 30000 });
  assert.match(await page.locator("#flash").innerText(), /MANGA PARA TI/i);
  assert.match(
    await page.locator("#flash").innerText(),
    /\d+–0 · MANGAS 1–0/i,
    "la tarjeta dice cómo quedó la manga",
  );
  assert.doesNotMatch(await page.locator("#turno").innerText(), /TU TURNO/i);
  await page.screenshot({ path: capture("manga.png") });
  await page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 15000 },
  );
  assert.equal((await read()).active.fmt.series.manga, 1);
  await touch("touchStart", vw / 2, vh * 0.74);
  await touch("touchMove", vw * 0.72, vh * 0.62);
  await touch("touchMove", vw * 0.9, vh * 0.5);
  await touch("touchEnd");
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("tazos.v1")).active?.fmt?.series
        ?.shots[0] === 1,
    null,
    { timeout: 30000 },
  );
  await page.locator("#home").tap();
  await page.getByText(/^Rendirse/).tap();
  await page.waitForTimeout(400);
  // Fase 69: El Show de Tito is the review of your Saturday. The cortinilla
  // is a live show with the three mangas of this schedule; each manga opens
  // with its card; the audience reacts to each shot; leaving for later and
  // coming back keeps the review; a match saved before the phase gets one.
  {
    const eps = ["pancho", "chicas", "rocco", "gallo", "tito"],
      review = { id: 94, seed: 31, eps, at: 4, seen: 4 },
      rules = plan(review);
    await page.evaluate((t) => {
      const s = JSON.parse(localStorage.getItem("tazos.v1"));
      s.progress.canal99.tour = t;
      s.progress.canal99.parked = null;
      s.active = null;
      localStorage.setItem("tazos.v1", JSON.stringify(s));
    }, review);
    await page.reload();
    await tap("Jugar");
    await tap("Canal 99");
    await tap("Seguir viendo");
    await page.getByText("¡Que empiece el show!").waitFor();
    assert.ok(
      await page.locator("section.envivo").isVisible(),
      "la cortinilla de Tito es un show en vivo",
    );
    assert.deepEqual(
      await page
        .locator(".repaso li span")
        .evaluateAll((li) => li.map((e) => e.firstChild.textContent)),
      rules.map((r) => repaso[r].name),
    );
    assert.match(await page.locator("section").innerText(), /EN VIVO/i);
    await page.screenshot({ path: capture("tito-show.png") });
    await tap("¡Que empiece el show!");
    await page.waitForSelector("#flash.manga:not([hidden])");
    assert.match(await page.locator("#flash").innerText(), /MANGA 1/i);
    assert.match(
      await page.locator("#flash").innerText(),
      new RegExp(repaso[rules[0]].name, "i"),
    );
    assert.ok(await page.locator("#tv.tito").isVisible(), "set de estudio");
    assert.deepEqual((await read()).active.mods.tito.plan, rules);
    await page.waitForFunction(
      () => /Tu turno/i.test(document.querySelector("#turno").textContent),
      null,
      { timeout: 15000 },
    );
    await touch("touchStart", vw / 2, vh * 0.74);
    await touch("touchMove", vw / 2, vh * 0.6);
    await touch("touchMove", vw / 2, vh * 0.42);
    await touch("touchEnd");
    await page.waitForSelector("#rating:not([hidden])", { timeout: 30000 });
    // The audience has no number: the score is the score.
    assert.doesNotMatch(await page.locator("#rating").innerText(), /\d/);
    await page.screenshot({ path: capture("tito-publico.png") });
    // Salir y seguir después keeps the review as it stood.
    await page.waitForFunction(
      () => /Tu turno/i.test(document.querySelector("#turno").textContent),
      null,
      { timeout: 30000 },
    );
    await page.waitForFunction(
      () => !document.querySelector("section:not([hidden])"),
    );
    await page.locator("#home").tap();
    assert.equal(await page.locator(".repaso li").count(), 3);
    assert.equal(await page.locator(".repaso .now").count(), 1);
    await tap("Salir y seguir después");
    assert.deepEqual((await onAir()).parked.mods.tito.plan, rules);
    await page.reload();
    await tap("Jugar");
    await tap("Canal 99");
    await page.waitForSelector("footer[hidden]", { state: "attached" });
    assert.match(await page.locator("p").innerText(), /De vuelta en El Show/);
    assert.deepEqual((await read()).active.mods.tito.plan, rules);
    // A Tito match saved before fase 69 (no review) gets this one.
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem("tazos.v1"));
      delete s.active.mods.tito.plan;
      localStorage.setItem("tazos.v1", JSON.stringify(s));
    });
    await page.reload();
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("tazos.v1")).active?.mods?.tito?.plan
          ?.length === 3,
      null,
      { timeout: 30000 },
    );
    assert.deepEqual((await read()).active.mods.tito.plan, rules);
    // Fin de transmisión: the tube closes in from the edges a bit more
    // between shots, never over the tower in the middle nor your hand.
    const fin = (shots) => {
      const m = episode(review);
      m.turn = 0;
      m.fmt.series = { manga: 2, shots, pts: [0, 0], mangas: [1, 1] };
      return m;
    };
    const frame = () =>
      page.evaluate(() => {
        const el = document.querySelector("#tv"),
          v = (k) => parseFloat(el.style.getPropertyValue(k)) || 0;
        return {
          fin: el.classList.contains("fin"),
          l: v("--l"),
          r: v("--r"),
          t: v("--t"),
          b: v("--b"),
          k: v("--k"),
        };
      });
    const sizes = [];
    for (const shots of [
      [0, 0],
      [2, 2],
    ]) {
      await page.evaluate((m) => {
        const s = JSON.parse(localStorage.getItem("tazos.v1"));
        s.active = m;
        localStorage.setItem("tazos.v1", JSON.stringify(s));
      }, fin(shots));
      await page.reload();
      await page.waitForFunction(
        () => /Tu turno/i.test(document.querySelector("#turno").textContent),
        null,
        { timeout: 15000 },
      );
      const f = await frame();
      assert.ok(f.fin, "Fin de transmisión apaga la tele");
      const S = Math.min(vw * 0.16, vh * 0.075);
      // The tower stands in the middle: the frame stops short of it.
      assert.ok(f.l < vw / 2 - S && f.r < vw / 2 - S, JSON.stringify(f));
      assert.ok(f.t < vh * 0.45 - S, JSON.stringify(f));
      // Your launcher is held at 74% of the height.
      assert.ok(f.b <= vh * (1 - 0.742) - S, JSON.stringify(f));
      sizes.push(f.l + f.r + f.t + f.b);
    }
    assert.ok(sizes[1] > sizes[0], "se apaga más entre tiros: " + sizes);
    await page.screenshot({ path: capture("tito-fin.png") });
    // Without motion the static stands still.
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await page.evaluate(
        () =>
          getComputedStyle(document.querySelector("#tv .apagon"), "::after")
            .animationName,
      ),
      "none",
    );
    await page.emulateMedia({ reducedMotion: null });
    // Fase 72: a tazo in hand is drawn with its own finish, always. When a
    // manga closed, the turn passed before the held tazo caught up: your
    // tazo showed on Tito's metal for a moment (and his on your plastic).
    // The last shots of manga 1, yours and Tito's, cross that moment.
    {
      const m = episode(review);
      m.turn = 0;
      Object.assign(m.fmt.series, { manga: 0, shots: [2, 2], pts: [0, 0] });
      await page.evaluate((m) => {
        const s = JSON.parse(localStorage.getItem("tazos.v1"));
        s.active = m;
        localStorage.setItem("tazos.v1", JSON.stringify(s));
      }, m);
      await page.reload();
      await page.waitForFunction(
        () => /Tu turno/i.test(document.querySelector("#turno").textContent),
        null,
        { timeout: 15000 },
      );
      await page.evaluate(() => (window.__discs = []));
      await touch("touchStart", vw / 2, vh * 0.74);
      await touch("touchMove", vw / 2, vh * 0.6);
      await touch("touchMove", vw / 2, vh * 0.42);
      await touch("touchEnd");
      const tito = "c" + shows.tito.id; // su llave de arte (src/artkeys.js)
      // Tito's turn, then yours again: manga 2 or, tied, the tiebreak.
      await page.waitForFunction(
        (id) => window.__discs.some((f) => f.some((d) => d[2] && d[0] === id)),
        tito,
        { timeout: 30000 },
      );
      await page.waitForFunction(
        () =>
          /Tu turno|Desempate · tú/i.test(
            document.querySelector("#turno").textContent,
          ),
        null,
        { timeout: 45000 },
      );
      const looks = await page.evaluate(() => {
        const seen = {};
        for (const f of window.__discs)
          for (const [i, style, hand] of f)
            if (hand) (seen[i] ??= []).includes(style) || seen[i].push(style);
        window.__discs = undefined;
        return seen;
      });
      assert.deepEqual(looks[tito], [2], "Tito siempre en metal");
      // Yours and his, each with one finish from start to end.
      assert.ok(Object.keys(looks).length >= 2, JSON.stringify(looks));
      for (const [i, styles] of Object.entries(looks))
        assert.equal(styles.length, 1, "un acabado por tazo en mano: " + i);
    }
    await page.locator("#home").tap();
    await page.getByText(/^Rendirse/).tap();
    await page.waitForTimeout(400);
    // Fase 71: the revancha is a new review. Its cortinilla lists the new
    // mangas 1 and 2 (Fin de transmisión stays), the match carries them and
    // a reload mid-revancha keeps them.
    const rerun = plan({ ...review, again: review.at });
    assert.notDeepEqual(rerun.slice(0, 2), rules.slice(0, 2));
    assert.equal(rerun[2], rules[2]);
    await tap("Revancha");
    await page.getByText("¡Que empiece el show!").waitFor();
    assert.deepEqual(
      await page
        .locator(".repaso li span")
        .evaluateAll((li) => li.map((e) => e.firstChild.textContent)),
      rerun.map((r) => repaso[r].name),
    );
    await tap("¡Que empiece el show!");
    await page.waitForSelector("#flash.manga:not([hidden])");
    assert.match(
      await page.locator("#flash").innerText(),
      new RegExp(repaso[rerun[0]].name, "i"),
    );
    assert.deepEqual((await read()).active.mods.tito.plan, rerun);
    // Fase 73: and its own pile and host draws, kept across a reload.
    const rematch = (await read()).active,
      firstTry = episode(review);
    assert.notEqual(seedOf(rematch), seedOf(firstTry));
    assert.notDeepEqual(rematch.table, firstTry.table);
    await page.reload();
    await page.waitForFunction(
      () => /Tu turno/i.test(document.querySelector("#turno").textContent),
      null,
      { timeout: 15000 },
    );
    assert.deepEqual((await read()).active.mods.tito.plan, rerun);
    assert.equal(seedOf((await read()).active), seedOf(rematch));
    assert.deepEqual((await read()).active.fmt.box, rematch.fmt.box);
    assert.deepEqual((await read()).active.table, rematch.table);
    await page.locator("#home").tap();
    await page.getByText(/^Rendirse/).tap();
    await page.waitForTimeout(400);
  }
  // Beating Tito wins the schedule: that screen comes before the bag, and
  // Tito's HUD counts the shots of the manga.
  await page.evaluate((m) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    // Fase 67: a sponsor still in the slot when the schedule ends.
    s.progress.canal99.tour = {
      id: 96,
      seed: 5,
      eps: ["pancho", "tito"],
      at: 1,
      ad: "rayos",
    };
    s.active = m;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, finale());
  await page.reload();
  await page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 15000 },
  );
  // Canal 99 teaches nothing over the table once a show was won.
  assert.ok(await page.locator("#coach").isHidden());
  assert.match(
    await page.locator("output").innerText(),
    /MANGA 3\/3 · 1–1 · TIRO 3\/3/,
  );
  await touch("touchStart", vw / 2, vh * 0.74);
  await touch("touchMove", vw * 0.72, vh * 0.62);
  await touch("touchMove", vw * 0.9, vh * 0.5);
  await touch("touchEnd");
  await page.getByText("¡Ganaste el sábado!").waitFor({ timeout: 30000 });
  // Fase 69: the end of the show, with its lights.
  assert.ok(await page.locator("section.envivo").isVisible());
  assert.equal(await page.locator(".guia .done").count(), 2);
  assert.equal(await page.locator(".guia .done em").count(), 0);
  assert.equal(await page.locator(".guia .now").count(), 0);
  assert.match(await page.locator("section").innerText(), /uno de ellos/);
  // Fase 67: the slot does not outlive the schedule, and it says so.
  assert.match(
    await page.locator("section").innerText(),
    /Rayos X se quedó sin usar/,
  );
  await page.screenshot({ path: capture("sabado.png") });
  await tap("Abrir tu premio");
  await page.getByText("¡Tu premio!").waitFor();
  await tap("Saltar");
  assert.equal((await onAir()).prize.opened, true);
  // Fase 66: the prize is one of the shows played (Pancho or Tito here).
  {
    const s = await read(),
      d = s.bag.find((o) => o.uid === s.progress.canal99.prize.uid);
    assert.ok([48, 55].includes(d.id), "premio de lo jugado: " + d.id);
  }
  // A prize decided but never opened waits in its bag, even after a reload.
  const finishIds = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    const ids = [s.next, s.next + 1];
    for (const copy of [{ k: 2 }, { k: 0, holo: true }]) {
      s.bag.push({
        id: 0,
        ...copy,
        uid: s.next++,
        got: { how: "pack", at: 0 },
      });
    }
    s.bag.push({ id: 55, k: 0, uid: s.next, got: { how: "canal", at: 0 } });
    s.progress.canal99.prize = { tour: 9, uid: s.next++, opened: false };
    localStorage.setItem("tazos.v1", JSON.stringify(s));
    return ids;
  });
  await page.reload();
  await page.getByText("¡Tu premio!").waitFor();
  await tap("Saltar");
  assert.equal(await page.locator("section h1").innerText(), "Tito");
  assert.equal((await onAir()).prize.opened, true);
  await tap("Ver en el álbum");
  assert.equal(await page.locator(".vitrina .lent").count(), 1);
  assert.match(await page.locator(".copies").innerText(), /Lenticular/);
  // Read actual pixels: a failed shader can leave the CSS thumbnail visible.
  await tap("Volver al álbum");
  await page.locator('#grid [data-id="0"]').tap();
  const prints = [];
  for (const uid of finishIds) {
    await page.locator(`.copies [data-uid="${uid}"]`).tap();
    const face = page.locator(".vitrina .front canvas");
    const sample = () => face.evaluate((c) => c.toDataURL("image/png"));
    const before = await sample();
    await face.scrollIntoViewIfNeeded();
    const box = await face.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6);
    assert.notEqual(await sample(), before, "el reflejo responde al arrastre");
    await page.mouse.up();
    prints.push(before);
  }
  assert.equal(new Set(prints).size, 2, "Cristal y Cromo son distintos");
  assert.deepEqual(errors, []);
  await page.close();
  // A new player can opt out before the very first throw.
  const intro = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  });
  intro.on("pageerror", (e) => errors.push(e.message));
  await intro.goto(
    new URL("../../Tazos.html", import.meta.url).href + "?prueba",
  );
  await intro.getByText("Calentar · aprende a tirar").tap();
  await intro.getByRole("button", { name: "Apagar tutorial" }).tap();
  assert.ok(await intro.locator("#coach").isHidden());
  await intro.reload();
  await intro.getByText("Jugar", { exact: true }).tap();
  await intro.getByText("Calentar", { exact: true }).tap();
  await intro.waitForSelector("footer:not([hidden])");
  assert.ok(
    await intro.locator("#coach").isHidden(),
    "se recuerda al recargar",
  );
  await intro.reload();
  await intro.locator(".gear").tap();
  await intro.getByText("Tutorial: no", { exact: true }).tap();
  await intro.getByText("Volver", { exact: true }).tap();
  await intro.getByText("Jugar", { exact: true }).tap();
  await intro.getByText("Calentar", { exact: true }).tap();
  await intro.locator("#tip-next").tap();
  assert.equal(await intro.locator("#coach").getAttribute("data-step"), "1");
  await intro.close();
  // The free pack's 24 h wait, without ?prueba, on a fake clock so the
  // countdown can be run forward.
  const start = Date.UTC(2026, 11, 26, 18),
    timed = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
  timed.on("pageerror", (e) => errors.push(e.message));
  await timed.clock.install({ time: start });
  await timed.goto(new URL("../../Tazos.html", import.meta.url).href);
  const saved = () =>
      timed.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1"))),
    // Rewrites the save against the page's (fake) clock, then reloads.
    edit = async (body) => {
      await timed.evaluate((body) => {
        const s = JSON.parse(localStorage.getItem("tazos.v1"));
        new Function("s", "now", body)(s, Date.now());
        localStorage.setItem("tazos.v1", JSON.stringify(s));
      }, body);
      await timed.reload();
      await timed.locator(".dock").waitFor();
    },
    free = timed.locator(".dock button").nth(1);
  // A new player has one waiting: a clear signal.
  await free.waitFor();
  assert.equal(await free.getAttribute("class"), "ready");
  assert.match(await free.innerText(), /¡Gratis!/);
  await free.tap();
  await timed.locator(".packet").waitFor();
  assert.ok((await saved()).last - start < 60000);
  // Reloading while the pack is still sealed does not give it back.
  await timed.reload();
  await timed.locator(".dock").waitFor();
  assert.equal(await free.getAttribute("class"), "later");
  assert.match(await free.innerText(), /en 24 h/);
  assert.equal(
    await free.getAttribute("aria-label"),
    "Siguiente sobre en 24 h",
  );
  await free.tap();
  assert.equal(await timed.locator(".packet").count(), 0);
  // The album says it in its own action bar, once.
  await timed.locator(".dock button").first().tap();
  const albumPack = timed.locator(".actions button").first();
  assert.equal(await albumPack.innerText(), "Sobre en 24 h");
  assert.equal(await albumPack.getAttribute("class"), "later");
  // 5 h 12 min left, and the countdown turns into the pack when it ends.
  await edit("s.last = now - 86400000 + (5 * 60 + 12) * 60000");
  assert.match(await free.innerText(), /en 5 h 12 min/);
  await edit("s.last = now - 86400000 + 60000");
  assert.match(await free.innerText(), /en 1 min/);
  await timed.clock.runFor(61000);
  assert.equal(await free.getAttribute("class"), "ready");
  // A clock set back a year waits a day at most, not a year.
  await edit("s.last = now + 365 * 86400000");
  assert.match(await free.innerText(), /en 24 h/);
  assert.ok(
    await timed.evaluate(
      () => JSON.parse(localStorage.getItem("tazos.v1")).last <= Date.now(),
    ),
  );
  // F4: a v2 save without timer that never opened a pack has it ready.
  await edit("s.version = 2; delete s.timer; delete s.last");
  assert.equal(await free.getAttribute("class"), "ready");
  // The album opens it too.
  await timed.locator(".dock button").first().tap();
  assert.equal(await albumPack.innerText(), "Abrir sobre");
  await albumPack.tap();
  await timed.locator(".packet").waitFor();
  assert.equal((await saved()).timer, 1);
  assert.ok((await saved()).last >= start);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
