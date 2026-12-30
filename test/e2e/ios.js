// La app de iOS sin iPhone (ADR 0010): el paquete de `build:ios` con el puente
// de verdad de Capacitor (native-bridge.js) y un lado nativo simulado, que
// guarda aparte y se le pueden inyectar fallas. No prueba WebKit ni el
// teléfono: eso solo se ve en TestFlight.
//
// node test/e2e/ios.js (compila lo suyo y al final deja dist/ como la web).
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { fresh } from "../../src/collection.js";
import { round } from "../../src/match/rules.js";
import { seeded } from "../../src/rng.js";
import { migrate } from "../../src/save.js";
import { codigo } from "../../src/pase.js";

const raiz = new URL("../../", import.meta.url);
process.chdir(fileURLToPath(raiz));
const build = (...args) => execFileSync("node", ["tools/build.js", ...args]);
const app = fs.mkdtempSync(path.join(os.tmpdir(), "volteazo-ios-"));
try {
  build("--ios");
  fs.cpSync("dist", app, { recursive: true });
} finally {
  build();
}
const puente = fs.readFileSync(
  "node_modules/@capacitor/ios/Sources/Capacitor/assets/native-bridge.js",
  "utf8",
);
assert.deepEqual(
  fs.readdirSync(app).sort(),
  ["a", "index.html"],
  "ni service worker ni páginas del sitio",
);
const pedidos = [];
const server = http.createServer((q, r) => {
  const u = new URL(q.url, "http://x").pathname,
    f = path.join(app, u === "/" ? "index.html" : u);
  pedidos.push(u);
  if (!fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, {
    "content-type": u === "/" ? "text/html" : "application/octet-stream",
  }).end(fs.readFileSync(f));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
// El lado de Swift: recibe lo que manda el puente y contesta.
function swift() {
  const oyen = [];
  window.golpes = [];
  const responde = (m, data, error) =>
    window.Capacitor.fromNative({
      ...{ callbackId: m.callbackId, pluginId: m.pluginId },
      ...{ methodName: m.methodName, success: !error, data, error },
      save: m.methodName === "addListener",
    });
  const hace = {
    async Preferences(m) {
      const r = await window.nativo(m.methodName, m.options);
      if (r === "nunca") return;
      if (r === "falla") return responde(m, null, { message: "falla" });
      responde(m, r);
    },
    Haptics(m) {
      window.golpes.push(m.options.style);
      responde(m, {});
    },
    App(m) {
      if (m.methodName === "addListener") oyen.push(m);
    },
  };
  window.activa = (isActive) => oyen.forEach((m) => responde(m, { isActive }));
  window.webkit = {
    messageHandlers: { bridge: { postMessage: (m) => hace[m.pluginId]?.(m) } },
  };
  const f = (name) => ({ name, rtype: "promise" });
  const metodos = {
    Preferences: ["get", "set", "remove", "keys"],
    Haptics: ["impact"],
    App: [],
  };
  window.Capacitor = {
    PluginHeaders: Object.entries(metodos).map(([name, m]) => ({
      name,
      methods: [
        ...m.map(f),
        { name: "addListener", rtype: "callback" },
        f("removeListener"),
      ],
    })),
  };
}
// Un teléfono: su almacén nativo sobrevive a que se borre la página.
async function telefono(nativo = new Map(), falla = {}) {
  const context = await browser.newContext({
    ...{ viewport: { width: 390, height: 844 }, hasTouch: true },
    ...{ isMobile: true, reducedMotion: "reduce" },
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X)",
  });
  const errors = [],
    fuera = [];
  await context.exposeFunction("nativo", (metodo, { key, value } = {}) => {
    if (falla[metodo]) return falla[metodo];
    if (metodo === "get") return { value: nativo.get(key) ?? null };
    if (metodo === "keys") return { keys: [...nativo.keys()] };
    if (metodo === "set") nativo.set(key, value);
    if (metodo === "remove") nativo.delete(key);
    return {};
  });
  await context.addInitScript(swift);
  await context.addInitScript(puente);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (q) => {
    if (!/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(q.url()))
      fuera.push(q.url());
  });
  const abre = async () => {
    await page.goto(url);
    await page.waitForSelector("#boot", { state: "detached", timeout: 40000 });
  };
  await abre();
  const lee = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1")));
  const cierra = async () => {
    assert.deepEqual(errors, []);
    assert.deepEqual(fuera, [], "nada sale del teléfono");
    await context.close();
  };
  return { ...{ context, page, nativo, falla, abre, lee, cierra } };
}
const toca = (page, texto) =>
  page.getByText(texto, { exact: true }).first().click();
const partida = (n = 1) => {
  const s = migrate(fresh(seeded(n)), seeded(n));
  s.warmed = true;
  s.coach = 9;
  for (let i = 0; i < n; i++)
    s.bag.push({
      id: 24 + i,
      k: 0,
      uid: s.next++,
      got: { how: "sobre", at: 1 },
    });
  return migrate(s, seeded(n));
};
const mejor = (nativo) =>
  ["tazos.v1.a", "tazos.v1.b"]
    .map((k) => JSON.parse(nativo.get(k) ?? "null"))
    .filter(Boolean)
    .sort((a, b) => b.n - a.n)[0];
// Espera a que se cumpla, no un tiempo: lo nativo se escribe aparte.
async function hasta(cumple, que, ms = 40000) {
  for (const fin = Date.now() + ms; !cumple();) {
    assert.ok(Date.now() < fin, "no llegó: " + que);
    await new Promise((ok) => setTimeout(ok, 20));
  }
}
// Toca un botón que recarga la página, y espera a la página nueva.
async function recarga(page, texto) {
  await page.evaluate(() => (window.deAntes = true));
  await toca(page, texto);
  await page.waitForFunction(() => !window.deAntes, null, { timeout: 40000 });
  await page.waitForSelector("#boot", { state: "detached", timeout: 40000 });
  await page.locator(".dock").waitFor({ timeout: 40000 });
}
const nativa = (nativo) => JSON.parse(mejor(nativo)?.raw ?? "null");
// La partida que se quitó, si ya están en lo nativo su respaldo y la nota.
const quitada = (nativo) =>
  JSON.parse(nativo.get(nativo.get("volteazo.anterior")) ?? "null");
const foto = async (page, name) =>
  process.env.CAPTURAS &&
  page.screenshot({ path: `${process.env.CAPTURAS}/${name}.png` });
const done = (t) => console.log("✔ " + t);

try {
  // ── 1. Primera vez: sin red, sin service worker, sin instalar ───────────
  const uno = await telefono();
  await uno.page.locator(".dock").waitFor();
  await uno.page.getByLabel("Ajustes").click();
  const ajustes = await uno.page.locator("section").innerText();
  assert.doesNotMatch(ajustes, /Instalar|no disponible/);
  assert.match(ajustes, /Vibración: normal/);
  await toca(uno.page, "Vibración: normal");
  await uno.page.waitForFunction(() => window.golpes.length > 0);
  await toca(uno.page, "Privacidad");
  await uno.page.getByText(/no recopila/).waitFor();
  await foto(uno.page, "ios-privacidad");
  await toca(uno.page, "Volver");
  assert.equal(
    await uno.page.evaluate(async () =>
      navigator.serviceWorker
        ? (await navigator.serviceWorker.getRegistrations()).length
        : 0,
    ),
    0,
  );
  await uno.page.waitForTimeout(1500);
  assert.ok(!pedidos.includes("/sw.js"));
  const guardada = await uno.lee();
  assert.equal(guardada.haptics.level, "strong");
  assert.deepEqual(JSON.parse(mejor(uno.nativo).raw), guardada);
  done("primera vez: vibra, guarda en el teléfono y no pide nada de fuera");

  // ── 2. iOS borra localStorage: la partida vuelve ─────────────────────────
  await uno.page.evaluate(() => localStorage.clear());
  await uno.abre();
  assert.deepEqual(await uno.lee(), guardada);
  await uno.cierra();
  done("iOS borra localStorage y la partida sigue");

  // ── 3. El almacén nativo no contesta: avisa y no pisa la buena ───────────
  const buena = new Map(uno.nativo),
    tres = await telefono(buena, { get: "falla", keys: "falla" });
  await tres.page.locator(".dock").waitFor();
  assert.match(
    await tres.page.locator("section").innerText(),
    /No se borró: cierra la app/,
  );
  await tres.page.getByLabel("Ajustes").click();
  for (let i = 0; i < 6; i++)
    await tres.page.getByText(/^Vibración en menús/).click();
  assert.deepEqual([...buena], [...uno.nativo], "no se escribió encima");
  delete tres.falla.get;
  delete tres.falla.keys;
  await tres.abre();
  assert.deepEqual(await tres.lee(), guardada, "vuelve la buena");
  await tres.cierra();
  done("sin leer el almacén: avisa, no lo pisa y después regresa");

  // ── 4. Traer la partida de la web ────────────────────────────────────────
  const cuatro = await telefono(),
    { page } = cuatro;
  await page.getByLabel("Ajustes").click();
  // Con algo guardado aquí, hay qué respaldar.
  await page.getByText(/^Vibración en menús/).click();
  await toca(page, "Pasar mi partida");
  assert.equal(await page.getByText("Guardar en un archivo").count(), 0);
  await toca(page, "Traer una partida");
  await page.locator("textarea").fill("hola");
  await toca(page, "Revisar");
  assert.match(await page.locator("section").innerText(), /no es un código/);
  const web = partida(5);
  await page.locator("textarea").fill(codigo(JSON.stringify(web)));
  await toca(page, "Revisar");
  assert.match(await page.locator(".partidas").innerText(), /13 chapas/);
  // Lo peor: nada de lo que se escribe al cambiar llega al teléfono. No se
  // queda esperando, y al abrir se repone.
  const mia = await cuatro.lee();
  cuatro.falla.set = "nunca";
  await recarga(page, "Reemplazar mi partida");
  assert.deepEqual(await cuatro.lee(), web);
  assert.equal(quitada(cuatro.nativo), null);
  delete cuatro.falla.set;
  await cuatro.abre();
  await hasta(
    () => quitada(cuatro.nativo) && nativa(cuatro.nativo).bag.length === 13,
    "la de antes, respaldada también en el teléfono",
  );
  assert.deepEqual(nativa(cuatro.nativo), web);
  assert.deepEqual(quitada(cuatro.nativo), mia);
  // Aunque iOS borre localStorage, la de antes se puede recuperar.
  await page.evaluate(() => localStorage.clear());
  await cuatro.abre();
  await page.getByLabel("Ajustes").click();
  await toca(page, "Pasar mi partida");
  await toca(page, "Recuperar la anterior");
  // Con el teléfono contestando, al recargar ya está todo allá.
  await recarga(page, "Recuperar esta partida");
  assert.deepEqual(await cuatro.lee(), mia);
  assert.deepEqual(nativa(cuatro.nativo), mia);
  assert.deepEqual(quitada(cuatro.nativo), web);
  await cuatro.cierra();
  done("la partida de la web llega a la app, y la de antes se recupera");

  // ── 5. Una llamada a media partida: calla y pausa ────────────────────────
  const s = partida(1),
    piezas = [30, 31, 32, 33, 34, 35].map((id, i) => ({
      id,
      k: 0,
      uid: 90 + i,
    }));
  s.bag.push(...piezas);
  s.next = 200;
  s.active = round(
    piezas.slice(0, 3),
    piezas.slice(3).map((d, i) => ({ id: d.id, k: 0, rid: 900 + i })),
    false,
    0,
  );
  s.active.rival = "memo";
  const cinco = await telefono();
  await cinco.page.evaluate(
    (raw) => window.__nativo.storage.setItem("tazos.v1", raw),
    JSON.stringify(s),
  );
  await cinco.page.waitForTimeout(300);
  await cinco.abre();
  await cinco.page.getByText(/^Tu turno$/i).waitFor({ timeout: 30000 });
  await cinco.page.evaluate(() => window.activa(false));
  await cinco.page.getByText("Continuar", { exact: true }).waitFor();
  await cinco.page.evaluate(() => window.activa(true));
  await cinco.page.waitForTimeout(300);
  assert.ok(
    await cinco.page.getByText("Continuar", { exact: true }).isVisible(),
  );
  await toca(cinco.page, "Continuar");
  await cinco.page.getByText(/^Tu turno$/i).waitFor();
  await cinco.cierra();
  done("una llamada pausa la partida, y al volver espera tu toque");
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
  fs.rmSync(app, { recursive: true, force: true });
}
