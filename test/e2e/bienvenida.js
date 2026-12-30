// Los sobres de bienvenida en el navegador (Playwright, Tazos.html), desde
// una cuenta nueva de verdad: el inicio los anuncia sin quitarle el oro a
// «Aprende a tirar», se abren uno tras otro, recargar a medias no pierde ni repite
// ninguno, y al terminar queda el sobre diario, listo.
//
// node test/e2e/bienvenida.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { special } from "../../src/welcome.js";
import { url } from "./sitio.js";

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
      reducedMotion: "reduce",
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const read = () =>
        page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1"))),
      tap = (name) => page.getByText(name, { exact: true }).click(),
      fits = () =>
        page
          .locator("section")
          .evaluate((s) => s.scrollHeight <= s.clientHeight),
      pack = page.locator(".dock .ready");
    // Rompe el sobre y voltea los tres.
    const reveal = async () => {
      await page.locator(".packet").click();
      const tags = page.locator(".tags em"),
        lift = page.locator(".lift").first(),
        down = page.locator(".tz:not(.shown)").first();
      for (const end = Date.now() + 30000; (await tags.count()) < 3;) {
        assert.ok(Date.now() < end, "no se abrió");
        if (await lift.count()) await lift.click();
        else if (await down.count()) await down.dispatchEvent("click");
        await page.waitForTimeout(100);
      }
    };
    await page.goto(url);
    await pack.waitFor({ timeout: 30000 });
    assert.match(await pack.innerText(), /3 de\s+bienvenida/);
    assert.ok(await fits());
    const lead = page.locator("section > button.gold");
    assert.match(
      await lead.innerText(),
      /^Aprende a tirar/,
      "tirar lleva la mano",
    );

    await pack.click();
    await page.locator(".packet").waitFor({ timeout: 30000 });
    let s = await read();
    assert.equal(s.welcome.left, 2, "comprometido al abrirlo");
    assert.equal(s.bag.length, 11);
    // Cerrar el juego con el sobre sin romper: sus tazos ya son tuyos.
    await page.reload();
    await pack.waitFor({ timeout: 30000 });
    assert.match(await pack.innerText(), /2 de\s+bienvenida/);
    assert.equal((await read()).bag.length, 11);
    await pack.click();
    await reveal();
    assert.ok(await fits(), "las tres salidas caben");
    await tap("Menú principal");
    assert.match(await pack.innerText(), /1 de\s+bienvenida/);
    assert.equal(await page.locator("section.novato").count(), 1);
    await pack.click();
    await reveal();
    assert.equal(await page.getByText(/^Abrir otro/).count(), 0);
    s = await read();
    assert.equal(s.welcome.left, 0);
    assert.equal(s.bag.length, 17);
    assert.ok(s.bag.some(special), "uno especial, aunque sea Maldito");
    assert.equal(s.last, undefined);
    assert.equal(s.stats["designs.new"], 0, "no acercan la carta del Club");
    await tap("Menú principal");
    assert.match(await pack.innerText(), /¡Gratis!/, "queda el diario");
    assert.match(await lead.innerText(), /^Aprende a tirar/);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`✔ bienvenida a ${width}×${height}`);
  }
} finally {
  await browser.close();
}
