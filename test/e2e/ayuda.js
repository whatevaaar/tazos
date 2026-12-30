// Los primeros tiros de una cuenta nueva (Playwright, Tazos.html): la mano que
// enseña a lanzar, el error de soltar sin impulso, el canto en su momento y,
// en Canal 99, el último tiro y por qué se perdió. A 390×844 y 320×568.
//
// node test/e2e/ayuda.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mesa, mesas } from "./canal-mesas.js";
import { imita } from "./mano.js";
import { url as sitio } from "./sitio.js";
import { textos } from "../../src/ayuda.js";
import { fresh } from "../../src/collection.js";
import { round } from "../../src/match/rules.js";
import { seeded } from "../../src/rng.js";
import { migrate } from "../../src/save.js";

const url = sitio + "?prueba";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const done = (s) => console.log("ok ·", s);

async function open({ w, h, save, still = false }) {
  const context = await browser.newContext({
      viewport: { width: w, height: h },
      hasTouch: true,
      isMobile: true,
      reducedMotion: still ? "reduce" : "no-preference",
    }),
    page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (save)
    await page.addInitScript(
      (s) => (localStorage["tazos.v1"] ??= s),
      JSON.stringify(save),
    );
  const booted = () =>
    page.waitForSelector("#boot", { state: "detached", timeout: 60000 });
  await page.goto(url);
  await booted();
  const session = await context.newCDPSession(page);
  // El dedo, con el reloj fijo: puntos [x, y, segundos] en partes de la mesa.
  const finger = async (points) => {
    const at = 1_800_000_000;
    for (const [i, [x, y, t]] of points.entries())
      await session.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [{ x: x * w, y: y * h }],
        timestamp: at + t,
      });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
      timestamp: at + points.at(-1)[2] + (points.at(-1)[3] ?? 0.01),
    });
  };
  const seen = () =>
    page.evaluate(() => {
      const [mano, coach] = ["#mano", "#coach"].map((q) =>
        document.querySelector(q),
      );
      return [
        mano.hidden ? null : mano.className,
        coach.hidden ? null : coach.textContent,
      ];
    });
  return {
    ...{ page, errors, finger, seen, booted },
    close: () => context.close(),
    read: () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1"))),
    shown: (que) => page.waitForSelector(`#mano.${que}:not([hidden])`),
    tiros: async () =>
      +(await page.locator("output").innerText()).match(/TIROS\s+(\d+)/)[1],
    // La tarjeta no tapa la torre ni se sale.
    fits: () =>
      page.evaluate(() => {
        const r = document.querySelector("#coach").getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.top >= 0;
      }),
    click: (text) =>
      page
        .locator("section button")
        .getByText(text)
        .first()
        .evaluate((b) => b.click()),
  };
}
// Una cuenta que ya sabe lanzar y ganó tantas, con una torre enfrente.
// abre: nadie ha tirado todavía.
function ganador(ganadas, ayuda = {}, abre = false) {
  const s = {
    ...migrate(fresh(seeded(1)), seeded(1)),
    ...{ warmed: true, coach: 9, foe: "memo", ayuda: { canto: 1, ...ayuda } },
  };
  s.stats["matches.won"] = ganadas;
  s.active = { ...round(s.bag.slice(1, 4), s.bag.slice(4, 7)), rival: "memo" };
  if (!abre) delete s.active.opening;
  return s;
}
// Agarra de `y`, impulsa y suelta en movimiento.
const flick = (y = 0.77, dx = 0.45) => [
  [0.5, y, 0],
  [0.5 + dx / 2, y - 0.09, 0.03],
  [0.5 + dx, y - 0.2, 0.06],
];

try {
  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ]) {
    const t = await open({ w, h });
    await t.page.getByText("Aprende a tirar").tap();
    await t.shown("tiro");
    assert.deepEqual(await t.seen(), ["tiro", textos.tiro]);
    assert.ok(await t.fits());

    // Lo del tester: agarrarla y soltarla.
    await t.finger([[0.5, 0.74, 0]]);
    assert.deepEqual(await t.seen(), ["tiro", textos.quieta]);
    // Jalarla para atrás, como resortera.
    await t.finger([
      [0.5, 0.74, 0],
      [0.5, 0.85, 0.05],
    ]);
    assert.deepEqual(await t.seen(), ["tiro", textos.abajo]);
    // Subirla, frenar y soltarla.
    await t.finger([
      [0.5, 0.77, 0],
      [0.5, 0.6, 0.05, 0.6],
    ]);
    assert.deepEqual(await t.seen(), ["tiro", textos.frena]);
    assert.equal(await t.tiros(), 0, "nada de eso gasta tiro");
    // Arrepentirse no es un error: se calla y vuelve si te quedas quieto.
    await t.finger([
      [0.5, 0.77, 0],
      [0.5, 0.6, 0.05],
      [0.5, 0.77, 0.4],
    ]);
    assert.deepEqual(await t.seen(), [null, null]);
    await t.shown("tiro");
    assert.deepEqual(await t.seen(), ["tiro", textos.tiro]);
    done(`${w}×${h}: soltar sin impulso no gasta y enseña otra vez`);

    // Tres buenos, agarrados de en medio (casi planos), a un lado.
    for (let n = 1; n <= 3; n++) {
      await t.finger(flick(0.735));
      assert.deepEqual(await t.seen(), [null, null], "se quita al tirar");
      await t.page.waitForFunction(
        (n) =>
          document
            .querySelector("output")
            .innerText.match(/TIROS\s+(\d+)/)?.[1] === String(n) &&
          !document.querySelector("p").textContent.includes("Reto"),
        n,
        { timeout: 30000 },
      );
      await t.page.waitForFunction(() =>
        /Racha/.test(document.querySelector("p").textContent),
      );
      if (n < 3)
        await t.finger([
          [0.5, 0.77, 0],
          [0.5, 0.6, 0.05],
          [0.5, 0.77, 0.4],
        ]);
    }
    await t.shown("canto");
    assert.deepEqual(await t.seen(), ["canto", textos.canto]);
    assert.ok(await t.fits());
    await t.finger(flick(0.785));
    await t.page.waitForFunction(
      () => JSON.parse(localStorage["tazos.v1"]).ayuda.canto,
    );
    const s = await t.read();
    assert.ok(s.coach >= 4);
    await t.page.waitForTimeout(6000);
    assert.deepEqual(await t.seen(), [null, null], "y ya no vuelve");
    done(`${w}×${h}: tres buenos, el canto una vez y se acabó`);

    // Pedirla desde Ajustes.
    await t.page.reload();
    await t.booted();
    await t.page.locator(".gear").tap();
    await t.click("Cómo se lanza");
    assert.equal(await t.page.locator(".ensayo.tiro .mano").count(), 1);
    await t.click("Ver el canto");
    assert.equal(await t.page.locator(".ensayo.canto .lupa").count(), 1);
    await t.click("Volver");
    assert.equal(await t.page.locator("section h1").textContent(), "Ajustes");
    assert.deepEqual(t.errors, []);
    await t.close();
    done(`${w}×${h}: las dos demostraciones desde Ajustes`);

    // Canal 99 también enseña, si ahí empiezas; y con movimiento reducido la
    // figura está quieta.
    const nuevo = mesa("rocco");
    delete nuevo.coach;
    nuevo.warmed = false;
    nuevo.ayuda = { canto: 0 };
    const c = await open({ w, h, save: nuevo, still: true });
    await c.shown("tiro");
    assert.equal(
      await c.page.evaluate(
        () =>
          document.querySelector("#mano").getAnimations({ subtree: true })
            .length,
      ),
      0,
    );
    await c.finger([[0.5, 0.74, 0]]);
    assert.equal((await c.read()).active?.pending ?? null, null);
    // El tablero cabe y no pisa el letrero.
    assert.ok(
      await c.page.evaluate(() => {
        const r = (q) => document.querySelector(q).getBoundingClientRect(),
          boxes = [...document.querySelectorAll(".lado")].map((e) =>
            e.getBoundingClientRect(),
          );
        return (
          r("#turno").right <= boxes[0].left &&
          !document.querySelector(".fichas i") &&
          boxes.every((box) => box.height <= 48) &&
          boxes[1].bottom <= r("nav").top &&
          boxes[0].right <= boxes[1].left &&
          boxes[1].right <= innerWidth
        );
      }),
    );
    // Desde la pausa, y de vuelta a la pausa.
    await c.page.locator("#home").evaluate((b) => b.click());
    await c.click("¿Cómo se lanza?");
    await c.click("Volver");
    assert.equal(await c.page.locator("section h1").textContent(), "Pausa");
    assert.deepEqual(c.errors, []);
    await c.close();
    done(`${w}×${h}: Canal 99 enseña y la pausa la vuelve a mostrar`);

    // Ya ganó dos: se le presenta el martillazo, en su turno y una vez; al
    // tirarlo (agarre arriba, hasta el centro de la torre) sale con su
    // técnica y no cuenta como mal inclinado.
    // Al abrir no sale: ahí voltea dos a lo más. Sale en el siguiente turno.
    const v = await open({ w, h, save: ganador(2, {}, true) });
    await v.page.waitForFunction(() =>
      /tu turno/i.test(document.querySelector("#turno").textContent),
    );
    assert.deepEqual(await v.seen(), [null, null], "al abrir, nada");
    // Memo, con la fuerza más baja que tiene: no voltea y la torre sigue.
    await v.page.evaluate(() => (Math.random = () => 0.01));
    await v.finger(flick(0.735));
    await v.page.waitForSelector("#coach:not([hidden])");
    const { active, ayuda } = await v.read();
    assert.ok(!active.opening && !active.turn, "ya abrió y te toca otra vez");
    assert.equal(ayuda.tecnicas, undefined, "abrir no la gasta");
    assert.deepEqual(await v.seen(), [null, textos.martillo]);
    assert.ok(await v.fits());
    await v.finger([
      [0.5, 0.705, 0],
      [0.5, 0.6, 0.05],
      [0.5, 0.49, 0.1],
    ]);
    await v.page.waitForFunction(
      () => JSON.parse(localStorage["tazos.v1"]).ayuda.tecnicas === 1,
    );
    const { pending } = (await v.read()).active;
    assert.ok(pending.stroke > 0.7 && !pending.first, "martillazo");
    assert.deepEqual(v.errors, []);
    await v.close();
    // Con cuatro, el barrido: se agarra debajo de la chapa y ahí sí empieza.
    const g = await open({ w, h, save: ganador(4, { tecnicas: 1 }) });
    await g.page.waitForSelector("#coach:not([hidden])");
    assert.deepEqual(await g.seen(), [null, textos.barrido]);
    assert.ok(await g.fits());
    await g.finger([
      [0.5, 0.85, 0],
      [0.5, 0.75, 0.05],
      [0.5, 0.64, 0.1],
    ]);
    await g.page.waitForFunction(
      () => JSON.parse(localStorage["tazos.v1"]).ayuda.tecnicas === 2,
    );
    assert.ok((await g.read()).active.pending.stroke < -0.7, "barrido");
    assert.deepEqual(g.errors, []);
    await g.close();
    done(`${w}×${h}: las técnicas, de una en una y ya que ganaste`);

    // Con dos torres, la mano se va a una, y ese gesto la voltea.
    const dos = mesa("mugre", { opening: true });
    delete dos.coach;
    dos.warmed = false;
    dos.ayuda = { canto: 0 };
    const d = await open({ w, h, save: dos });
    assert.ok((await imita(d.page)) > 0, "volteó");
    assert.deepEqual(d.errors, []);
    await d.close();
    done(`${w}×${h}: hacer lo que hace la mano voltea, con dos torres`);

    // El último tiro se anuncia; al perder, primero por qué.
    const f = await open({ w, h, save: mesas.pierde() });
    await f.page.waitForSelector("#flash.ultimo:not([hidden])");
    assert.match(
      await f.page.locator("#flash").innerText(),
      /ÚLTIMO TIRO!\s+Con 1 empatas, con 2 ganas/i,
    );
    assert.match(await f.page.locator("#turno").innerText(), /Último tiro/i);
    await f.finger(flick(0.74, 0.37));
    await f.page.waitForSelector("section:not([hidden]) .porque", {
      timeout: 30000,
    });
    assert.equal(
      await f.page.evaluate(() => {
        const [h1, first] = document.querySelector("section").children;
        return h1.textContent + " | " + first.textContent;
      }),
      "Perdiste | Se acabaron los tiros y quedaste 0 a 1.",
    );
    assert.deepEqual(f.errors, []);
    await f.close();
    done(`${w}×${h}: el último tiro y por qué perdiste`);
  }
} finally {
  await browser.close();
}
