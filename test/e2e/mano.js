// El dedo hace lo que enseña la mano, leído de la propia animación en la
// página: si la mano miente, la chapa no voltea. Devuelve cuántas volteó.
import { dedo } from "./dedo.js";

const CUADROS = 14;
// En la página: qué fue del tiro, según lo guardado.
function mira(que) {
  const s = JSON.parse(localStorage.getItem("tazos.v1")),
    m = s.active ?? s.progress?.club?.run?.match;
  if (que === "salió") return !!m?.pending || !m?.opening;
  if (que === "cayó") return !m?.pending;
  return m?.won[0].length ?? -1;
}
export async function imita(page) {
  await page.waitForSelector("#mano.tiro:not([hidden])", { timeout: 30000 });
  // Dónde está la punta del dedo en cada momento, del CSS ya calculado.
  const camino = await page.evaluate((n) => {
    const halo = document.querySelector("#mano .halo"),
      a = halo.getAnimations()[0],
      { duration } = a.effect.getComputedTiming(),
      [baja, sube] = [0.34, 0.42].map((k) => k * duration);
    a.pause();
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = baja + ((sube - baja) * i) / n;
      // Un pelo antes del último cuadro: ahí ya empieza a despegarse.
      a.currentTime = Math.min(t, sube - 0.01);
      const r = halo.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2, (t - baja) / 1000];
    });
  }, CUADROS);
  const touch = dedo(await page.context().newCDPSession(page)),
    t0 = Date.now() / 1000;
  for (const [i, [x, y, t]] of camino.entries())
    await touch(i ? "touchMove" : "touchStart", x, y, t0 + t);
  await touch("touchEnd", 0, 0, t0 + camino.at(-1)[2] + 0.001);
  await page.waitForFunction(mira, "salió", { timeout: 10000 });
  await page.waitForFunction(mira, "cayó", { timeout: 30000 });
  return page.evaluate(mira, "volteadas");
}
