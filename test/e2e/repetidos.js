// El filtro de repetidos de De a devis en el navegador (Playwright,
// Tazos.html), en 320×568 y 390×844: todo cabe, los botones miden 44 px,
// poner y quitar con el dedo, y cambiar de filtro o de rival no pierde lo
// elegido ni mueve la lista.
//
// node test/e2e/repetidos.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { seeded } from "../../src/rng.js";

const url = new URL("../../Tazos.html", import.meta.url).href;
// Muchos repetidos: cuatro de uno, metálicos, y pares de otros doce.
const save = { ...migrate(fresh(seeded(1)), seeded(1)), warmed: true };
const extra = [24, 24, 24, 24].map((id) => ({ id, k: 0 }));
extra.push({ id: 30, k: 2 }, { id: 30, k: 2 }, { id: 47, k: 0 });
for (let id = 31; id < 43; id++) extra.push({ id, k: 0 }, { id, k: 0 });
for (const d of extra) save.bag.push({ ...d, uid: save.next++ });

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    const context = await browser.newContext({
      ...{ viewport: { width, height }, hasTouch: true, isMobile: true },
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(
      (s) => localStorage.setItem("tazos.v1", s),
      JSON.stringify(save),
    );
    await page.goto(url);
    await page.locator(".dock").waitFor({ timeout: 30000 });
    await page.getByText("Jugar", { exact: true }).tap();
    await page.getByText("De a devis", { exact: true }).tap();
    const tab = (id) => page.locator(`[data-ver="${id}"]`),
      cards = page.locator("#grid .repe"),
      grid = page.locator("#grid"),
      top = () => grid.evaluate((g) => g.scrollTop),
      scroll = (y) => grid.evaluate((g, y) => (g.scrollTop = y), y);
    const fits = async (what) => {
      const l = await page.locator("section").evaluate((s) => ({
        over: s.scrollHeight - s.clientHeight,
        bottom: s.querySelector(".actions .gold").getBoundingClientRect()
          .bottom,
        small: [...s.querySelectorAll("button")].filter((b) => {
          const r = b.getBoundingClientRect();
          return r.width < 44 || r.height < 44;
        }).length,
      }));
      assert.ok(l.over <= 0, what + ": sobra " + l.over);
      assert.ok(l.bottom <= height, what + ": Jugar, a la vista");
      assert.equal(l.small, 0, what + ": objetivo táctil");
    };
    await cards.first().waitFor({ timeout: 30000 });
    assert.equal(await tab("repes").getAttribute("aria-pressed"), "true");
    await fits("Repetidos");
    assert.match(await cards.first().innerText(), /×4\s+Te sobran 3/);
    // La primera fila se ve completa y asoma la que sigue.
    const peek = await grid.evaluate((g) => {
      const end = g.getBoundingClientRect().bottom,
        box = (i) => g.children[i].getBoundingClientRect();
      return [box(2).bottom <= end, box(3).top < end];
    });
    assert.deepEqual(peek, [true, true]);

    await cards.first().locator(".pon").tap();
    await cards.first().locator(".pon").tap();
    assert.match(await cards.first().innerText(), /Pones 2 de 3/);
    await cards.first().locator(".quita").tap();
    assert.match(await cards.first().innerText(), /Pones 1 de 3/);
    await fits("con uno puesto");
    const frame = await cards.first().evaluate((el) => {
      const c = getComputedStyle(el);
      return [c.borderTopWidth, c.backgroundColor, c.boxShadow, c.outlineStyle];
    });
    assert.deepEqual(frame, ["0px", "rgba(0, 0, 0, 0)", "none", "none"]);
    await scroll(120);
    const was = await top();
    assert.ok(was > 0);
    await page.locator('[data-who="chuy"]').tap();
    assert.equal(await top(), was, "otro rival no mueve la lista");
    await tab("todos").tap();
    assert.equal(await page.locator("#grid .selected").count(), 1);
    await fits("Todos");
    const only = page.locator("#grid button", { hasText: "¡Única!" }).first();
    await only.scrollIntoViewIfNeeded();
    await only.tap();
    const far = await top();
    await tab("repes").tap();
    assert.equal(await top(), was, "cada lista recuerda su lugar");
    await tab("todos").tap();
    assert.equal(await top(), far);
    await tab("repes").tap();
    await scroll(0);
    await cards.nth(1).locator(".pon").tap();
    // Con la apuesta completa, contra cualquiera, sigue cabiendo.
    for (const who of ["chuy", "memo", "lola", "rebe", "tono"]) {
      await page.locator(`[data-who="${who}"]`).tap();
      await fits("tres contra " + who);
    }
    // Toño no acepta plástico: se quitó. Con Chuy se pone otra vez.
    assert.match(await page.locator("section").innerText(), /Llevas 0 de 3/);
    assert.match(await cards.last().innerText(), /No acepta plástico/);
    await page.locator('[data-who="chuy"]').tap();
    await scroll(0);
    for (const i of [0, 1, 2]) await cards.nth(i).locator(".pon").tap();
    await page.getByText("Jugar con Chuy", { exact: true }).tap();
    assert.equal(await page.locator(".ritual .mine .token").count(), 3);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`✔ repetidos a ${width}×${height}`);
  }
} finally {
  await browser.close();
}
