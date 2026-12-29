// El dedo hace lo que enseña la mano, leído de la propia animación en la
// página: si la mano miente, la chapa no voltea. Devuelve cuántas volteó.
import { dedo } from "./dedo.js";

const CUADROS = 14;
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
  const activa = () => {
    const s = JSON.parse(localStorage.getItem("tazos.v1"));
    return s.active ?? s.progress?.club?.run?.match;
  };
  await page.waitForFunction(
    `(${activa})()?.pending || !(${activa})()?.opening`,
    null,
    { timeout: 10000 },
  );
  await page.waitForFunction(`!(${activa})()?.pending`, null, {
    timeout: 30000,
  });
  return page.evaluate(`(${activa})()?.won[0].length ?? -1`);
}
