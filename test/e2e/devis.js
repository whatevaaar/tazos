// De a devis, de principio a fin (Playwright, Tazos.html): elegir la apuesta,
// sellarla, jugar hasta la última pieza y liquidar.
//
// 1. La preparación: sin nada en riesgo no se juega; tocar otra vez saca un
//    tazo; Cambiar regresa del ritual con lo elegido; soltar antes de tiempo
//    no sella.
// 2. La partida entera contra Lola, con los turnos del rival.
// 3. La liquidación: una sola escritura, ningún tazo se crea ni se pierde
//    entre los dos álbumes, el resultado dice lo mismo que el guardado y
//    recargar no lo repite. La revancha vuelve a preparar.
//
// node test/e2e/devis.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fresh, names } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { grant } from "../../src/progress/bus.js";
import { draw, seeded } from "../../src/rng.js";

// Por HTTP, no por file:// (ver caracterizacion.js).
const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html?prueba`;
const W = 390,
  H = 844,
  // Mantener para sellar dura 900 ms.
  HOLD = 1100,
  // Una partida pide unos 30 tiros; al doble, algo se atoró.
  SHOTS = 80;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});

// Tres tazos de sobre, que sí se arriesgan, además de los iniciales.
const save = {
  ...migrate(fresh(seeded(1)), seeded(1)),
  warmed: true,
  coach: 9,
  foe: "lola",
};
const mine = grant(
  save,
  [24, 25, 26].map((id) => ({ id, k: 0, got: { how: "sobre", at: 0 } })),
);

// Antes de cualquier script: el guardado, Math.random con semilla y cada
// escritura de tazos.v1 (como caracterizacion.js).
function prime({ save, rng }) {
  if (localStorage.getItem("tazos.v1") == null)
    localStorage.setItem("tazos.v1", save);
  const step = new Function(`return ${rng}`)(),
    box = { s: 11 };
  Math.random = () => step(box);
  window.__writes = [];
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === "tazos.v1") window.__writes.push(String(v));
    return set.call(this, k, v);
  };
}
// Lo que hay entre los dos álbumes, sin importar de quién: diseño y acabado.
const pool = (s) =>
  [...s.bag, ...s.rivals.lola.bag]
    .map(({ id, k, holo, aqua }) => [id, k, !!holo, !!aqua].join("/"))
    .sort();
const uids = (s) => s.bag.map((d) => d.uid);

const t0 = Date.now();
const done = (name) => console.log(`✔ ${name} (${Date.now() - t0} ms)`);
try {
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(prime, {
    save: JSON.stringify(save),
    rng: draw.toString(),
  });
  await page.goto(url);
  await page.waitForSelector("#boot", { state: "detached", timeout: 60000 });
  const writes = async () =>
      (await page.evaluate(() => window.__writes)).map((w) => JSON.parse(w)),
    title = () => page.locator("section h1").textContent(),
    // click del DOM: después de un tiro por CDP, Chromium descarta el clic
    // sintético de un tap (ver club.js).
    press = (name) =>
      page
        .locator("section button")
        .getByText(name, { exact: true })
        .first()
        .evaluate((b) => b.click()),
    pick = (d) =>
      page
        .locator("#grid button")
        .filter({ hasText: names[d.id] })
        .filter({ hasText: d.safe ? "Protegido" : "riesgo" })
        .first()
        .evaluate((b) => b.click()),
    chosen = page.locator("#grid button.selected"),
    play = page.locator("section button.gold");

  // ── 1. La preparación ───────────────────────────────────────────────────
  await press("Jugar");
  await press("De a devis");
  await page.locator(".foes button.on").waitFor({ timeout: 30000 });
  assert.equal(await title(), "De a devis");
  assert.match(await page.locator(".foes .on").innerText(), /Lola/);
  assert.equal(await chosen.count(), 0, "una apuesta empieza vacía");
  assert.equal(await play.isDisabled(), true);
  // Los repetidos tienen su recorrido (repetidos.js).
  await page.locator('[data-ver="todos"]').evaluate((b) => b.click());
  const safe = save.bag.filter((d) => d.safe && d.uid !== save.launcher);
  for (const d of safe.slice(0, 3)) await pick(d);
  assert.equal(await play.isDisabled(), true, "puros protegidos: no se juega");
  assert.match(
    await page.locator(".offer small").innerText(),
    /Arriesga al menos uno/,
  );
  for (const d of safe.slice(0, 3)) await pick(d);
  assert.equal(await chosen.count(), 0, "otro toque lo saca");
  for (const d of mine) await pick(d);
  assert.equal(await chosen.count(), 3);
  assert.equal(await play.isDisabled(), false);
  await press("Jugar con Lola");
  assert.equal(await title(), "¿Va?");
  assert.equal(await page.locator(".ritual .mine .token").count(), 3);
  await press("Cambiar");
  assert.equal(await chosen.count(), 3, "Cambiar conserva lo elegido");
  await press("Jugar con Lola");
  const hold = page.locator(".hold");
  await hold.dispatchEvent("pointerdown");
  await hold.dispatchEvent("pointerup");
  await page.waitForTimeout(HOLD);
  assert.equal(await title(), "¿Va?", "soltar antes de tiempo no sella");
  await hold.dispatchEvent("pointerdown");
  await page.locator("section").waitFor({ state: "hidden", timeout: 5000 });
  const start = (await writes()).find((s) => s.active);
  assert.equal(start.active.real, true);
  assert.equal(start.active.rival, "lola");
  assert.deepEqual(
    start.active.table.flatMap((d) => d.uid ?? []).sort((a, b) => a - b),
    mine.map((d) => d.uid),
  );
  assert.deepEqual(uids(start), uids(save), "apostar no saca nada del álbum");
  done("preparar y sellar la apuesta");

  // ── 2. La partida ───────────────────────────────────────────────────────
  const session = await context.newCDPSession(page),
    touch = (type, x, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
  let shots = 0;
  for (;;) {
    const now = await page
      .waitForFunction(
        () => {
          const $ = (q) => document.querySelector(q);
          if (!$("section").hidden) return "fin";
          if (!$("#ask").hidden) return "torre";
          const m = JSON.parse(localStorage.getItem("tazos.v1")).active;
          // Tocar la mesa en el turno del rival lo apura.
          if (m?.turn && !m.pending)
            $("canvas").dispatchEvent(
              new PointerEvent("pointerdown", { isPrimary: true }),
            );
          return m && !m.turn && !m.pending && $("#turno").textContent
            ? "tiro"
            : null;
        },
        null,
        { timeout: 60000 },
      )
      .then((h) => h.jsonValue());
    if (now === "fin") break;
    if (now === "torre") {
      await page.locator("#ask .yes").evaluate((b) => b.click());
      continue;
    }
    assert.ok(++shots <= SHOTS, "la partida no termina");
    const before = (await writes()).length;
    // Fuerte y al borde de la torre: el centro nunca voltea.
    await touch("touchStart", W / 2, H * 0.74);
    for (let i = 1; i <= 4; i++) {
      await touch("touchMove", W / 2 + 4 * i, H * (0.74 - 0.05 * i));
      await page.waitForTimeout(16);
    }
    await touch("touchEnd");
    // El tiro ya cayó: el guardado siguiente ya no lo tiene pendiente.
    await page.waitForFunction(
      (n) => {
        const w = window.__writes.slice(n).map((s) => JSON.parse(s).active);
        return w.length > 1 && !w.at(-1)?.pending;
      },
      before,
      { timeout: 30000 },
    );
  }
  done(`la partida entera, ${shots} tiros tuyos`);

  // ── 3. La liquidación ───────────────────────────────────────────────────
  const all = await writes(),
    at = all.findLastIndex((s) => s.active),
    end = all[at + 1];
  assert.equal(end.active, null, "se liquida en una sola escritura");
  assert.deepEqual(pool(end), pool(start), "nada se crea ni se pierde");
  const lost = uids(start).filter((uid) => !uids(end).includes(uid)),
    won = end.bag.filter((d) => !uids(start).includes(d.uid)),
    net = won.length - lost.length;
  assert.ok(lost.every((uid) => mine.some((d) => d.uid === uid)));
  assert.ok(won.every((d) => d.got.how === "reta" && d.got.who === "lola"));
  assert.equal(
    await title(),
    net > 0 ? "Ganaste" : net < 0 ? "Perdiste" : "Tablas",
  );
  assert.match(
    await page.locator("section").innerText(),
    new RegExp((net > 0 ? "\\+" : "") + net + " en tu colección", "i"),
  );
  assert.equal(end.mastery.stats.real ?? 0, net > 0 ? 1 : 0);
  await press("Revancha");
  await page.locator("#grid").waitFor({ timeout: 10000 });
  assert.equal(await title(), "Revancha");
  assert.equal(await page.locator(".foes").count(), 0, "contra la misma");
  await page.reload();
  await page.locator(".dock").waitFor({ timeout: 60000 });
  const after = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("tazos.v1")),
  );
  assert.deepEqual(uids(after), uids(end), "recargar no liquida otra vez");
  assert.deepEqual(errors, []);
  await context.close();
  done(`liquidar: +${won.length} −${lost.length}, una vez`);
} finally {
  await browser.close();
  server.close();
}
