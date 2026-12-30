// La app de Android sin teléfono (ADR 0015): el paquete de `build:android` con
// el puente de verdad de Capacitor (native-bridge.js) y un lado nativo simulado
// que guarda aparte y manda el botón de atrás. No prueba el WebView, el gesto ni
// las barras del sistema: eso solo se ve en un teléfono.
//
// node test/e2e/android.js (compila lo suyo y al final deja dist/ como la web).
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { fresh } from "../../src/collection.js";
import { offer } from "../../src/modes/calle/apuesta.js";
import { round } from "../../src/match/rules.js";
import { seeded } from "../../src/rng.js";
import { migrate } from "../../src/save.js";
import { mesas } from "./canal-mesas.js";
import { dedo } from "./dedo.js";

const W = 390,
  H = 844,
  ESPERA = 40000;
process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
const build = (...args) => execFileSync("node", ["tools/build.js", ...args]);
const app = fs.mkdtempSync(path.join(os.tmpdir(), "volteazo-android-"));
try {
  build("--android");
  fs.cpSync("dist", app, { recursive: true });
} finally {
  build();
}
assert.deepEqual(
  fs.readdirSync(app).sort(),
  ["a", "index.html"],
  "ni service worker ni páginas del sitio",
);
const puente = fs.readFileSync(
  "node_modules/@capacitor/android/capacitor/src/main/assets/native-bridge.js",
  "utf8",
);
const server = http.createServer((q, r) => {
  const u = new URL(q.url, "http://x").pathname,
    f = path.join(app, u === "/" ? "index.html" : u);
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

// El lado de Java: el puente le habla con texto, y él contesta igual.
function java() {
  const oyen = [];
  Object.assign(window, { golpes: [], fondos: 0 });
  navigator.vibrate = (p) => (window.golpes.push(p), true);
  // El rival, siempre igual: sus tiros no voltean.
  Math.random = () => 0.5;
  const responde = (m, data) =>
    window.androidBridge.onmessage({
      data: JSON.stringify({
        ...{ callbackId: m.callbackId, pluginId: m.pluginId },
        ...{ methodName: m.methodName, success: true, data },
        save: m.methodName === "addListener",
      }),
    });
  const hace = {
    Preferences: async (m) =>
      responde(m, await window.nativo(m.methodName, m.options)),
    Haptics: () => window.golpes.push("Haptics"),
    App(m) {
      if (m.methodName === "addListener") return oyen.push(m);
      if (m.methodName === "minimizeApp") window.fondos++;
      responde(m, {});
    },
  };
  window.androidBridge = {
    postMessage(texto) {
      const m = JSON.parse(texto);
      hace[m.pluginId]?.(m);
    },
  };
  const avisa = (evento, data) =>
    oyen
      .filter((m) => m.options.eventName === evento)
      .forEach((m) => responde(m, data));
  window.activa = (isActive) => avisa("appStateChange", { isActive });
  window.atras = () => avisa("backButton", { canGoBack: false });
  const f = (name) => ({ name, rtype: "promise" });
  const metodos = {
    Preferences: ["get", "set", "remove", "keys"],
    Haptics: ["impact"],
    App: ["minimizeApp", "exitApp"],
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

// Un teléfono con `save` en el almacén nativo, como lo deja una restauración:
// sin nada en el localStorage del WebView.
async function telefono(save) {
  const nativo = new Map();
  if (save) {
    const { suma } = await import("../../src/suma.js"),
      raw = JSON.stringify(save);
    nativo.set("tazos.v1.a", JSON.stringify({ n: 1, suma: suma(raw), raw }));
  }
  const context = await browser.newContext({
    ...{ viewport: { width: W, height: H }, hasTouch: true, isMobile: true },
    reducedMotion: "reduce",
    userAgent:
      "Mozilla/5.0 (Linux; Android 17; Pixel 10 Build/X; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/150.0.0.0 Mobile Safari/537.36",
  });
  const errors = [],
    fuera = [];
  await context.exposeFunction("nativo", (metodo, { key, value } = {}) => {
    if (metodo === "get") return { value: nativo.get(key) ?? null };
    if (metodo === "keys") return { keys: [...nativo.keys()] };
    if (metodo === "set") nativo.set(key, value);
    if (metodo === "remove") nativo.delete(key);
    return {};
  });
  await context.addInitScript(java);
  await context.addInitScript(puente);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (q) => {
    if (!/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(q.url()))
      fuera.push(q.url());
  });
  await page.goto(url);
  await page.waitForSelector("#boot", { state: "detached", timeout: ESPERA });
  const toque = dedo(await context.newCDPSession(page));
  return {
    ...{ page, nativo },
    atras: () => page.evaluate(() => window.atras()),
    fondos: () => page.evaluate(() => window.fondos),
    titulo: () => page.locator("section h1").textContent(),
    lee: () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("tazos.v1"))),
    // click del DOM: después de un tiro por CDP, Chromium descarta el tap.
    toca: (texto) =>
      page
        .locator("section button")
        .getByText(texto, { exact: true })
        .first()
        .evaluate((b) => b.click()),
    inicio: () => page.locator(".dock").waitFor({ timeout: ESPERA }),
    pausa: () => page.locator("section.pausa").waitFor({ timeout: ESPERA }),
    turno: () =>
      page.waitForFunction(
        () =>
          document.querySelector("section").hidden &&
          /Tu turno/i.test(document.querySelector("#turno").textContent),
        null,
        { timeout: ESPERA },
      ),
    // Un tiro que se va de lado, lejos de la torre.
    falla: async () => {
      const x = W / 2,
        y = H * 0.74;
      await toque("touchStart", x, y);
      for (let i = 1; i <= 4; i++)
        await toque("touchMove", x + 35 * i, y - 30 * i);
      await toque("touchEnd");
    },
    cierra: async () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(fuera, [], "nada sale del teléfono");
      await context.close();
    },
  };
}
const veterano = () => ({
  ...migrate(fresh(seeded(1)), seeded(1)),
  ...{ warmed: true, coach: 9, foe: "lola" },
});
function calle() {
  const s = veterano(),
    mias = s.bag.filter((d) => d.uid !== s.launcher).slice(0, 3);
  s.active = round(mias, offer(s, mias, s.foe), false, 0);
  s.active.rival = s.foe;
  return s;
}
const done = (t) => console.log("✔ " + t);

try {
  // ── 1. Pantallas: atrás regresa una por una, y en el inicio sale ─────────
  const uno = await telefono();
  await uno.inicio();
  await uno.page.getByLabel("Ajustes").click();
  const ajustes = await uno.page.locator("section").innerText();
  assert.doesNotMatch(ajustes, /Instalar|no disponible/);
  await uno.toca("Vibración: normal");
  await uno.page.waitForFunction(() => window.golpes.length > 0);
  assert.ok(
    !(await uno.page.evaluate(() => window.golpes.includes("Haptics"))),
    "los pulsos del catálogo, con la Vibration API",
  );
  await uno.toca("Privacidad");
  const politica = await uno.page.locator("section").innerText();
  assert.match(politica, /cuenta de Google/);
  assert.doesNotMatch(politica, /iCloud/);
  await uno.atras();
  assert.equal(await uno.titulo(), "Ajustes");
  await uno.toca("Pasar mi partida");
  await uno.toca("Traer una partida");
  await uno.atras();
  assert.equal(await uno.titulo(), "Pasar mi partida");
  await uno.atras();
  assert.equal(await uno.titulo(), "Ajustes");
  await uno.atras();
  await uno.inicio();
  assert.equal(await uno.fondos(), 0);
  await uno.atras();
  assert.equal(await uno.fondos(), 1, "en el inicio, al fondo");
  // Calentar no es una partida: atrás regresa al inicio.
  await uno.page.evaluate(() =>
    [...document.querySelectorAll("section button")]
      .find((b) => /^Aprende a tirar/.test(b.textContent))
      .click(),
  );
  await uno.page.waitForFunction(
    () => document.querySelector("section").hidden,
  );
  await uno.atras();
  await uno.inicio();
  assert.equal(await uno.fondos(), 1);
  await uno.cierra();
  done("atrás cierra pantallas, y en el inicio manda la app al fondo");

  // ── 2. A media partida: pausa, seguir, y con el tiro en el aire ──────────
  const s = calle(),
    dos = await telefono(s);
  await dos.turno();
  const antes = (await dos.lee()).active;
  assert.deepEqual(antes.table.length, s.active.table.length, "se restauró");
  await dos.atras();
  await dos.pausa();
  await dos.atras();
  await dos.turno();
  assert.deepEqual((await dos.lee()).active, antes, "la partida, intacta");
  await dos.falla();
  await dos.page.waitForFunction(
    () => JSON.parse(localStorage.getItem("tazos.v1")).active.pending,
  );
  // Dos veces seguidas: la segunda no cancela la pausa pedida.
  await dos.atras();
  await dos.atras();
  await dos.pausa();
  assert.ok((await dos.lee()).active, "nunca se abandona");
  assert.equal(await dos.fondos(), 0);
  // Salir de la app con la pausa abierta: al volver sigue ahí, ya guardada.
  await dos.page.evaluate(() => window.activa(false));
  await dos.page.evaluate(() => window.activa(true));
  assert.equal(await dos.titulo(), "Pausa");
  await dos.cierra();
  done("a media partida abre la pausa, y otra vez la cierra");

  // ── 3. Salir de la app calla y pausa ─────────────────────────────────────
  const tres = await telefono(calle());
  await tres.turno();
  await tres.page.evaluate(() => window.activa(false));
  await tres.pausa();
  await tres.cierra();
  done("al salir de la app, la partida queda en pausa");

  // ── 4. Una pregunta no se salta ──────────────────────────────────────────
  const cuatro = await telefono(mesas.vicky());
  await cuatro.turno();
  await cuatro.falla();
  const pregunta = cuatro.page.locator("#ask");
  await pregunta.waitFor({ timeout: ESPERA });
  const mesa = (await cuatro.lee()).active;
  await cuatro.atras();
  assert.ok(await pregunta.isVisible(), "sigue la pregunta");
  assert.ok(await cuatro.page.locator("section").isHidden(), "y sin pausa");
  assert.deepEqual((await cuatro.lee()).active, mesa);
  await cuatro.page.locator("#ask .yes").evaluate((b) => b.click());
  await pregunta.waitFor({ state: "hidden" });
  await cuatro.cierra();
  done("la pregunta de Vicky espera tu respuesta");
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
  fs.rmSync(app, { recursive: true, force: true });
}
