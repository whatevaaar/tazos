// UX-1 · carga inicial del sitio (dist/), servido por HTTP como Vercel:
// HTML revalidado, sw.js sin caché y a/ (archivos con hash) inmutable.
//
// 1. Primera visita: el loader muestra avance real; el juego abre con wasm +
//    juego + inicio, y calle y canal (Gen I/II, Canal 99) se piden recién
//    después del primer cuadro. Luego se registra el service worker.
// 2. Offline tras la primera visita: recarga sin red y el juego entero
//    abre, Canal 99 incluido (su piso y sus tazos vienen de la caché).
// 3. Actualización: con el service worker de antes de UX-1 instalado
//    (fixtures/sw-viejo), un deploy nuevo toma el control, precachea los
//    archivos nuevos, borra la caché vieja y abre offline.
// 4. Assets por modo (M12, ADR 0005 §3.11): sin red y sin guardado tras la
//    primera visita, cada modo abre por su puerta con lo de la caché; y la
//    puerta de un modo cuyos assets no llegan espera con su aviso y abre al
//    llegar. Con guardado, el arranque no espera el paquete del Club.
//
// node test/e2e/carga.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../dist/", import.meta.url));
const viejo = fileURLToPath(new URL("../fixtures/sw-viejo/", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
let version = "nueva";
const pedidos = [];
const server = http.createServer((q, r) => {
  let f = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (f === "/") f = "/index.html";
  pedidos.push({ f, t: Date.now() });
  const fromOld = version === "vieja" && ["/index.html", "/sw.js"].includes(f);
  const file = path.join(fromOld ? viejo : dist, f);
  if (!file.startsWith(fromOld ? viejo : dist) || !fs.existsSync(file))
    return r.writeHead(404).end();
  r.writeHead(200, {
    "content-type": TYPES[path.extname(f)] ?? "application/octet-stream",
    "cache-control": f.startsWith("/a/")
      ? "public, max-age=31536000, immutable"
      : f === "/sw.js"
        ? "no-cache"
        : "public, max-age=0, must-revalidate",
  });
  r.end(fs.readFileSync(file));
});
await new Promise((ok) => server.listen(0, ok));
// localhost: el juego solo registra el service worker en https o localhost.
const base = `http://localhost:${server.address().port}/`;
const activos = JSON.parse(
  /const ACTIVOS = (\[.*?\]);/.exec(
    fs.readFileSync(path.join(dist, "sw.js"), "utf8"),
  )[1],
);
// Los paquetes de los modos, en el orden en que se bajan (el manifiesto).
const diferidos = JSON.parse(
  /"diferidos":(\[.*?\])/.exec(
    fs.readFileSync(path.join(dist, "index.html"), "utf8"),
  )[1],
);
assert.deepEqual(diferidos.slice(0, 2), ["calle", "canal"]);
const cacheNueva = /const CACHE = "(tazos-[0-9a-f]+)"/.exec(
  fs.readFileSync(path.join(dist, "sw.js"), "utf8"),
)[1];

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const errors = [];
const contexto = async () => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  return { ctx, page };
};
// Espera a que la caché del service worker tenga todo lo de este deploy.
// (waitForFunction no espera promesas: se sondea con evaluate.)
async function hasta(page, fn, arg, ms = 60000) {
  for (const fin = Date.now() + ms; Date.now() < fin;) {
    if (await page.evaluate(fn, arg).catch(() => false)) return;
    await new Promise((ok) => setTimeout(ok, 250));
  }
  throw new Error("carga.js: se acabó el tiempo esperando " + fn.name);
}
const precargado = (page) =>
  hasta(
    page,
    async function cacheCompleta([name, files]) {
      const keys = await caches.keys();
      if (keys.length !== 1 || keys[0] !== name) return false;
      const c = await caches.open(name);
      for (const f of ["./", ...files]) if (!(await c.match(f))) return false;
      return true;
    },
    [cacheNueva, activos],
  );
try {
  // 1. Primera visita.
  {
    const { ctx, page } = await contexto();
    const t0 = Date.now();
    await page.goto(base);
    const barra = page.locator("#boot .barra");
    assert.equal(await barra.getAttribute("role"), "progressbar");
    await page.locator(".dock").waitFor();
    const abierto = Date.now();
    const primeros = pedidos.filter((p) => p.t >= t0 && p.t <= abierto);
    for (const g of ["rapier", "juego", "inicio"])
      assert.ok(
        primeros.some((p) => p.f.startsWith(`/a/${g}.`)),
        `${g} es parte de la primera descarga`,
      );
    for (const g of diferidos)
      assert.ok(
        !primeros.some((p) => p.f.startsWith(`/a/${g}.`)),
        `${g} se pide después del primer cuadro`,
      );
    await precargado(page);
    // Lo diferido se pidió una sola vez: el service worker lo copió de la
    // caché HTTP en vez de volver a la red.
    for (const g of diferidos)
      assert.equal(
        pedidos.filter((p) => p.t >= t0 && p.f.startsWith(`/a/${g}.`)).length,
        1,
        `${g} se baja una sola vez`,
      );

    // 2. Offline: recarga sin red, juego y Canal 99 desde la caché.
    await ctx.setOffline(true);
    await page.reload();
    await page.locator(".dock").waitFor();
    await page.getByText("Jugar", { exact: true }).tap();
    await page.getByText("Canal 99", { exact: true }).tap();
    await page.getByText("Sintonizar", { exact: true }).tap();
    // La cortinilla viste la pantalla con el piso del programa (blob: del
    // paquete canal, que salió de la caché del service worker).
    await hasta(page, function conPiso() {
      const piso = [...document.querySelectorAll("*")]
        .map((e) => e.style.getPropertyValue("--piso"))
        .find(Boolean);
      return /^url\(blob:/.test(piso ?? "");
    });

    // 4a. Sin red y sin guardado: el arranque ya no espera los paquetes de
    // los modos, y cada puerta los saca de la caché del service worker.
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator(".dock").waitFor();
    await page.getByText("Jugar", { exact: true }).tap();
    await page.getByText("De a mentís", { exact: true }).tap();
    await page.getByText(/^Jugar con /).waitFor();
    await page.reload();
    await page.locator(".dock").waitFor();
    await page.getByText("Jugar", { exact: true }).tap();
    await page.getByText("Canal 99", { exact: true }).tap();
    await page.getByText("Sintonizar", { exact: true }).waitFor();
    assert.equal(await page.locator("#sintoniza.failed").count(), 0);
    await ctx.close();
  }

  // 4b. La puerta: Canal 99 espera su paquete con su aviso y abre al llegar.
  {
    const { ctx, page } = await contexto();
    let soltar;
    const llega = new Promise((ok) => (soltar = ok));
    await page.route(/\/a\/canal\./, async (route) => {
      await llega;
      await route.continue();
    });
    await page.goto(base);
    await page.locator(".dock").waitFor();
    await page.getByText("Jugar", { exact: true }).tap();
    await page.getByText("Canal 99", { exact: true }).tap();
    const aviso = page.locator("#sintoniza");
    await aviso.waitFor();
    assert.equal(await aviso.getAttribute("role"), "status");
    assert.equal(await aviso.getAttribute("data-modo"), "canal99");
    assert.equal(
      await aviso.locator("span").textContent(),
      "Sintonizando Canal 99…",
    );
    soltar();
    await aviso.waitFor({ state: "detached" });
    await page.getByText("Sintonizar", { exact: true }).waitFor();
    await ctx.close();
  }

  // 4c. Con guardado, el arranque espera la calle y Canal 99 pero no el
  // paquete del Club (C3, `arranque: false`): ese lo espera su puerta.
  {
    const { ctx, page } = await contexto();
    let soltar;
    const llega = new Promise((ok) => (soltar = ok));
    await page.route(/\/a\/club\./, async (route) => {
      await llega;
      await route.continue();
    });
    await page.addInitScript(() => localStorage.setItem("tazos.c3", "1"));
    await page.goto(base + "?club");
    await page.locator(".dock").waitFor();
    await page.getByText("Jugar", { exact: true }).tap();
    await page.getByText("El Club del Último Tazo", { exact: true }).tap();
    const aviso = page.locator("#sintoniza");
    await aviso.waitFor();
    assert.equal(await aviso.getAttribute("data-modo"), "club");
    assert.equal(
      await aviso.locator("span").textContent(),
      "Abriendo el expediente…",
    );
    soltar();
    await aviso.waitFor({ state: "detached" });
    await page.locator(".expediente-hub").waitFor();
    await ctx.close();
  }

  // 3. Actualización desde el service worker de antes de UX-1.
  {
    version = "vieja";
    const { ctx, page } = await contexto();
    await page.goto(base);
    await page.locator("#viejo").waitFor();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await hasta(page, async function cacheVieja() {
      return (await caches.keys()).includes("tazos-viejo");
    });
    version = "nueva";
    // El service worker viejo todavía sirve su HTML; el navegador revisa
    // sw.js, instala el nuevo, que toma el control y borra la caché vieja.
    await page.reload();
    await precargado(page);
    await page.reload();
    await page.locator(".dock").waitFor();
    await ctx.setOffline(true);
    await page.reload();
    await page.locator(".dock").waitFor();
    await ctx.close();
  }
  assert.deepEqual(errors, []);
  console.log("carga.js: primera visita, offline, actualización y puertas, ok");
} finally {
  await browser.close();
  server.close();
}
