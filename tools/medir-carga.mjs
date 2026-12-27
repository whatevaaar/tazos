// UX-1: tiempo hasta el primer tiro de un jugador nuevo, con red lenta.
//
//   node tools/medir-carga.mjs [dist] [--runs 5]
//
// Sirve el sitio compilado (por defecto dist/) como Vercel: brotli (calidad
// 5, cerca de lo que entrega Vercel) en HTML, JS, wasm y JSON; a/ inmutable.
// Abre 390x844 (DPR 2) con la CPU a 4x y, en 4G (9 Mbps, 60 ms) y 3G rápido
// (1.6 Mbps, 150 ms), mide: inicio interactivo (el dock), primer tiro
// (Calentar listo para tirar) y bytes transferidos hasta ahí y en total.
// Imprime la mediana. Para comparar con otra versión, compílala y pasa su
// dist/ como argumento.
import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import zlib from "node:zlib";

const args = process.argv.slice(2);
const at = args.indexOf("--runs");
const runs = at < 0 ? 5 : Number(args.splice(at, 2)[1]);
const dist = path.resolve(args[0] ?? "dist");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
};
const COMPRIME = new Set([".html", ".js", ".wasm", ".json", ".webmanifest"]);
const memo = new Map();
const server = http.createServer((q, r) => {
  let f = decodeURIComponent(new URL(q.url, "http://x").pathname);
  if (f === "/") f = "/index.html";
  const file = path.join(dist, f);
  if (!file.startsWith(dist) || !fs.existsSync(file))
    return r.writeHead(404).end();
  const ext = path.extname(f);
  const h = {
    "content-type": TYPES[ext] ?? "application/octet-stream",
    "cache-control": f.startsWith("/a/")
      ? "public, max-age=31536000, immutable"
      : "public, max-age=0, must-revalidate",
  };
  let body = fs.readFileSync(file);
  if (COMPRIME.has(ext) && /br/.test(q.headers["accept-encoding"] ?? "")) {
    if (!memo.has(file))
      memo.set(
        file,
        zlib.brotliCompressSync(body, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
        }),
      );
    body = memo.get(file);
    h["content-encoding"] = "br";
  }
  r.writeHead(200, { ...h, "content-length": body.length }).end(body);
});
await new Promise((ok) => server.listen(0, ok));
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--no-sandbox"],
});
const mediana = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
const MB = (n) => (n / 1e6).toFixed(2) + " MB";
try {
  for (const [red, kbps, rtt] of [
    ["4G", 9000, 60],
    ["3G rápido", 1600, 150],
  ]) {
    const filas = [];
    for (let i = 0; i < runs; i++) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: rtt,
        downloadThroughput: (kbps * 1000) / 8,
        uploadThroughput: (750 * 1000) / 8,
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      let bytes = 0;
      cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
      const t0 = Date.now();
      await page.goto(base, { waitUntil: "commit" });
      await page.locator(".dock").waitFor({ timeout: 240000 });
      const dock = Date.now() - t0;
      await page.getByText("Calentar · aprende a tirar").tap();
      await page.waitForSelector("footer:not([hidden])", { timeout: 120000 });
      const tiro = Date.now() - t0,
        primeros = bytes;
      // Lo diferido (calle, canal) termina de bajar en segundo plano.
      await page.waitForTimeout(rtt === 60 ? 8000 : 30000);
      filas.push({ dock, tiro, primeros, total: bytes });
      await ctx.close();
    }
    const m = (k) => mediana(filas.map((f) => f[k]));
    console.log(
      `${red}: inicio ${(m("dock") / 1000).toFixed(1)} s · primer tiro ` +
        `${(m("tiro") / 1000).toFixed(1)} s · ${MB(m("primeros"))} hasta el ` +
        `primer tiro · ${MB(m("total"))} en total (mediana de ${runs})`,
    );
  }
} finally {
  await browser.close();
  server.close();
}
