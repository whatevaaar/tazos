// C3 · rendimiento de una mesa grande del Club (Playwright, Tazos.html).
//
// La mesa más grande que reporta C1 (tools/club.js, experto): 57 tazos en
// una sola torre (un saldo de 19 contra los 38 del examinador). Arma esa
// prueba con el run real, la deja en la mesa (run.live) y mide, a 390×844
// con la CPU a 4x (CDP), el tiempo entre cuadros (requestAnimationFrame)
// durante tiros completos, del toque al reposo. Imprime p50, p95 y máximo
// y deja una captura de la torre.
//
//   npm run build && node tools/medir-club.mjs [saldo] [tiros] [captura.png]
//
// C4: EXAMINADOR=<id> arma la prueba de ese examinador (por omisión, la
// primera), con su tema puesto: mesa, motivo y remates. Cada tiro se mide
// del toque al reposo y COLA ms más (900 por omisión), para que entren el
// cambio de turno y el cierre de ronda, que es cuando el motivo se mueve.
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import { fresh, rollAs } from "../src/collection.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";
import club from "../src/modes/club/index.js";
import { episode } from "../src/modes/canal99/encounters.js";

// saldo 0: de referencia, un programa de Canal 99 (Pancho, su torre de 9).
const saldo = Number(process.argv[2] ?? 19),
  tiros = Number(process.argv[3] ?? 4),
  png = process.argv[4] ?? null;
const W = 390,
  H = 844;

// La cuenta con un intento cuyo saldo es `saldo` y su prueba en la mesa.
function save() {
  const s = { ...migrate(fresh(seeded(1)), seeded(1)), warmed: true, coach: 9 };
  if (!saldo) {
    const tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 },
      m = episode(tour);
    m.turn = 0;
    s.canal = { tours: 1, wins: 0, found: [], tour, prize: null };
    s.active = m;
    return { s, n: m.table.length };
  }
  const { run } = club;
  run.begin(s, { seed: 4242, now: 1 });
  run.seen(s, "rules");
  const r = s.progress.club.run,
    at = club.config.ORDER.indexOf(process.env.EXAMINADOR ?? ""),
    rand = seeded(9);
  if (at > 0) r.at = at;
  r.pool = Array.from({ length: saldo }, (_, i) => ({
    ...rollAs(i % 3 === 0 ? 2 : i % 3, false, rand),
    play: true,
    tid: i + 1,
  }));
  r.next = saldo + 1;
  const m = run.match(s);
  r.live = true;
  return { s, n: m.table.length };
}

const html = fs.readFileSync(new URL("../Tazos.html", import.meta.url));
const server = http.createServer((q, r) =>
  r.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html),
);
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${server.address().port}/Tazos.html?prueba&club`;
// GPU=1: con la GPU de la máquina (ANGLE). Sin ella, Chromium headless
// dibuja WebGL por software y ni la calle llega a 30 fps con la CPU a 4x.
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: [
    "--no-sandbox",
    ...(process.env.GPU
      ? ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
      : []),
  ],
});
try {
  const { s, n } = save();
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((save) => {
    if (localStorage.getItem("tazos.v1") == null)
      localStorage.setItem("tazos.v1", save);
  }, JSON.stringify(s));
  await page.goto(url);
  const cdp = await context.newCDPSession(page);
  const gl = await page.evaluate(() => {
    const c = document.createElement("canvas").getContext("webgl");
    const e = c?.getExtension("WEBGL_debug_renderer_info");
    return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?";
  });
  await page
    .locator("#turno", { hasText: /Tu turno/i })
    .waitFor({ timeout: 60000 });
  await page.waitForTimeout(800);
  if (png) await page.screenshot({ path: png });
  await cdp.send("Emulation.setCPUThrottlingRate", {
    rate: Number(process.env.CPU ?? 4),
  });
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  const frames = [];
  for (let k = 0; k < tiros; k++) {
    if (await page.locator("section:not([hidden])").count()) break;
    await page
      .locator("#turno", { hasText: /Tu turno/i })
      .waitFor({ timeout: 120000 });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      window.__frames = [];
      let last = performance.now();
      const tick = (t) => {
        window.__frames.push(t - last);
        last = t;
        if (window.__frames.length < 2000)
          window.__raf = requestAnimationFrame(tick);
      };
      window.__raf = requestAnimationFrame(tick);
    });
    const x = W / 2 + (k % 2 ? 12 : -12),
      y = H * 0.74;
    await touch("touchStart", x, y);
    for (let i = 1; i <= 6; i++) {
      await touch("touchMove", x, y - H * 0.05 * i);
      await page.waitForTimeout(16);
    }
    await touch("touchEnd");
    // Hasta el reposo: el tiro pendiente se borra al asentarse.
    await page.waitForFunction(
      () => {
        const s = JSON.parse(localStorage.getItem("tazos.v1"));
        return !(s.active ?? s.progress?.club?.run?.match)?.pending;
      },
      null,
      { timeout: 120000, polling: 100 },
    );
    await page.waitForTimeout(Number(process.env.COLA ?? 900));
    frames.push(
      ...(await page.evaluate(() => {
        cancelAnimationFrame(window.__raf);
        return window.__frames.slice(1);
      })),
    );
  }
  frames.sort((a, b) => a - b);
  const q = (p) =>
    frames[Math.min(frames.length - 1, Math.floor(p * frames.length))];
  console.log(
    JSON.stringify({
      gl,
      cpu: Number(process.env.CPU ?? 4),
      examinador: saldo ? s.progress.club.run.match.enc : null,
      mesa: n,
      saldo,
      cuadros: frames.length,
      p50: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +frames.at(-1).toFixed(1),
      errores: errors,
    }),
  );
} finally {
  await browser.close();
  server.close();
}
