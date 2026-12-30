// El inicio y «A jugar» con sus dos campañas (src/ui/home.js), en el
// navegador (Playwright, Tazos.html, como un jugador: sin ?club).
//
// En 320×568 y 390×844, para cada estado: qué tarjetas hay y en qué orden,
// que midan lo mismo (menos la dorada), que todo quepa sin desplazarse, que
// cada botón mida al menos 44 px, que haya una sola acción dorada y sea la
// que toca, y que el dock no se mueva. Antes de la
// invitación, nada en la página nombra al Club (con ella pendiente y sin
// su paquete, lo prueba test/home-screen.test.js). Luego, con teclado, la
// tarjeta del Club abre su expediente y la carta, la carta.
//
// node test/e2e/inicio.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { seeded } from "../../src/rng.js";
import { modes } from "../../src/modes/index.js";
import { url } from "./sitio.js";

const { club } = modes;
const base = () => migrate(fresh(seeded(1)), seeded(1));
const veteran = () => ({ ...base(), warmed: true, coach: 9 });
const invited = (s, state) => (
  s.inbox.push({ id: club.unlock.id, state, at: 1 }),
  s
);
const open = () => invited(veteran(), "opened");
const examined = (s, at) => {
  const r = club.run.begin(s, { seed: 5, now: 1, revision: 3 });
  r.at = at;
  return s;
};
const tuned = (s) => {
  modes.canal99.run.start(null, { s, seed: 5 });
  return s;
};
const member = (s) => {
  Object.assign(club.run.slot(s), {
    ...{ attempts: 1, passed: 1, best: 12 },
    member: { number: "0001", since: 1, rank: "Socio de honor" },
  });
  return s;
};
const champion = (s) => {
  (s.progress ??= {}).canal99 = {
    ...modes.canal99.save.init(),
    tours: 14,
    wins: 12,
  };
  s.mastery = { stats: { perfect: 3 }, earned: {}, packs: [], news: [] };
  return s;
};
const APRENDE = /^aprende a tirar/i,
  CANAL = /^canal 99 · telechapas/i,
  AIR = /^seguir · canal 99\s+programa 1 de 5: /i,
  CLUB = /^el club de la última chapa/i,
  CARTA = /^una carta para ti/i;
// nombre → [guardado, tarjetas en orden, { gold: la dorada, si no es Jugar }]
const cases = {
  nuevo: [base(), [], { gold: APRENDE }],
  veterano: [veteran(), [CANAL]],
  carta: [invited(veteran(), "delivered"), [CARTA, CANAL], { later: true }],
  "carta y Canal 99 a medias": [
    tuned(invited(veteran(), "delivered")),
    [CARTA, AIR],
    { later: true, gold: AIR },
  ],
  "Canal 99 ganado": [
    champion(veteran()),
    [/^canal 99 · telechapas\s+12 programaciones ganadas\s· 3 sin revancha/i],
  ],
  "nuevo con carta": [
    invited(base(), "delivered"),
    [CARTA],
    { later: true, gold: APRENDE },
  ],
  "Club sin intento": [open(), [CANAL, CLUB]],
  "Club a medias": [
    examined(open(), 1),
    [/^seguir · el club\s+prueba 2 de 4: madame fortuna/i, CANAL],
    { gold: /^seguir · el club/i },
  ],
  "Canal 99 a medias": [tuned(open()), [AIR, CLUB], { gold: AIR }],
  "ambas a medias": [
    examined(tuned(open()), 3),
    [AIR, /^el club · prueba 4 de 4\s+sigue: el número cero/i],
    { gold: AIR },
  ],
  socio: [
    member(open()),
    [CANAL, /^el club · socio nº 0001\s+socio de honor\s· récord: 12 chapas/i],
  ],
};

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
async function visit(save, [width, height], { later } = {}) {
  const context = await browser.newContext({
    ...{ viewport: { width, height }, hasTouch: true, isMobile: true },
    reducedMotion: "reduce",
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    (s) => localStorage.setItem("tazos.v1", s),
    JSON.stringify(save),
  );
  await page.goto(url);
  if (later) await page.getByText("Más tarde", { exact: true }).click();
  await page.locator(".dock").waitFor({ timeout: 30000 });
  return { context, page, errors };
}
// Lo que cabe y lo que mide cada botón de la pantalla.
const layout = (page) =>
  page.evaluate(() => {
    const s = document.querySelector("section"),
      box = (e) => {
        const { top, bottom, width, height } = e.getBoundingClientRect();
        return { top, bottom, width, height };
      };
    return {
      over: s.scrollHeight - s.clientHeight,
      buttons: [...s.querySelectorAll("button")].map(box),
      cards: [...s.querySelectorAll(".campana:not(.sigue)")].map(box),
      // El héroe cede el alto, pero sus chapas se siguen viendo.
      faces: [...s.querySelectorAll(".hero .face")].map(box),
      cut: [...s.querySelectorAll(".campana, .modo")].some(
        (b) => b.scrollHeight > b.clientHeight + 1,
      ),
      dock: box(s.querySelector(".dock") ?? s.lastElementChild),
    };
  });
function fits(l, height, what) {
  assert.ok(l.over <= 0, what + ": sobra " + l.over);
  assert.ok(!l.cut, what + ": un texto no cabe");
  for (const b of l.buttons) {
    assert.ok(b.width >= 44 && b.height >= 44, what + ": objetivo táctil");
    assert.ok(b.top >= 0 && b.bottom <= height, what + ": fuera de pantalla");
  }
}
const near = (a, b) => Math.abs(a - b) < 1;

try {
  for (const size of [
    [320, 568],
    [390, 844],
  ]) {
    let still = null;
    for (const [name, [save, want, how = {}]] of Object.entries(cases)) {
      const what = name + " " + size.join("×"),
        { context, page, errors } = await visit(save, size, how);
      const cards = await page
        .locator(".campana > span:not(.arte)")
        .allInnerTexts();
      assert.equal(cards.length, want.length, what);
      want.forEach((re, i) => assert.match(cards[i], re, what));
      const l = await layout(page);
      fits(l, size[1], what);
      for (const c of l.cards) {
        assert.ok(near(c.height, l.cards[0].height), what + ": mismo alto");
        assert.ok(near(c.width, l.cards[0].width), what + ": mismo ancho");
      }
      still ??= l;
      assert.ok(near(l.dock.bottom, still.dock.bottom), what + ": el dock");
      assert.equal(l.faces.length, 3, what);
      for (const f of l.faces)
        assert.ok(f.width >= 60 && f.top >= 0, what + ": chapa muy chica");
      const gold = await page.locator("section .gold").allInnerTexts();
      assert.equal(gold.length, 1, what + ": una sola dorada");
      assert.match(gold[0], how.gold ?? /^jugar$/i, what);
      const text = () => page.locator("section").innerText();
      const secret = want.length < 2 || want.includes(CARTA);
      if (secret) assert.doesNotMatch(await text(), /club|examen/i, what);
      assert.doesNotMatch(await text(), /tazo/i, what);
      await page.locator("h1").getByRole("img", { name: "Volteazo" }).waitFor();
      await page.getByText("Jugar", { exact: true }).click();
      fits(await layout(page), size[1], what + " · A jugar");
      if (secret) assert.doesNotMatch(await text(), /club|examen/i, what);
      assert.doesNotMatch(await text(), /tazo/i, what);
      // Canal 99 sigue ahí para quien es nuevo, aunque el inicio no lo diga.
      const listed = how.gold === APRENDE ? want.length + 1 : want.length;
      assert.equal(await page.locator(".modo").count(), 4 + listed, what);
      assert.deepEqual(errors, [], what);
      await context.close();
    }
    console.log("✔ inicio y «A jugar» a " + size.join("×"));
  }

  // Con teclado: cada tarjeta lleva a su lugar, y el foco se ve.
  for (const [save, how, at, name, lands] of [
    [open(), {}, 1, "El Club de la Última Chapa", ".expediente-hub"],
    [
      invited(veteran(), "delivered"),
      { later: true },
      0,
      "Una carta para ti",
      ".carta",
    ],
  ]) {
    const { context, page, errors } = await visit(save, [390, 844], how);
    const card = page.locator(".campana").nth(at);
    // La parada anterior: el lanzador, o lo que va antes de la tarjeta.
    await page.locator(".hero, .campana").nth(at).focus();
    await page.keyboard.press("Tab");
    assert.ok(await card.evaluate((e) => e === document.activeElement));
    assert.equal(
      await card.evaluate((e) => getComputedStyle(e).outlineStyle),
      "solid",
    );
    await page.keyboard.press("Enter");
    await page.locator(lands).waitFor({ timeout: 30000 });
    await page.reload();
    if (how.later) await page.getByText("Más tarde", { exact: true }).click();
    await page.getByText("Jugar", { exact: true }).click();
    // El nombre accesible es el del modo; su descripción va aparte.
    await page.getByRole("button", { name, exact: true }).press("Enter");
    await page.locator(lands).waitFor({ timeout: 30000 });
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log("✔ con teclado: la tarjeta y el renglón abren su lugar");
} finally {
  await browser.close();
}
