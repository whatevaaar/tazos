// «Pasar mi partida» en la web, en los dos tamaños: todo cabe, el código se
// copia, el archivo se baja, y en otro teléfono la partida llega idéntica.
//
// node test/e2e/pase.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fresh } from "../../src/collection.js";
import { seeded } from "../../src/rng.js";
import { migrate } from "../../src/save.js";

const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((_, r) =>
  r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const guardado = (last, extra = 0) => {
  const s = {
    ...migrate(fresh(seeded(1)), seeded(1)),
    ...{ last, warmed: true, coach: 9 },
  };
  for (let i = 0; i < extra; i++)
    s.bag.push({
      id: 24 + i,
      k: 0,
      uid: s.next++,
      got: { how: "sobre", at: 1 },
    });
  return JSON.stringify(migrate(s, seeded(1)));
};
async function abre([width, height], raw) {
  const context = await browser.newContext({
    ...{ viewport: { width, height }, hasTouch: true, isMobile: true },
    ...{ reducedMotion: "reduce", permissions: ["clipboard-write"] },
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((s) => {
    if (!localStorage.getItem("tazos.v1")) localStorage.setItem("tazos.v1", s);
  }, raw);
  await page.goto(url);
  await page.locator(".dock").waitFor({ timeout: 40000 });
  const toca = (t) => page.getByText(t, { exact: true }).first().click();
  const cabe = async (que) => {
    if (process.env.CAPTURAS)
      await page.screenshot({
        path: `${process.env.CAPTURAS}/${que}-${width}x${height}.png`,
      });
    const l = await page.evaluate(() => {
      const s = document.querySelector("section");
      return {
        sobra: s.scrollHeight - s.clientHeight,
        lados: s.scrollWidth - s.clientWidth,
        chicos: [...s.querySelectorAll("button")]
          .filter((b) => b.getBoundingClientRect().height < 44)
          .map((b) => b.textContent),
      };
    });
    assert.deepEqual(l, { sobra: 0, lados: 0, chicos: [] }, que);
  };
  await page.getByLabel("Ajustes").click();
  await cabe("ajustes");
  await toca("Pasar mi partida");
  await cabe("pasar");
  return { context, page, errors, toca, cabe };
}

try {
  for (const size of [
    [320, 568],
    [390, 844],
  ]) {
    const suya = guardado(5, 9),
      uno = await abre(size, suya);
    await uno.toca("Copiar mi código");
    await uno.page.getByText(/^Copiado/).waitFor();
    await uno.cabe("copiado");
    const [baja] = await Promise.all([
      uno.page.waitForEvent("download"),
      uno.toca("Guardar en un archivo"),
    ]);
    assert.equal(baja.suggestedFilename(), "mi-partida-volteazo.txt");
    const archivo = await baja.path(),
      texto = fs.readFileSync(archivo, "utf8");
    assert.match(texto, /^VOLTEAZO1\./);

    const dos = await abre(size, guardado(7));
    await dos.toca("Traer una partida");
    await dos.cabe("traer");
    await dos.page.locator("textarea").fill(texto.slice(0, -5));
    await dos.toca("Revisar");
    await dos.page.getByText(/llegó incompleto/).waitFor();
    await dos.cabe("incompleto");
    await dos.page.locator("input[type=file]").setInputFiles({
      name: "mi-partida-volteazo.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(texto),
    });
    await dos.page.locator(".partidas").waitFor();
    assert.match(await dos.page.locator(".partidas").innerText(), /17 chapas/);
    await dos.cabe("reemplazar");
    await dos.toca("Reemplazar mi partida");
    await dos.page.locator(".dock").waitFor({ timeout: 40000 });
    assert.equal(
      await dos.page.evaluate(() => localStorage.getItem("tazos.v1")),
      suya,
      "idéntica, byte por byte",
    );
    // Y de regreso: la de antes vuelve igual, y la otra queda en su lugar.
    const suyaDe = () =>
      dos.page.evaluate(() => localStorage.getItem("tazos.v1"));
    for (const [vuelve, chapas] of [
      [guardado(7), /8 chapas/],
      [suya, /17 chapas/],
    ]) {
      await dos.page.getByLabel("Ajustes").click();
      await dos.toca("Pasar mi partida");
      await dos.cabe("con-anterior");
      await dos.toca("Recuperar la anterior");
      const primera = dos.page.locator(".partidas > div").first();
      assert.match(await primera.innerText(), chapas);
      await dos.cabe("recuperar");
      await dos.toca("Recuperar esta partida");
      await dos.page.locator(".dock").waitFor({ timeout: 40000 });
      assert.equal(await suyaDe(), vuelve);
    }
    assert.deepEqual([...uno.errors, ...dos.errors], []);
    await uno.context.close();
    await dos.context.close();
    console.log("✔ pasar la partida a " + size.join("×"));
  }
} finally {
  await browser.close();
  server.close();
}
