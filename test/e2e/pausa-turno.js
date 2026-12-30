// La pausa y las preguntas no dejan nada corriendo por detrás (Playwright,
// Tazos.html). Cada caso se reporta aparte; al final falla si alguno falló.
//
// 1. ☰ mientras el rival levanta su tazo: con la pausa abierta no tira, y
//    Continuar retoma su turno una sola vez (calle, Canal 99 y Club). De a
//    devis, Abandonar desde ahí liquida una sola vez. En el Club, el
//    examinador puede ganar la prueba en ese mismo turno: entonces no vuelve
//    el tuyo, sale su hoja, y también una sola vez.
// 2. ☰ con la partida ya liquidada (caen los últimos tazos): sale el
//    resultado, no una pausa, y no vuelve a salir sobre otra pantalla.
// 3. La tarjeta de preguntas dice siempre lo que pregunta quien la abre,
//    aunque la anterior se haya cerrado sin responder.
// 4. Respondida o pausada una pregunta, la mano del turno que sigue ya está
//    en la mesa, sin tener que tocarla.
//
// node test/e2e/pausa-turno.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { dedo } from "./dedo.js";
import { url as sitio } from "./sitio.js";
import { episode } from "../../src/modes/canal99/encounters.js";
import * as run from "../../src/modes/club/run.js";
import { mesas } from "./canal-mesas.js";
import { finish, fresh } from "../../src/collection.js";
import { offer } from "../../src/modes/calle/apuesta.js";
import { migrate } from "../../src/save.js";
import { grant } from "../../src/progress/bus.js";
import { DRY, round } from "../../src/match/rules.js";
import { seeded } from "../../src/rng.js";

const url = sitio + "?prueba&club";
const W = 390,
  H = 844;
// La suerte del rival, fija: Math.random da siempre lo mismo. Con una semilla
// no basta (las chispas también sortean, y cuántas veces depende de los
// cuadros). Sin fijarla, el examinador ganaba en su primer turno una de cada
// diez veces y la prueba esperaba 60 s un turno que ya no venía.
const FALLA = 0.5, // no voltea: el turno pasa a ti
  GANA = 0.8; // se lleva lo que apostaste
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});

const veteran = () => ({
  ...migrate(fresh(seeded(1)), seeded(1)),
  warmed: true,
  coach: 9,
});
// Una mesa de la calle contra Lola. De a devis pone tres tazos de sobre,
// que sí se arriesgan (los iniciales están protegidos).
function street(real, turn) {
  const s = veteran();
  s.foe = "lola";
  const mine = grant(
    s,
    [3, 4, 5].map((id) => ({ id, k: 0, got: { how: "sobre", at: 0 } })),
  );
  s.active = round(mine, offer(s, mine, s.foe), real, turn);
  s.active.rival = s.foe;
  return s;
}
function saturday(turn) {
  const s = veteran(),
    tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 };
  s.progress = {
    ...s.progress,
    canal99: { v: 1, tours: 1, wins: 0, found: [], tour, prize: null },
  };
  s.active = episode(tour);
  s.active.turn = turn;
  return s;
}
function exam(turn) {
  const s = veteran();
  run.begin(s, { seed: 5 });
  const m = run.match(s);
  m.turn = turn;
  // Siempre abre el aspirante: si le toca al examinador, el primer tiro de
  // la partida, que no repite (ADR 0009), ya pasó.
  if (turn) delete m.opening;
  run.slot(s).run.live = true;
  return s;
}
// Toca ☰ una vez, cuando el rival ya levanta su tazo: launch() borra el
// aviso al empezar y el tiro sale 320 ms después. En Canal 99 no hay aviso:
// el anfitrión habla justo antes. Corre desde antes del arranque: el primer
// turno del rival empieza con la pantalla de carga todavía encima.
function menuInWindup() {
  const $ = (q) => document.querySelector(q);
  let ready = false;
  (function look() {
    requestAnimationFrame(() => {
      if (!$("#turno")?.textContent) return look();
      const up = $("main").matches(".onair")
        ? !$("#say").hidden
        : !$("p").textContent;
      if (!ready || !up) {
        ready ||= !up;
        return look();
      }
      $("#home").click();
      window.__menu = true;
    });
  })();
}
// Sin WebGL las chapas van en los lienzos 2D, que sí se pueden leer.
function sinWebGL() {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...o) {
    return kind === "2d" ? get.call(this, kind, ...o) : null;
  };
}
// La partida en la mesa, sea de la calle, de Canal 99 o del Club.
const table = (s) => s.active ?? s.progress?.club?.run?.match;

async function open(save, { windup = false, luck = FALLA, flat = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((luck) => (Math.random = () => luck), luck);
  await page.addInitScript((save) => {
    localStorage.setItem("tazos.v1", save);
    window.__writes = [];
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === "tazos.v1") window.__writes.push(String(v));
      return set.call(this, k, v);
    };
  }, JSON.stringify(save));
  if (windup) await page.addInitScript(menuInWindup);
  if (flat) await page.addInitScript(sinWebGL);
  await page.goto(url);
  await page.waitForSelector("#boot", { state: "detached", timeout: 60000 });
  const session = await context.newCDPSession(page),
    touch = dedo(session);
  return {
    context,
    page,
    errors,
    // click del DOM: después de un tiro por CDP, Chromium descarta el clic
    // sintético de un tap (ver club.js).
    press: (name) =>
      page
        .locator("section button")
        .getByText(name, { exact: true })
        .first()
        .evaluate((b) => b.click()),
    title: () => page.locator("section h1").textContent(),
    read: () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1"))),
    writes: async () =>
      (await page.evaluate(() => window.__writes)).map((w) => JSON.parse(w)),
    // Un tiro que se va de lado, lejos de la torre.
    miss: async () => {
      const x = W / 2,
        y = H * 0.74;
      await touch("touchStart", x, y);
      for (let i = 1; i <= 4; i++) {
        await touch("touchMove", x + 35 * i, y - 30 * i);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd");
    },
  };
}
const myTurn = (page) =>
  page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno").textContent),
    null,
    { timeout: 60000 },
  );

const failed = [];
async function test(name, save, body, how) {
  const t = await open(save, how),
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
  // ── 1. ☰ mientras el rival levanta su tazo ──────────────────────────────
  // Más que el vuelo (320 ms), un tiro y la espera del rival (850 ms).
  const QUIET = 3000;
  const heldStill = async ({ page, title, writes }) => {
    await page.waitForFunction(() => window.__menu, null, { timeout: 20000 });
    assert.equal(await title(), "Pausa");
    const before = (await writes()).length;
    await page.waitForTimeout(QUIET);
    assert.equal(await title(), "Pausa");
    assert.equal((await writes()).length, before, "nada se juega en pausa");
    return before;
  };
  for (const [name, save] of [
    ["la calle", street(false, 1)],
    ["Canal 99", saturday(1)],
    ["el Club", exam(1)],
  ])
    await test(
      `☰ con el rival en vuelo · ${name}`,
      save,
      async (t) => {
        const from = await heldStill(t);
        await t.press("Continuar");
        await myTurn(t.page);
        await t.page.waitForTimeout(QUIET);
        // Cada tiro del rival sale de un turno suyo ya listo: ni dos tiros
        // para un turno ni uno en el tuyo.
        const seen = (await t.writes()).slice(from).map(table),
          shots = seen.flatMap((m, i) => (m.pending ? [i] : []));
        assert.ok(shots.length >= 1, "el turno del rival no se pierde");
        for (const i of shots) {
          assert.equal(seen[i].turn, 1, "solo tira en su turno");
          assert.ok(i > 0 && !seen[i - 1].pending, "un tiro por turno");
        }
        assert.equal(seen.at(-1).turn, 0);
      },
      { windup: true },
    );
  await test(
    "☰ con el rival en vuelo · el examinador gana la prueba",
    exam(1),
    async (t) => {
      const from = await heldStill(t);
      await t.press("Continuar");
      const sheet = t.page.locator("section .sello");
      await sheet.waitFor({ timeout: 30000 });
      assert.equal(await sheet.textContent(), "REPROBADO");
      const { run: left, last } = (await t.read()).progress.club;
      assert.deepEqual([left, last.outcome, last.quit], [null, "fail", false]);
      // Una hoja, una liquidación, y nada detrás; se puede seguir.
      const count = (await t.writes()).length;
      await t.page.waitForTimeout(QUIET);
      assert.equal((await t.writes()).length, count, "liquida una vez");
      const seen = (await t.writes()).slice(from).map(table);
      assert.ok(
        seen.some((m) => m?.pending),
        "tiró al continuar",
      );
      await t.press("Reintentar");
      await t.page.locator("section .duelo").waitFor();
    },
    { windup: true, luck: GANA },
  );
  {
    const save = street(true, 1),
      after = structuredClone(save);
    finish(after, true);
    await test(
      "☰ con el rival en vuelo · Abandonar de a devis",
      save,
      async (t) => {
        await heldStill(t);
        await t.press("Abandonar y ceder las restantes");
        const head = await t.title(),
          count = (await t.writes()).length;
        await t.page.waitForTimeout(QUIET);
        assert.equal(await t.title(), head, "el resultado se queda");
        assert.equal((await t.writes()).length, count, "liquida una vez");
        const s = await t.read();
        assert.equal(s.active, null);
        assert.deepEqual(uids(s), uids(after), "cede los suyos, una vez");
        assert.deepEqual(s.rivals.lola, after.rivals.lola);
      },
      { windup: true },
    );
  }

  // ── 2. ☰ con la partida ya liquidada ────────────────────────────────────
  // De a devis: ganaste uno, te ganaron uno y el último, tuyo, se queda sin
  // voltear (`stranded`): vuelve a casa y ahí acaba.
  {
    const save = street(true, 0),
      m = save.active,
      mine = m.table.filter((d) => d.uid),
      theirs = m.table.filter((d) => !d.uid);
    m.won = [[theirs[0]], [mine[0]]];
    m.table = [mine[1]];
    m.dry = DRY;
    const after = structuredClone(save);
    after.active.table = [];
    finish(after);
    await test("☰ tras el último tiro · de a devis", save, async (t) => {
      await myTurn(t.page);
      await t.miss();
      await t.page.waitForFunction(
        () => !JSON.parse(localStorage.getItem("tazos.v1")).active,
        null,
        { timeout: 30000, polling: "raf" },
      );
      await t.page.evaluate(() => document.querySelector("#home").click());
      assert.notEqual(await t.title(), "Pausa", "ya no hay qué pausar");
      assert.equal(await t.page.getByText(/^Abandonar/).count(), 0);
      const s = await t.read();
      assert.deepEqual(uids(s), uids(after), "la liquidación del tiro");
      // Gastó su nueva del día, a la hora del tiro.
      assert.equal(s.rivals.lola.nuevas.n, 1);
      after.rivals.lola.nuevas.last = s.rivals.lola.nuevas.last;
      assert.deepEqual(s.rivals.lola, after.rivals.lola);
      // Otra partida enseguida: el resultado no vuelve a salir encima.
      await t.press("Menú principal");
      await t.press("Jugar");
      await t.press("Calentar");
      await t.page.waitForTimeout(2500);
      assert.equal(await t.page.locator("section").isHidden(), true);
      assert.deepEqual(uids(await t.read()), uids(after), "ni paga dos veces");
    });
  }

  // ── 3. La tarjeta de preguntas ──────────────────────────────────────────
  // Vicky pregunta y se queda sin respuesta (☰); en la reta los
  // dos fallan hasta que toca juntar la torre.
  await test("cada pregunta con su texto", mesas.vicky(), async (t) => {
    const card = () =>
      t.page.evaluate(() =>
        ["span", ".yes", ".no"].map(
          (q) => document.querySelector("#ask " + q).textContent,
        ),
      );
    await myTurn(t.page);
    await t.miss();
    await t.page.locator("#ask").waitFor({ timeout: 20000 });
    assert.deepEqual((await card()).slice(1), ["Repetir", "Así se queda"]);
    await t.page.evaluate(() => document.querySelector("#home").click());
    await t.press("Guardar y salir");
    await t.press("Jugar");
    await t.press("Reta con un amigo");
    await t.press("¡A jugar!");
    for (let i = 0; i < DRY; i++) {
      await t.page.waitForTimeout(300);
      const n = (await t.writes()).filter((s) => s.active?.pending).length;
      await t.miss();
      await t.page.waitForFunction(
        (n) => {
          const w = window.__writes.map((s) => JSON.parse(s).active);
          return w.filter((m) => m?.pending).length > n && !w.at(-1).pending;
        },
        n,
        { timeout: 30000 },
      );
    }
    await t.page.locator("#ask").waitFor({ timeout: 5000 });
    assert.deepEqual(await card(), [
      "Nadie voltea. ¿Juntamos la torre?",
      "Juntarla",
      "Así se queda",
    ]);
  });

  // ── 4. La mano, en la mesa tras la pregunta ─────────────────────────────
  // La mesa entera como se ve (todos sus lienzos), ya quieta: igual durante
  // varios cuadros seguidos.
  const still = async (page) => {
    await page.evaluate(() => {
      window.__mesa = () =>
        [...document.querySelectorAll("main > canvas")]
          .map((c) => c.toDataURL())
          .join();
      window.__igual = 0;
    });
    await page.waitForFunction(
      () => {
        const now = window.__mesa();
        window.__igual = now === window.__antes ? window.__igual + 1 : 0;
        window.__antes = now;
        return window.__igual >= 10;
      },
      null,
      { timeout: 30000, polling: "raf" },
    );
  };
  // El rival no llega a tirar: su tiro también dibuja la mesa.
  const RIVAL = 850;
  const noThrow = (page) =>
    page.evaluate((ms) => {
      const set = window.setTimeout;
      window.setTimeout = (fn, t, ...a) => (t === ms ? 0 : set(fn, t, ...a));
    }, RIVAL);
  // Un tiro más sin voltear y toca preguntar por la torre.
  const dry = (save) => {
    save.active.dry = DRY - 1;
    return save;
  };
  const decline = (t) =>
    t.page.evaluate(() => document.querySelector("#ask .no").click());
  const resume = async (t) => {
    await t.page.evaluate(() => document.querySelector("#home").click());
    assert.equal(await t.title(), "Pausa");
    await t.press("Continuar");
  };
  const reta = dry(street(false, 0));
  delete reta.active.rival;
  reta.active.duo = ["Ana", "Beto"];
  // [caso, mesa, quién tira antes de la pregunta, qué se responde]
  for (const [name, save, who, reply] of [
    ["la torre se queda, te toca", dry(street(false, 1)), 1, decline],
    ["la torre se queda, le toca al rival", dry(street(false, 0)), 0, decline],
    ["la torre se queda, de a dos", reta, 0, decline],
    ["☰ sobre la pregunta y Continuar", dry(street(false, 1)), 1, resume],
    ["no repites con Vicky", mesas.vicky(), 0, decline],
  ])
    await test(
      `la mano se ve · ${name}`,
      save,
      async (t) => {
        if (!who) await t.miss();
        await t.page.locator("#ask").waitFor({ timeout: 30000 });
        await still(t.page);
        await noThrow(t.page);
        await reply(t);
        await t.page
          .waitForFunction(() => window.__mesa() !== window.__antes, null, {
            timeout: 5000,
          })
          .catch(() => assert.fail("nadie dibujó la mano"));
      },
      { flat: true },
    );
} finally {
  await browser.close();
}
if (failed.length) {
  console.error(`Fallaron ${failed.length}: ${failed.join(" · ")}`);
  process.exitCode = 1;
}

function uids(s) {
  return s.bag.map((d) => d.uid);
}
