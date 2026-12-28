// Fase 72: frame times of Canal 99 shows on a phone-sized screen.
//
//   node tools/perf.mjs [Tazos.html] [--rate 4] [--gpu-software] [--only tito1,pancho]
//
// Opens the compiled page at 390x844 (DPR 2), throttles the CPU through CDP
// (Emulation.setCPUThrottlingRate) and measures requestAnimationFrame
// intervals (avg / p95 / max) plus main-thread time per second, idle on the
// table and during a throw (yours and the host's answer). --gpu-software
// runs WebGL and compositing on SwiftShader: a slow GPU stand-in, since a
// desktop GPU hides fill-rate costs a phone pays. Numbers vary between runs
// (thermal, GPU clocks): compare two builds in the same session, twice.
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { episode } from "../src/modes/canal99/encounters.js";

const args = process.argv.slice(2),
  flag = (k) => {
    const i = args.indexOf(k);
    return i < 0 ? null : (args.splice(i, 2)[1] ?? "");
  },
  rate = Number(flag("--rate") ?? 4),
  only = flag("--only")?.split(","),
  software = args.includes("--gpu-software"),
  html = path.resolve(args.find((a) => !a.startsWith("--")) ?? "Tazos.html");

const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: software
    ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : ["--enable-gpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.addInitScript(() => {
  window.__ft = [];
  window.__rec = false;
  const loop = (t) => {
    if (window.__rec) window.__ft.push(t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});
const url = pathToFileURL(html).href + "?prueba";
await page.goto(url + "#practica");
await page.waitForSelector("[aria-pressed=true]");
// Any setting saves the game, so there is a save to put a match into.
await page.locator("#home").click();
await page.locator(".gear").tap();
await page.getByText("Vibración: normal", { exact: true }).tap();
const cdp = await page.context().newCDPSession(page);
await cdp.send("Performance.enable");
const gl = await page.evaluate(() => {
  const g = document.createElement("canvas").getContext("webgl2"),
    e = g?.getExtension("WEBGL_debug_renderer_info");
  return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?";
});
const touch = (type, x, y) =>
  cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y }],
  });
const metrics = async () =>
  Object.fromEntries(
    (await cdp.send("Performance.getMetrics")).metrics.map((m) => [
      m.name,
      m.value,
    ]),
  );
async function measure(ms, act) {
  const a = await metrics();
  await page.evaluate(() => {
    window.__ft = [];
    window.__rec = true;
  });
  if (act) await act();
  await page.waitForTimeout(ms);
  const ft = await page.evaluate(() => {
    window.__rec = false;
    return window.__ft;
  });
  const b = await metrics(),
    d = ft
      .slice(1)
      .map((t, i) => t - ft[i])
      .sort((x, y) => x - y),
    per = (k) => Math.round(((b[k] - a[k]) * 1000) / (ms / 1000));
  return {
    frames: d.length,
    avg: +(d.reduce((s, v) => s + v, 0) / d.length).toFixed(1),
    p95: +d[Math.floor(d.length * 0.95)].toFixed(1),
    max: +d.at(-1).toFixed(1),
    "main ms/s": per("TaskDuration"),
    "script ms/s": per("ScriptDuration"),
  };
}
const saturday = {
  id: 94,
  seed: 31,
  eps: ["pancho", "chicas", "rocco", "gallo", "tito"],
  at: 4,
  seen: 4,
};
const shows = {
  pancho: () => episode({ id: 90, seed: 5, eps: ["pancho", "tito"], at: 0 }),
  tito1: () => episode(saturday),
  titoFin: () => {
    const m = episode(saturday);
    Object.assign(m.fmt.series, {
      manga: 2,
      shots: [2, 2],
      pts: [0, 0],
      mangas: [1, 1],
    });
    return m;
  },
};
const rows = {};
for (const [name, make] of Object.entries(shows)) {
  if (only && !only.includes(name)) continue;
  const m = make();
  m.turn = 0;
  await page.evaluate((m) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    s.active = m;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, m);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.reload();
  await page.waitForFunction(
    () => /Tu turno/i.test(document.querySelector("#turno")?.textContent),
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(1500);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  rows[name + " · quieto"] = await measure(4000);
  rows[name + " · tiro"] = await measure(7000, async () => {
    await touch("touchStart", 195, 844 * 0.74);
    await touch("touchMove", 195, 844 * 0.6);
    await touch("touchMove", 195, 844 * 0.42);
    await touch("touchEnd");
  });
}
const header = path.basename(html) + " · CPU " + rate + "x · " + gl;
console.log(header);
console.table(rows);
if (!only || only.includes("cortinilla")) {
  for (const k in rows) delete rows[k];
  // Tito's live cortinilla, then the start of manga 1.
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.evaluate((t) => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    const c = ((s.progress ??= {}).canal99 ??= {
      ...{ v: 1, tours: 0, wins: 0, found: [], prize: null, flags: {} },
    });
    c.tour = t;
    c.parked = null;
    s.active = null;
    localStorage.setItem("tazos.v1", JSON.stringify(s));
  }, saturday);
  await page.reload();
  await page.getByText("Jugar", { exact: true }).tap({ force: true });
  await page
    .getByRole("button", { name: /^Canal 99/ })
    .first()
    .tap();
  await page.getByText("Seguir viendo", { exact: true }).tap();
  await page.getByText("¡Que empiece el show!").waitFor();
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  rows["tito · cortinilla"] = await measure(3000);
  rows["tito · arranque"] = await measure(4000, () =>
    page.getByText("¡Que empiece el show!").tap(),
  );
}
console.table(rows);
await browser.close();
