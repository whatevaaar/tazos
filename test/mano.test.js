// La mano que enseña a lanzar hace un tiro que de verdad voltea, en cada mesa
// que arma un modo: su gesto (el del CSS), con un dedo a 60 Hz, el gesto que
// lee el juego y el motor. En el navegador, test/e2e/ayuda.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mesa } from "./e2e/canal-mesas.js";
import { blanco, meta } from "../src/ayuda.js";
import { fresh } from "../src/collection.js";
import { CY } from "../src/match/camera.js";
import { open } from "../src/match/engine.js";
import { aim, flick, grip, release, toward } from "../src/match/gesture.js";
import { normal, ready, TILT } from "../src/match/physics.js";
import * as tv from "../src/modes/canal99/canal.js";
import { ORDER } from "../src/modes/club/config.js";
import * as run from "../src/modes/club/run.js";
import { VERSION_VIDAS } from "../src/modes/club/vidas.js";
import { play } from "../src/modes/index.js";
import { createView } from "../src/render/view.js";
import { seeded } from "../src/rng.js";
import { css } from "../src/ui/ayuda-css.js";
import { CICLO, DEDO, SUBE } from "../src/ui/ayuda.js";

// El avance de una curva cubic-bezier en el momento x.
function curva([x1, y1, x2, y2], x) {
  const en = (t, p, q) =>
    3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3;
  let [a, b] = [0, 1];
  for (let i = 0; i < 40; i++)
    en((a + b) / 2, x1, x2) < x ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return en(a, y1, y2);
}
// Los eventos de un dedo que hace lo que hace la mano sobre `mesa` (lo que
// lee del CSS: cuándo sube y con qué curva) y el tiro que lee game.js.
function dedo({ W, H, punto }) {
  const frames = css.match(/@keyframes ay-mano-tira \{([\s\S]*?)\n\}/)[1],
    [, desde, bezier] = frames.match(
      /(\d+)% \{[^}]*animation-timing-function: cubic-bezier\(([^)]*)\)/,
    ),
    hasta = +frames.match(
      /(\d+)% \{[^}]*var\(--lado\)\), calc\(var\(--dedo\) - var\(--sube\)\)/,
    )[1],
    { dx, dy } = toward(punto, W, H),
    ms = ((hasta - desde) / 100) * CICLO * 1000 * (dy / (H * SUBE)),
    paso = bezier.split(",").map(Number),
    en = (t) => ({
      clientX: W / 2 + dx * curva(paso, t / ms),
      clientY: H * DEDO - dy * curva(paso, t / ms),
      timeStamp: t,
    }),
    samples = [],
    baja = en(0);
  let ancla = baja,
    mano = grip(baja.clientX, baja.clientY, W, H),
    tiro = null;
  flick(samples, baja, H);
  const tiempos = [];
  for (let t = 1000 / 60; t < ms; t += 1000 / 60) tiempos.push(t);
  for (const e of [...tiempos, ms].map(en)) {
    const sube = baja.clientY - e.clientY;
    if (!tiro && Math.abs(sube) < 16) {
      ancla = e;
      mano = grip(e.clientX, baja.clientY, W, H);
    }
    const t = aim(e.clientX - ancla.clientX, sube, e.timeStamp, W, H),
      v = flick(samples, e, H);
    tiro = t && release(t, mano, v, W, H);
  }
  return tiro;
}
// Cada mesa que un modo arma, y una regada a media partida.
const programa = (ep, set) => {
  const m = mesa(ep).active;
  set?.(m);
  return m;
};
const examen = (id) => {
  const s = { ...fresh(() => 0.3) };
  run.begin(s, { seed: 5, now: 0, revision: VERSION_VIDAS });
  run.slot(s).run.at = ORDER.indexOf(id);
  return run.match(s);
};
const MESAS = {
  pancho: () => programa("pancho"),
  mugre: () => programa("mugre"),
  "mugre, sin la torre alta": () =>
    programa("mugre", (m) => {
      m.table = m.table.filter((d) => d.tower === 0);
    }),
  "Tito con dos torres": () =>
    programa("tito", (m) => {
      m.mods.tito.plan[0] = "mugre";
      m.table = tv.refill(m);
    }),
  ...Object.fromEntries(ORDER.map((id) => [id, () => examen(id)])),
};
for (const [nombre, arma] of Object.entries(MESAS))
  test("la mano hace un tiro que sirve · " + nombre, async () => {
    await ready;
    for (const [W, H] of [
      [390, 844],
      [320, 568],
    ]) {
      let voltea = 0;
      const N = +(process.env.VER ?? 6);
      for (let k = 0; k < N; k++) {
        const m = arma();
        m.turn = 0;
        const eng = open(m, play(m));
        eng.ready(true);
        const { pieces } = eng.world,
          view = Object.assign(createView(), { W, H });
        view.fit(pieces);
        const b = blanco(pieces, m.table),
          tiro = dedo({ W, H, ...meta(view, pieces, b) }),
          donde = nombre + " a " + W;
        assert.notEqual(m.table[pieces.indexOf(b)].owner, 0, "no a la tuya");
        assert.ok(tiro.power > 0.5 && tiro.power < 0.75, donde + tiro.power);
        assert.ok(tiro.tilt > TILT[1] && tiro.tilt < TILT[2], donde);
        const params = eng.throw(
          {
            ...{ x: view.floorX(tiro.x), z: view.floorZ(tiro.y) },
            ...{ p: tiro.power, angle: tiro.angle, tilt: tiro.tilt },
            ...{ yaw: 0, kind: 0 },
            pos: {
              x: view.floorX(tiro.origin),
              y: 12,
              z: view.Z + (((0.742 - CY) * H) / view.S + 7.2) / 0.8,
            },
          },
          seeded(k + 1),
        );
        eng.fire(params);
        while (!eng.step());
        // Las que cuentan: en el Club, las tuyas no.
        if (
          eng.world.pieces.some(
            (d, i) => normal(d) < 0 && m.table[i].owner !== 0,
          )
        )
          voltea++;
        eng.close();
      }
      if (process.env.VER) console.log(nombre, W, voltea + "/" + N);
      assert.ok(voltea >= N - 1, `${nombre} a ${W}: ${voltea} de ${N}`);
    }
  });
