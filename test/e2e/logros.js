// Logros por modo (el PR #102 rehecho sobre el bus de progreso, Playwright,
// Tazos.html). El aviso de desbloqueo al cerrar Canal 99 lo prueba mobile.js.
//
// 1. Con algo nuevo en Canal 99, Logros abre en esa pestaña. Cada sección
//    cuenta lo suyo (Calle 6, Canal 99 3), con sus récords y el medidor al
//    siguiente sobre.
// 2. Maestrías: una ruta por acabado que se abre y se cierra; la edición
//    conseguida se abre en el álbum.
// 3. A 390×560 la lista queda bajo el título y se desplaza sola.
//
// node test/e2e/logros.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { fresh } from "../../src/collection.js";

// Por HTTP, no por file://: en Linux, Chromium a veces recarga una página
// file:// con el localStorage vacío, y el guardado inicial vuelve a entrar
// con sus novedades (ver caracterizacion.js). 127.0.0.1: sin service worker.
const html = fs.readFileSync(new URL("../../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  new URL(q.url, "http://x").pathname === "/Tazos.html"
    ? r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html)
    : r.writeHead(404).end(),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html?prueba`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const t0 = Date.now();
const done = (name) => console.log(`✔ ${name} (${Date.now() - t0} ms)`);

// Seis logros (dos sobres ganados, sin abrir), «En el aire» sin ver y la
// edición de Plástico en el álbum.
function veteran() {
  const s = { ...fresh(), warmed: true, coach: 9 };
  s.bag.push({ id: 0, k: 0, edition: 0, safe: true, uid: s.next++ });
  s.mastery = {
    stats: { wins: 4, run: 2, best: 3, shows: 1, wins0: 1, total0: 20 },
    earned: { first: true, triple: true, show: true },
    packs: [1, 3],
    news: ["En el aire"],
  };
  Object.assign(s.mastery.earned, { win0: true, total0: true, skill0: true });
  s.mastery.stats.chain0 = 3;
  return s;
}

async function open(save, viewport) {
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // El guardado inicial solo con el storage vacío; __primed dice si entró.
  await page.addInitScript((save) => {
    window.__primed = localStorage.getItem("tazos.v1") == null;
    if (window.__primed) localStorage.setItem("tazos.v1", save);
  }, JSON.stringify(save));
  await page.goto(url);
  await page.locator(".dock").waitFor({ timeout: 30000 });
  const read = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  return { context, page, errors, read };
}

try {
  const { context, page, errors, read } = await open(veteran(), {
    width: 390,
    height: 560,
  });
  const visible = () => page.locator(".feat:visible").count();
  const pressed = () =>
    page.locator('.goal-tabs [aria-pressed="true"]').innerText();
  await page.getByText("Logros", { exact: true }).tap();
  await page.locator(".masteries").waitFor();

  // ── 1. Secciones por modo ──────────────────────────────────────────────
  assert.equal(await page.locator(".feat").count(), 21);
  assert.match(await pressed(), /^Canal 99 •\s*1\/3$/);
  assert.equal(await visible(), 3);
  // Lo nuevo va primero y se marca; las novedades ya se vieron.
  assert.match(
    await page.locator(".feat:visible").first().innerText(),
    /En el aire\s*Nuevo/i,
  );
  assert.deepEqual((await read()).mastery.news, []);
  const meter = await page.locator(".goal-meter").innerText();
  assert.match(meter, /6 \/ 21/);
  assert.match(meter, /Faltan 3 logros para un sobre con holográfico/);
  assert.equal(
    await page.locator("section > button.gold").innerText(),
    "Abrir sobre · Holográfico (1/2)",
  );
  await page.locator('[data-goal="0"]').tap();
  assert.match(await pressed(), /^Calle\s*2\/6$/);
  assert.equal(await visible(), 6);
  assert.match(
    await page.locator(".records:visible").innerText(),
    /4\s*Victorias\s*2\s*Mejor racha\s*3\s*De un tiro/,
  );
  done("Logros por modo: pestañas, cuentas, récords y sobre siguiente");

  // ── 2. Maestrías ───────────────────────────────────────────────────────
  await page.locator('[data-goal="2"]').tap();
  assert.match(await pressed(), /^Maestrías\s*3\/12$/);
  assert.equal(await page.locator(".route").count(), 4);
  assert.equal(await visible(), 0);
  const first = page.locator(".route summary").first();
  assert.match(await first.innerText(), /Plástico[\s\S]*3\/3/);
  await first.tap();
  assert.equal(await visible(), 3);
  await first.tap();
  assert.equal(await visible(), 0);
  // Solo la edición conseguida se abre en el álbum.
  assert.equal(await page.locator("[data-ed]").count(), 1);
  await first.tap();
  await page.getByText("Ver edición en el álbum").tap();
  await page.locator(".masteries").waitFor({ state: "detached" });
  assert.ok((await read()).albumSeen.includes(9), "abrió la edición");
  done("Maestrías: rutas que se abren y la edición en el álbum");

  // ── 3. Cabe en un teléfono chico ───────────────────────────────────────
  await page.reload();
  await page.locator(".dock").waitFor({ timeout: 30000 });
  // La recarga abre lo guardado, no el guardado inicial otra vez.
  assert.equal(await page.evaluate(() => window.__primed), false);
  await page.getByText("Logros", { exact: true }).tap();
  // Sin novedades abre en la primera.
  assert.match(await pressed(), /^Calle/);
  await page.locator('[data-goal="2"]').tap();
  await page.locator(".route summary").first().tap();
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
  assert.ok(
    await page
      .locator("section > button")
      .last()
      .evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight),
    "Menú principal a la vista",
  );
  assert.deepEqual(errors, []);
  await context.close();
  done("Logros cabe a 390×560 y la lista se desplaza");
} finally {
  await browser.close();
  server.close();
}
