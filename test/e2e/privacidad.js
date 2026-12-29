// privacidad.html (ADR 0010): la dirección que se da en la App Store abre la
// página, también a quien ya tiene el juego instalado, y el service worker ni
// la guarda ni pone el juego en su lugar. El texto es el de src/privacidad.js.
//
// node test/e2e/privacidad.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { PRIVACIDAD } from "../../src/privacidad.js";

const dist = new URL("../../dist/", import.meta.url);
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png" };
const server = http.createServer((q, r) => {
  const f = new URL(q.url, "http://x").pathname.slice(1) || "index.html",
    file = new URL(f, dist);
  if (!fs.existsSync(file)) return r.writeHead(404).end();
  r.writeHead(200, {
    "content-type": TYPES[f.split(".").pop()] ?? "application/octet-stream",
  }).end(fs.readFileSync(file));
});
await new Promise((ok) => server.listen(0, ok));
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
try {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } }),
      page = await context.newPage();
    const revisa = async (que) => {
      await page.goto(base + "privacidad.html");
      assert.equal(await page.title(), "Privacidad · Volteazo", que);
      assert.deepEqual(
        await page.locator("main > p:not(:has(small))").allInnerTexts(),
        PRIVACIDAD,
        que,
      );
      await page.getByRole("img", { name: "Volteazo", exact: true }).waitFor();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        que + ": sobra ancho",
      );
    };
    await revisa("sin haber abierto el juego");
    if (process.env.CAPTURAS)
      await page.screenshot({
        path: `${process.env.CAPTURAS}/web-privacidad-${width}x${height}.png`,
      });
    await page.getByText("Ir al juego").click();
    await page.locator(".dock, #boot").first().waitFor();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await revisa("con el juego instalado");
    assert.ok(!(await page.evaluate(() => caches.match("privacidad.html"))));
    // Sin red, el juego sigue abriendo.
    await context.setOffline(true);
    await page.goto(base);
    assert.equal(await page.title(), "Volteazo");
    await context.close();
    console.log(`✔ la política de privacidad a ${width}×${height}`);
  }
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
