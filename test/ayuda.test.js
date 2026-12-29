// La mano que enseña a lanzar: qué toca enseñar (src/ayuda.js), qué salió mal
// (gesture.js, slip) y cuándo sale y se quita (src/ui/ayuda.js).
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { element, stage } from "./dom.js";
import * as saber from "../src/ayuda.js";
import { fresh } from "../src/collection.js";
import { aim, flick, grip, LIMP, release, slip } from "../src/match/gesture.js";
import { CY } from "../src/match/camera.js";
import { FORCE, lab, LIP, ready, TILT } from "../src/match/physics.js";
import { createView, DEPTH } from "../src/render/view.js";
import { createAyuda, DEDO, SUBE } from "../src/ui/ayuda.js";
import { css } from "../src/ui/ayuda-css.js";

const nueva = (o = {}) => ({ ...fresh(() => 0.3), ...o });
const BIEN = { power: 0.7, tilt: 0.75 },
  PLANA = { power: 0.7, tilt: 0.44 };

test("slip: soltar quieta, jalar como resortera y frenar no son tiros", () => {
  assert.equal(LIMP, FORCE[0], "por debajo el golpe no hace nada");
  assert.equal(slip(null, false, 0, 800), "quieta");
  assert.equal(slip(null, false, 20, 800), "quieta");
  assert.equal(slip(null, false, -90, 800), "abajo");
  assert.equal(slip({ power: 0.24 }, true, 200, 800), "frena");
  assert.equal(slip({ power: 0.31 }, true, 200, 800), null, "es un tiro");
  assert.equal(slip(null, true, 0, 800), null, "se arrepintió");
});

test("arranca: solo es nueva la cuenta que no ha jugado", () => {
  const s = nueva({ warmed: true });
  saber.arranca(s);
  assert.deepEqual([s.coach, s.ayuda], [undefined, { canto: 0 }]);
  // Empieza una partida y recarga: sigue siendo nueva.
  s.active = { table: [], won: [[], []] };
  saber.arranca(s);
  assert.equal(saber.leccion(s, saber.memoria()), "tiro");
  for (const vieja of [
    nueva({ coach: 3 }),
    nueva({ coach: 9 }),
    nueva({ active: {} }),
    nueva({ mastery: { stats: { flips: 4 } } }),
  ]) {
    saber.arranca(vieja);
    assert.ok(saber.sabe(vieja));
    assert.equal(saber.leccion(vieja, saber.memoria()), null);
  }
});

test("lecciones: el tiro, luego el canto, y nunca más", () => {
  const s = nueva(),
    memo = saber.memoria();
  saber.arranca(s);
  assert.equal(saber.tira(s, memo, { power: 0.32, tilt: 0.7 }), false);
  assert.equal(s.coach, undefined, "uno flojo no cuenta como aprendido");
  for (let i = 0; i < saber.SABE; i++) {
    assert.equal(saber.leccion(s, memo), "tiro");
    assert.ok(saber.tira(s, memo, BIEN));
  }
  assert.equal(saber.leccion(s, memo), null, "si inclina bien, espera");
  saber.tira(s, memo, PLANA);
  assert.equal(saber.leccion(s, memo), "canto");
  memo.vio = true;
  saber.tira(s, memo, BIEN);
  assert.equal(s.ayuda.canto, 1);
  assert.equal(saber.leccion(s, memo), null);
  // Volver a fallar varias veces seguidas trae otra vez el tiro.
  for (let i = 1; i < saber.REPASO; i++) saber.suelta(s, memo);
  assert.equal(saber.leccion(s, memo), null);
  saber.suelta(s, memo);
  assert.equal(saber.leccion(s, memo), "tiro");
  saber.tira(s, memo, PLANA);
  assert.equal(saber.leccion(s, memo), null);
  // Quien siempre inclina bien también ve el canto una vez.
  assert.equal(
    saber.leccion({ coach: saber.CANTO_YA, ayuda: { canto: 0 } }, memo),
    "canto",
  );
});

function rig(state) {
  mock.timers.enable({ apis: ["setTimeout"] });
  const s = stage(),
    main = element("main"),
    log = [];
  main.innerHTML =
    '<canvas></canvas><header></header><div id="mano" hidden></div><div id="coach" hidden><span></span></div>';
  main.root = true;
  globalThis.MutationObserver ??= class {
    observe() {}
  };
  for (const el of main.children) el.parentElement = main;
  const ayuda = createAyuda({
    ...{ state, main, screen: s.screen },
    save: () => log.push("save"),
    cara: () => "cara",
    mesa: () => ({ W: 390, H: 844, r: 40, torre: [195, 340], alto: 300 }),
  });
  const mano = main.querySelector("#mano"),
    coach = main.querySelector("#coach");
  return {
    ...{ s, ayuda, log, mano, coach },
    // Lo que se ve: la figura (o null) y el texto.
    ve: () => [
      mano.hidden ? null : mano.className,
      coach.hidden ? null : coach.textContent,
    ],
  };
}
const con = (name, state, body) =>
  test("la mano · " + name, () => {
    try {
      body(rig(state));
    } finally {
      mock.timers.reset();
    }
  });

con(
  "sale sola, se quita al tocar y vuelve si te quedas quieto",
  nueva(),
  (t) => {
    t.ayuda.mira(false);
    assert.deepEqual(t.ve(), [null, null]);
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), ["tiro", saber.textos.tiro]);
    assert.match(t.mano.style.cssText, /--x:195px.*--ty:340px/);
    const antes = t.mano.children[0];
    t.ayuda.mira(true);
    assert.equal(t.mano.children[0], antes, "no reinicia la animación");
    t.ayuda.toca();
    t.ayuda.mira(false);
    assert.deepEqual(t.ve(), [null, null]);
    t.ayuda.mira(true);
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), [null, null], "todavía no");
    mock.timers.tick(3000);
    assert.deepEqual(t.ve(), ["tiro", saber.textos.tiro]);
    t.ayuda.mira(false);
    t.ayuda.mira(true);
    t.ayuda.mira(false);
    mock.timers.tick(3000);
    assert.deepEqual(t.ve(), [null, null], "si algo la tapa, no sale tarde");
  },
);

con("soltar sin impulso lo dice y enseña otra vez", nueva(), (t) => {
  for (const como of ["quieta", "abajo", "frena"]) {
    t.ayuda.falla(como);
    assert.deepEqual(t.ve(), ["tiro", saber.textos[como]]);
  }
});

con(
  "quien ya sabe: solo el aviso, y a la tercera, la mano",
  nueva({ coach: 9 }),
  (t) => {
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), [null, null]);
    t.ayuda.falla("quieta");
    assert.deepEqual(t.ve(), [null, saber.textos.quieta]);
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), [null, saber.textos.quieta]);
    mock.timers.tick(3000);
    assert.deepEqual(t.ve(), [null, null]);
    t.ayuda.falla("frena");
    t.ayuda.falla("frena");
    assert.deepEqual(t.ve(), ["tiro", saber.textos.frena]);
    t.ayuda.tira(BIEN);
    t.ayuda.mira(false);
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), [null, null]);
  },
);

con("el canto, una vez y en su turno", nueva(), (t) => {
  for (let i = 0; i < saber.SABE; i++) t.ayuda.tira(PLANA);
  t.ayuda.mira(true);
  assert.deepEqual(t.ve(), ["canto", saber.textos.canto]);
  t.ayuda.tira(BIEN);
  t.ayuda.mira(false);
  t.ayuda.mira(true);
  mock.timers.tick(9000);
  assert.deepEqual(t.ve(), [null, null]);
  assert.equal(t.log.length, saber.SABE + 1);
});

con("las dos demostraciones, cuando las pides", nueva({ coach: 9 }), (t) => {
  let vuelve = 0;
  t.ayuda.pagina(() => vuelve++);
  assert.equal(t.s.title(), "Cómo se lanza");
  assert.equal(t.s.panel.querySelectorAll(".torre").length, 2);
  t.s.press("Ver el canto");
  assert.equal(t.s.title(), "El canto");
  assert.ok(t.s.panel.querySelector(".lupa"));
  t.s.press("Ver el tiro");
  assert.equal(t.s.title(), "Cómo se lanza");
  t.s.press("Volver");
  assert.equal(vuelve, 1);
});

// El avance de una curva cubic-bezier en el momento x.
function curva([x1, y1, x2, y2], x) {
  const en = (t, p, q) =>
    3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3;
  let [a, b] = [0, 1];
  for (let i = 0; i < 40; i++)
    en((a + b) / 2, x1, x2) < x ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return en(a, y1, y2);
}
test("la mano hace un tiro que sirve: fuerza, inclinación y borde", async () => {
  await ready;
  const frames = css.match(/@keyframes ay-mano-tira \{([\s\S]*?)\n\}/)[1],
    [, desde, bezier] = frames.match(
      /(\d+)% \{[^}]*animation-timing-function: cubic-bezier\(([^)]*)\)/,
    ),
    hasta = +frames.match(
      /(\d+)% \{[^}]*calc\(var\(--dedo\) - var\(--sube\)\)/,
    )[1],
    ciclo = 1000 * css.match(/\.tiro > \* \{ animation: ([\d.]+)s/)[1],
    ms = ((hasta - desde) / 100) * ciclo,
    puntos = bezier.split(",").map(Number);
  for (const [W, H] of [
    [390, 844],
    [320, 568],
  ]) {
    const samples = [],
      en = (t) =>
        flick(
          samples,
          {
            clientY: H * (DEDO - SUBE * curva(puntos, t / ms)),
            timeStamp: t,
          },
          H,
        );
    for (let t = 0; t < ms; t += 1000 / 60) en(t);
    const tiro = release(
      aim(0, SUBE * H, ms, W, H),
      grip(W / 2, DEDO * H, W, H),
      en(ms),
      W,
      H,
    );
    // Ahí voltea casi siempre (HANDOFF, «Primeros tiros»).
    assert.ok(tiro.power > 0.55 && tiro.power < 0.7, "fuerza " + tiro.power);
    assert.ok(tiro.tilt > TILT[1] && tiro.tilt < TILT[2], "canto " + tiro.tilt);
    // Cae en el borde bueno de la de arriba, en Calentar y en las partidas.
    for (const pila of [
      [1, 0, 2, 0, 0],
      Array(6).fill(0),
      Array(7).fill(0),
      Array(9).fill(0),
    ]) {
      const g = lab(pila.length, pila),
        view = Object.assign(createView(), { W, H });
      view.fit(g.pieces);
      const { z } = g.pieces
          .map((b) => b.translation())
          .reduce((a, b) => (b.y > a.y ? b : a)),
        borde = ((tiro.y - H * CY) / (DEPTH * view.S) + view.Z - z).toFixed(3);
      assert.ok(borde > LIP[1] && borde < LIP[2], pila + " " + borde);
      g.w.free();
    }
  }
});

test("la mano solo mueve transform y opacity", () => {
  for (const [, frames] of css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g))
    for (const [, prop] of frames.matchAll(/[{;]\s*([a-z-]+):/g))
      assert.match(prop, /^(transform|opacity|animation-timing-function)$/);
  // Los nombres de @keyframes son de todo el documento.
  for (const [, name] of css.matchAll(/@keyframes ([\w-]+)/g))
    assert.match(name, /^ay-/);
});
