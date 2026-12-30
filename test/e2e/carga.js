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
//    llegar. Con guardado, el arranque no espera el paquete del Club, ni
//    con un intento a medias: su tarjeta sale sin retrato y no salta.
// 5. C2: el paquete del Club no se precarga para todos (ni el cargador ni
//    el service worker lo bajan). Con una invitación pendiente se pide en
//    segundo plano tras el primer cuadro, el service worker lo guarda al
//    pasar y, sin red, la carta sale y el expediente abre desde la caché.
//
// node test/e2e/carga.js (después de npm run build).
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fresh } from "../../src/collection.js";
import { migrate } from "../../src/save.js";
import { modes } from "../../src/modes/index.js";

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
assert.deepEqual(diferidos.slice(0, 3), ["calle", "malditos", "canal"]);
// La segunda cara de los Malditos no detiene el arranque con guardado.
const arranque = JSON.parse(
  /"arranque":(\[.*?\])/.exec(
    fs.readFileSync(path.join(dist, "index.html"), "utf8"),
  )[1],
);
assert.deepEqual(arranque, ["calle", "canal"]);
// C2: los que solo se bajan si se piden (el Club).
const aPedido = JSON.parse(
  /"aPedido":(\[.*?\])/.exec(
    fs.readFileSync(path.join(dist, "index.html"), "utf8"),
  )[1],
);
assert.deepEqual(aPedido, ["club"]);
const opcionales = JSON.parse(
  /const OPCIONALES = (\[.*?\]);/.exec(
    fs.readFileSync(path.join(dist, "sw.js"), "utf8"),
  )[1],
);
assert.ok(opcionales.length === 1 && /^a\/club\./.test(opcionales[0]));
assert.ok(!activos.some((f) => f.startsWith("a/club.")), "no se precachea");
const cacheNueva = /const CACHE = "(tazos-[0-9a-f]+)"/.exec(
  fs.readFileSync(path.join(dist, "sw.js"), "utf8"),
)[1];

// La chapa que gira al cargar es del juego y no espera a la red: sus dos caras
// van en el HTML.
assert.equal(
  fs
    .readFileSync(path.join(dist, "index.html"), "utf8")
    .split("url(data:image/webp;base64,").length - 1,
  2,
  "el frente y el reverso de la chapa de carga van en línea",
);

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
    // Timestamp the first visible dock frame in the page. A busy runner
    // can receive Playwright's waitFor result after deferred requests begin.
    await page.addInitScript(() => {
      const frame = () => {
        const dock = document.querySelector(".dock");
        if (dock?.getBoundingClientRect().width)
          window.firstDockFrame = Date.now();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    const t0 = Date.now();
    await page.goto(base);
    const barra = page.locator("#boot .barra");
    assert.equal(await barra.getAttribute("role"), "progressbar");
    await page.locator(".dock").waitFor();
    await page.waitForFunction(() => window.firstDockFrame);
    const abierto = await page.evaluate(() => window.firstDockFrame);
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
    // caché HTTP en vez de volver a la red. Lo que es a pedido (el Club),
    // ninguna: un jugador sin invitación no lo baja.
    for (const g of diferidos)
      assert.equal(
        pedidos.filter((p) => p.t >= t0 && p.f.startsWith(`/a/${g}.`)).length,
        aPedido.includes(g) ? 0 : 1,
        `${g} se baja ${aPedido.includes(g) ? "solo si se pide" : "una sola vez"}`,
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
    await page.getByText("El Club de la Última Chapa", { exact: true }).tap();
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

  // 4d. Un intento del Club a medias: el inicio sale sin esperar el paquete,
  // con la marca en lugar del retrato; al llegar, el retrato se pone solo y
  // nada cambia de lugar.
  {
    const { ctx, page } = await contexto();
    let soltar;
    const llega = new Promise((ok) => (soltar = ok));
    await page.route(/\/a\/club\./, async (route) => {
      await llega;
      await route.continue();
    });
    const s = { ...migrate(fresh()), warmed: true, coach: 9 };
    s.inbox.push({ id: "club:invite", state: "opened", at: 1 });
    modes.club.run.begin(s, { seed: 5 });
    await page.addInitScript(
      (save) => localStorage.setItem("tazos.v1", save),
      JSON.stringify(s),
    );
    await page.goto(base);
    await page.locator(".dock").waitFor();
    const foto = page.locator(".campana.club .foto");
    const cajas = () =>
      page
        .locator(".campana, .campana .foto, .campana small, .play, .dock")
        .evaluateAll((l) =>
          l.map((e) => {
            const { x, y, width, height } = e.getBoundingClientRect();
            return [x, y, width, height].map(Math.round);
          }),
        );
    assert.ok(await foto.locator("svg").isVisible(), "la marca");
    assert.ok(await foto.locator("img").isHidden(), "sin retrato todavía");
    const antes = await cajas();
    if (process.env.CAPTURAS)
      await page.screenshot({
        path: process.env.CAPTURAS + "/sin-retrato.png",
      });
    soltar();
    await foto.locator("img[src]").waitFor({ timeout: 60000 });
    await hasta(page, function retrato() {
      return document.querySelector(".campana .foto img").naturalWidth > 0;
    });
    assert.deepEqual(await cajas(), antes, "nada salta");
    await ctx.close();
  }

  // 5. C2: con una invitación pendiente, el Club se pide tras el primer
  // cuadro, el service worker lo guarda y sin red la carta y el expediente
  // abren desde la caché.
  {
    const { ctx, page } = await contexto();
    const t0 = Date.now();
    await page.goto(base);
    await page.locator(".dock").waitFor();
    await precargado(page);
    assert.equal(
      pedidos.filter((p) => p.t >= t0 && p.f.startsWith("/a/club.")).length,
      0,
    );
    // La invitación llega (como la dejaría el bus): pendiente.
    const s = { ...migrate(fresh()), warmed: true, coach: 9 };
    s.inbox.push({ id: "club:invite", state: "pending", at: 1 });
    await page.evaluate(
      (save) => localStorage.setItem("tazos.v1", save),
      JSON.stringify(s),
    );
    const t1 = Date.now();
    await page.reload();
    await page.locator(".carta").waitFor({ timeout: 60000 });
    const club = pedidos.filter((p) => p.t >= t1 && p.f.startsWith("/a/club."));
    assert.equal(club.length, 1, "el Club se pide una vez");
    await hasta(
      page,
      async function clubGuardado([name, f]) {
        return !!(await (await caches.open(name)).match(f));
      },
      [cacheNueva, opcionales[0]],
    );
    await ctx.setOffline(true);
    await page.reload();
    await page.locator(".carta").waitFor({ timeout: 60000 });
    await page.getByText("Abrir la carta", { exact: true }).tap();
    await page.getByText("Presentarse", { exact: true }).tap();
    await page.locator(".expediente-hub").waitFor({ timeout: 30000 });
    assert.equal(await page.locator("#sintoniza.failed").count(), 0);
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
