// Canal 99 al aire, momento por momento (Playwright, Tazos.html), desde mesas
// preparadas (canal-mesas.js): basta un tiro para llegar a cada uno. Cada caso
// se reporta aparte; al final falla si alguno falló.
//
// - Vicky: pregunta, aguanta una recarga, se rechaza o repite; ellas repiten
//   sin preguntar.
// - Rebobín, la copia del Profesor y un volteo que deja seguir.
// - Tito: la manga que cierra (con ☰ a medio cambio y con recarga), el
//   desempate y el cierre, con el premio que espera sin abrir.
// - El patrocinador: guardado, usado, y qué pasa con el que no se estrenó.
// - Ganar y perder: la programación avanza una vez, y sigue por el corte
//   comercial, la cortinilla y la mesa.
//
// node test/e2e/canal99.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { url as sitio } from "./sitio.js";
import { mesas } from "./canal-mesas.js";
import { draw } from "../../src/rng.js";
import { MARCA, marca } from "../../src/modes/canal99/marca.js";

const url = sitio + "?prueba";
const W = 390,
  H = 844;
// El tiro que falla y uno a la pila (de dónde a dónde), y los segundos entre
// dos toques.
const LADO = [
  [195, 625],
  [340, 560],
];
const A_LA_PILA = [
  [195, 640],
  [195, 600],
  [195, 560],
  [197, 522],
];
const PASO = 0.01;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});

function prime({ save, rng }) {
  if (localStorage.getItem("tazos.v1") == null)
    localStorage.setItem("tazos.v1", save);
  const step = new Function(`return ${rng}`)(),
    box = { s: 7 };
  Math.random = () => step(box);
  window.__writes = [];
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "tazos.v1") window.__writes.push(String(v));
    return set.call(this, k, v);
  };
}
async function open(save) {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    hasTouch: true,
    isMobile: true,
    // Sin cámara lenta ni vuelo del rival: los mismos caminos, antes.
    reducedMotion: "reduce",
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, {
    save: JSON.stringify(save),
    rng: draw.toString(),
  });
  const booted = () =>
    page.waitForSelector("#boot", { state: "detached", timeout: 60000 });
  await page.goto(url);
  await booted();
  const text = (q) => page.locator(q).evaluate((e) => e.textContent.trim()),
    read = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1"))),
    // El DOM y no un tap: después de un tiro por CDP, Chromium descarta el
    // clic sintético (ver club.js).
    click = (q) =>
      page
        .locator(q)
        .first()
        .evaluate((b) => b.click());
  return {
    ...{ context, page, errors, text, read, click },
    match: async () => (await read()).active,
    canal: async () => (await read()).progress.canal99,
    writes: () => page.evaluate(() => window.__writes.length),
    press: (name) =>
      page
        .locator("section button")
        .getByText(name, { exact: true })
        .first()
        .evaluate((b) => b.click()),
    title: () => text("section h1"),
    // Lo que se toca o se lee de la pantalla y quedó fuera del teléfono.
    outside: () =>
      page.evaluate(() =>
        [...document.querySelectorAll("section :is(button, h1, small, .placa)")]
          .map((b) => [b.textContent, b.getBoundingClientRect()])
          .filter(
            ([, r]) =>
              r.width &&
              (r.top < 0 ||
                r.left < 0 ||
                r.bottom > innerHeight ||
                r.right > innerWidth),
          )
          .map(([text, r]) => text + " " + JSON.stringify(r)),
      ),
    reload: async () => {
      await page.reload();
      await booted();
    },
    // El letrero y un selector visible.
    sign: (re) =>
      page.waitForFunction(
        (re) =>
          new RegExp(re, "i").test(document.querySelector("#turno").innerText),
        re,
        { timeout: 20000 },
      ),
    shown: (q) => page.locator(q).waitFor({ timeout: 20000 }),
    line: (re) =>
      page.waitForFunction(
        (re) => new RegExp(re).test(document.querySelector("p").textContent),
        re,
        { timeout: 20000 },
      ),
    // Tu tiro con el reloj fijo, el mismo en cada corrida: hacia un lado, o por
    // los puntos de `path`.
    miss: async (...path) => {
      await page.waitForFunction(
        () =>
          /Tu turno|tú|Último/i.test(
            document.querySelector("#turno").innerText,
          ),
        null,
        { timeout: 20000 },
      );
      const session = await context.newCDPSession(page),
        at = 1_800_000_000,
        touch = (type, x, y, dt) =>
          session.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: type === "touchEnd" ? [] : [{ x, y }],
            timestamp: at + dt,
          });
      const [from, ...rest] = path.length ? path : LADO;
      await touch("touchStart", ...from, 0);
      for (const [i, to] of rest.entries())
        await touch("touchMove", ...to, PASO * (i + 1));
      await touch("touchEnd", 0, 0, PASO * (rest.length + 1));
      await page.waitForFunction(() =>
        window.__writes.some((w) => JSON.parse(w).active?.pending),
      );
    },
  };
}

// Reconstruir el mundo normaliza los giros: iguales hasta el milésimo.
const near = (m) =>
  m.positions.map(({ p, q }) =>
    [...Object.values(p), q.w, q.x, q.y, q.z].map((n) => n.toFixed(2)),
  );
const failed = [];
const t0 = Date.now();
async function test(name, save, body) {
  const t = await open(save);
  try {
    await body(t);
    assert.deepEqual(t.errors, []);
    console.log(`✔ ${name} (${Date.now() - t0} ms)`);
  } catch (e) {
    failed.push(name);
    console.log(`✖ ${name}\n  ${e.message.split("\n").join("\n  ")}`);
    console.log("  errores de la página:", t.errors);
  } finally {
    await t.context.close();
  }
}

try {
  await test(
    "Vicky pregunta, aguanta una recarga y se rechaza",
    mesas.vicky(),
    async (t) => {
      await t.miss();
      await t.shown("#ask");
      assert.match(await t.text("#ask span"), /^Vicky: ¿repites tu tiro\?/);
      assert.equal(await t.text("#turno"), "Vicky: ¿repites?");
      const asked = await t.match();
      assert.ok(asked.pending, "el tiro sigue por decidir");
      await t.reload();
      await t.shown("#ask");
      assert.equal(await t.text("#ask .yes"), "Repetir");
      assert.deepEqual((await t.match()).pending, asked.pending);
      await t.click("#ask .no");
      assert.ok(await t.page.locator("#ask").isHidden());
      const m = await t.match();
      assert.equal(m.pending, null);
      assert.equal(m.turn, 1);
      assert.deepEqual(m.fmt.shots, [1, 0]);
      assert.deepEqual(m.mods.vicky.used, [-1, -1], "rechazar no la gasta");
    },
  );
  const v = mesas.vicky();
  await test("Vicky repite tu tiro, una vez por ronda", v, async (t) => {
    await t.miss();
    await t.shown("#ask");
    const n = (await t.match()).positions;
    await t.click("#ask .yes");
    assert.equal(await t.text("p"), "Vicky borró el tiro · Tú repite");
    const m = await t.match();
    assert.equal(m.turn, 0);
    assert.deepEqual(m.fmt.shots, [0, 0]);
    assert.deepEqual(m.table, v.active.table);
    assert.deepEqual(near(m), near({ positions: n }), "la mesa, como estaba");
    assert.equal(m.mods.vicky.used[0], 1);
    await t.page.evaluate(() => (window.__writes.length = 0));
    await t.miss();
    await t.sign("Su turno");
    assert.ok(await t.page.locator("#ask").isHidden(), "ya no se ofrece");
    assert.deepEqual((await t.match()).fmt.shots, [1, 0]);
  });
  await test(
    "Vicky repite el tiro de ellas sin preguntar",
    mesas.ellas(),
    async (t) => {
      await t.line("^Vicky borró el tiro · Vicky repite");
      // Ella vuelve a tirar enseguida: se compara lo que se guardó al borrar
      // con lo guardado al soltar el tiro borrado.
      const [shot, back] = await t.page.evaluate(() => {
        const all = window.__writes.map((w) => JSON.parse(w).active),
          at = all.findIndex((m) => m.mods.vicky.used[1] === 1);
        return [all.slice(0, at).findLast((m) => m.pending), all[at]];
      });
      assert.equal(back.turn, 1);
      assert.equal(back.pending, null);
      assert.deepEqual(back.table, shot.table);
      assert.deepEqual(back.fmt.shots, shot.fmt.shots);
      assert.ok(await t.page.locator("#ask").isHidden());
    },
  );
  const r = mesas.rebobin();
  await test("Rebobín regresa la mesa y se gasta", r, async (t) => {
    await t.miss();
    await t.line("^Repites el tiro");
    assert.equal(await t.text("#fx"), "Rebobinando");
    assert.equal(await t.page.locator("#fx").getAttribute("class"), "vhs");
    const m = await t.match();
    assert.equal(m.turn, 0);
    assert.deepEqual(m.fmt.shots, r.active.fmt.shots);
    assert.deepEqual(m.table, r.active.table);
    assert.equal(m.mods.canal99.ad, null);
  });
  await test(
    "el Profesor copia el tazo marcado, y queda guardado",
    mesas.copia(),
    async (t) => {
      const n = (await t.match()).table.length;
      await t.miss();
      await t.line("^¡El duplicador hizo una copia!");
      const m = await t.match();
      assert.equal(m.table.length, n + 1);
      assert.equal(m.positions.length, n + 1);
      assert.ok(m.table.at(-1).copy);
      assert.equal(m.mods.copies.copies, 1);
      await t.reload();
      assert.equal((await t.match()).table.length, n + 1);
      assert.deepEqual((await t.match()).table, m.table);
    },
  );
  await test(
    "Rocco: dos de rebote valen cuatro, sigues y vuelan a tu pila",
    mesas.voltea(),
    async (t) => {
      await t.miss();
      await t.line("^Vuelves a tirar · \\+4 ¡de rebote!");
      const m = await t.match();
      assert.equal(m.turn, 0);
      assert.equal(m.won[0].length, 2);
      assert.match(await t.text("output"), /EXTRA 1\/2/);
      await t.page.waitForFunction(
        () => document.querySelectorAll("#piles .face").length === 2,
      );
    },
  );
  await test(
    "Tito: la manga cierra, y ☰ espera al cambio de pila",
    mesas.manga(),
    async (t) => {
      await t.miss();
      await t.shown("#flash");
      // ☰ a medio cambio: no lo cancela, y la pausa sale cuando termina.
      const now = await t.page.evaluate(() => {
        const $ = (q) => document.querySelector(q);
        $("#home").click();
        return {
          flash: $("#flash").textContent,
          turno: $("#turno").textContent,
          pausa: !$("section").hidden,
          active: JSON.parse(localStorage.getItem("tazos.v1")).active,
        };
      });
      assert.equal(now.flash, "¡Manga para ti!1–0 · Mangas 1–0");
      assert.equal(now.turno, "Manga 2");
      assert.equal(now.pausa, false);
      const next = now.active;
      assert.equal(next.fmt.series.manga, 1);
      assert.equal(next.positions, null, "la pila nueva ya está guardada");
      await t.shown("section.pausa");
      const m = await t.match();
      assert.ok(m.positions, "la mesa ya es la nueva");
      assert.deepEqual(m.table, next.table);
      assert.equal(await t.page.locator(".repaso .now b").innerText(), "2");
      await t.press("Continuar");
      await t.sign("Tu turno");
    },
  );
  await test(
    "Tito: recargar a medio cambio abre la manga nueva",
    mesas.manga(),
    async (t) => {
      await t.miss();
      await t.shown("#flash");
      const next = await t.match();
      await t.reload();
      await t.sign("Tu turno");
      const m = await t.match();
      assert.deepEqual(m.fmt, next.fmt);
      assert.deepEqual(m.table, next.table);
      assert.match(await t.text("output"), /MANGA 2\/3 · 1–0/);
    },
  );
  await test(
    "Tito: la manga empatada se desempata a un tiro",
    mesas.empate(),
    async (t) => {
      await t.miss();
      await t.shown("#flash");
      assert.match(await t.text("#flash"), /^Manga empatada/);
      await t.line("^Desempate · un tiro cada quien · tú primero");
      assert.equal(await t.text("#turno"), "Desempate · tú");
      assert.deepEqual((await t.match()).fmt.duel, { got: [null, null] });
    },
  );
  const f = mesas.final();
  await test(
    "Tito: el cierre deja un premio que espera sin abrir",
    f,
    async (t) => {
      await t.miss();
      await t.shown("section");
      assert.equal((await t.read()).active, null);
      const c = await t.canal();
      assert.equal(c.tour, null);
      assert.equal(c.wins, 1);
      assert.equal(c.prize.opened, false);
      assert.equal((await t.read()).bag.length, f.bag.length + 1);
      await t.reload();
      await t.shown(".bolsa");
      await t.click(".bolsa .strip");
      assert.equal((await t.canal()).prize.opened, false, "tocar no la abre");
      await t.press("Saltar");
      assert.equal((await t.canal()).prize.opened, true);
      assert.equal((await t.read()).bag.length, f.bag.length + 1);
      await t.press("Sintonizar otra programación");
      assert.equal(await t.title(), "Canal 99");
    },
  );
  await test(
    "el comercial: se pone, se quita y se gasta en el tiro",
    mesas.patrocinador(),
    async (t) => {
      await t.sign("Tu turno");
      const ad = t.page.locator("#ad"),
        puesto = t.page.locator("#puesto");
      assert.match(await ad.getAttribute("class"), /ready/);
      assert.ok(
        await ad.locator("span").isVisible(),
        "¡Úsalo!, la primera vez",
      );
      assert.ok(await puesto.isHidden());
      // Junto a tu mano, sin tapar tu chapa ni las que ya ganaste.
      for (const [width, height] of [
        [320, 568],
        [W, H],
      ]) {
        await t.page.setViewportSize({ width, height });
        const [b, pila] = await t.page.evaluate(() =>
          ["#ad", "#piles .me"].map((q) =>
            document.querySelector(q).getBoundingClientRect().toJSON(),
          ),
        );
        assert.ok(b.left >= 0 && b.width >= 44);
        assert.ok(b.right < width / 2 - width * 0.1, JSON.stringify(b));
        assert.ok(b.bottom <= pila.top + 1, JSON.stringify([b, pila]));
      }
      await t.click("#ad");
      assert.ok(await t.page.locator("#ask").isHidden(), "sin preguntas");
      assert.equal(await t.text("p"), "", "la marca en la mesa lo dice");
      assert.equal((await t.canal()).tour.ad, null);
      assert.equal((await t.match()).mods.canal99.ad, "rayos");
      assert.ok(await puesto.isVisible());
      // Quitarlo lo devuelve entero.
      await t.click("#ad");
      assert.equal((await t.canal()).tour.ad, "rayos");
      assert.equal((await t.match()).mods.canal99.ad, null);
      assert.ok(await puesto.isHidden());
      await t.click("#ad");
      await t.reload();
      await t.sign("Tu turno");
      assert.equal(await ad.getAttribute("aria-pressed"), "true");
      assert.ok(await puesto.isVisible(), "recargar no te lo quita");
      await t.miss();
      await t.sign("Su turno");
      assert.equal((await t.match()).mods.canal99.ad, null);
      assert.ok(await t.page.locator("#ad").isHidden());
    },
  );
  // Dónde cayó de verdad: el primer tiro que se guardó.
  const tiro = (t) =>
    t.page.evaluate(
      () =>
        window.__writes
          .map((w) => JSON.parse(w).active)
          .find((m) => m?.pending && m.turn === 0).pending,
    );
  await test(
    "Rayos X: cerca de la marca el tiro va a ella; lejos, a donde lo mandas",
    mesas.patrocinador(),
    async (t) => {
      await t.sign("Tu turno");
      await t.click("#ad");
      const m = await t.match(),
        en = marca(
          m.positions?.map(({ p }) => ({ ...p, r: 1 })) ??
            m.table.map((_, i) => ({ x: 0, y: i, z: 0, r: 1 })),
          m.table,
        );
      await t.miss(...A_LA_PILA);
      const { x, z, tilt } = await tiro(t);
      assert.ok(
        Math.hypot(x - en.x, z - en.z) < 0.05,
        JSON.stringify([x, z, en]),
      );
      assert.ok(Math.abs(tilt - MARCA.tilt) <= MARCA.holgura + 1e-9);
      const lejos = await open(mesas.patrocinador());
      try {
        await lejos.sign("Tu turno");
        await lejos.click("#ad");
        await lejos.miss();
        const p = await tiro(lejos);
        assert.ok(Math.hypot(p.x - en.x, p.z - en.z) > MARCA.cerca);
      } finally {
        await lejos.context.close();
      }
    },
  );
  await test(
    "Relámpago: dos turnos sin gastar tiro, también al recargar",
    mesas.relampago(),
    async (t) => {
      await t.sign("Tu turno");
      await t.click("#ad");
      await t.miss();
      await t.sign("Su turno");
      let m = await t.match();
      assert.deepEqual([m.fmt.shots[0], m.mods.refresco.left], [0, 1]);
      await t.sign("Tu turno");
      // El segundo sigue puesto y ya no se quita.
      await t.reload();
      await t.sign("Tu turno");
      assert.match(await t.page.locator("#ad").getAttribute("class"), /fijo/);
      await t.click("#ad");
      assert.equal((await t.canal()).tour.ad, null, "no vuelve a tu bolsa");
      await t.miss();
      await t.sign("Su turno");
      m = await t.match();
      assert.deepEqual([m.fmt.shots[0], m.mods.refresco.left], [0, 0]);
      await t.sign("Tu turno");
      assert.ok(await t.page.locator("#ad").isHidden());
      await t.miss();
      await t.sign("Su turno");
      assert.equal((await t.match()).fmt.shots[0], 1, "el tercero ya cuenta");
    },
  );
  await test(
    "ganar: el regalo cae con la victoria, aguanta recargas y sigue Tito",
    mesas.gana(),
    async (t) => {
      await t.miss();
      await t.shown("section");
      assert.equal(await t.title(), "¡Ganaste!");
      let c = await t.canal();
      assert.deepEqual([c.tour.at, c.tour.ad, c.aired], [2, "pegatodo", 2]);
      const { gift } = c.tour,
        marcas = () =>
          t.page
            .locator(".ads .ad")
            .evaluateAll((all) => all.map((b) => b.dataset.ad)),
        volver = async () => {
          await t.reload();
          await t.shown(".campana.canal");
          await t.click(".campana.canal");
          await t.press("Seguir viendo");
        };
      assert.equal(gift.held, "pegatodo", "el que no se usó lo conservas");
      assert.deepEqual(await marcas(), gift.pair);
      assert.ok(await t.page.locator("section button.gold").isHidden());
      const fits = () =>
        t.page
          .locator("section.regalo")
          .evaluate(
            (el) =>
              el.scrollHeight <= el.clientHeight &&
              [...el.querySelectorAll(".marca img")].every(
                (img) => img.naturalWidth >= 512,
              ),
          );
      for (const [width, height] of [
        [320, 568],
        [393, 852],
        [W, H],
      ]) {
        await t.page.setViewportSize({ width, height });
        assert.ok(await fits(), "sin scroll y con arte de 512 px");
        assert.deepEqual(await t.outside(), [], `cabe a ${width}×${height}`);
      }
      // Sin elegir: recargar enseña las mismas dos y no se pierde nada.
      await volver();
      assert.deepEqual(await marcas(), gift.pair);
      await t.click(".ads .ad");
      c = await t.canal();
      assert.equal(c.tour.ad, gift.pair[0], "un toque y ya es tuyo");
      assert.notEqual(c.tour.seen, 2, "y todavía se puede cambiar");
      assert.equal(await t.text(".pide"), "Dejas Pegatodo");
      await t.page.setViewportSize({ width: 320, height: 568 });
      assert.ok(await fits(), "sin scroll y con arte de 512 px");
      assert.deepEqual(await t.outside(), [], "con uno elegido también cabe");
      await t.page.setViewportSize({ width: W, height: H });
      // Con uno elegido, recargar no lo vuelve a sortear ni lo suelta.
      await volver();
      assert.deepEqual(await marcas(), gift.pair);
      assert.equal(await t.page.locator('.ad[aria-pressed="true"]').count(), 1);
      await t.click("section button.gold");
      c = await t.canal();
      assert.equal(c.tour.seen, 2);
      assert.notEqual(c.tour.ad, "pegatodo", "el nuevo reemplaza al viejo");
      assert.equal(await t.page.locator(".repaso li").count(), 3);
      assert.equal((await t.read()).active, null);
      await t.press("¡Que empiece el show!");
      const m = await t.match();
      assert.equal(m.enc, "tito");
      assert.equal(m.turn, 0);
      assert.match(await t.text("#flash"), /^Manga 1/);
      assert.ok(await t.page.locator("#tv.tito").isVisible());
    },
  );
  await test(
    "perder: la revancha del programa, con lo que traías",
    mesas.pierde(),
    async (t) => {
      await t.miss();
      await t.shown("section");
      const { tour } = await t.canal();
      assert.deepEqual([tour.at, tour.again, tour.ad], [1, 1, "rayos"]);
      await t.press("Revancha");
      await t.press("¡A jugar!");
      assert.equal(await t.text("p"), "Revancha · abres tú");
      assert.equal((await t.match()).turn, 0);
    },
  );
  await test(
    "la entrada: la regla nueva se detiene, y cabe con «?» abierto",
    mesas.entrada(),
    async (t) => {
      const abrir = async () => {
        await t.click(".campana.canal");
        await t.press("Seguir viendo");
      };
      await abrir();
      for (const [width, height] of [
        [320, 568],
        [W, H],
      ]) {
        await t.page.setViewportSize({ width, height });
        assert.deepEqual(await t.outside(), [], `${width}×${height}`);
        await t.click(".duda");
        assert.ok(await t.page.locator(".completa").isVisible());
        assert.match(await t.text(".completa"), /estrella.*6 tiros por lado/);
        assert.deepEqual(await t.outside(), [], `«?» a ${width}×${height}`);
        await t.click(".duda");
      }
      await t.press("¡A jugar!");
      assert.equal(await t.page.locator("#franja").count(), 0);
      assert.deepEqual((await t.canal()).flags.vistos, ["mandibula"]);
    },
  );
  await test(
    "la entrada: la regla conocida pasa sola y no se queda con tu tiro",
    mesas.entrada(["mandibula"]),
    async (t) => {
      await t.click(".campana.canal");
      await t.press("Seguir viendo");
      await t.shown("#franja");
      assert.equal(await t.page.locator("section").isVisible(), false);
      assert.match(await t.text("#franja"), /^Mandíbula/);
      assert.equal((await t.match()).turn, 0);
      // El dedo que la quita es el mismo que lanza.
      await t.miss();
      assert.ok(await t.page.locator("#franja").isHidden());
    },
  );
  await test("perder la revancha corta la señal", mesas.corta(), async (t) => {
    await t.miss();
    await t.shown("section");
    assert.equal((await t.canal()).tour, null);
    assert.equal((await t.read()).active, null);
    assert.match(await t.page.locator("section").innerText(), /Rayos X/);
  });
} finally {
  await browser.close();
}
if (failed.length) {
  console.error(`Fallaron ${failed.length}: ${failed.join(" · ")}`);
  process.exitCode = 1;
}
