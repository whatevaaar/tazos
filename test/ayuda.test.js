// La mano que enseña a lanzar: qué toca enseñar (src/ayuda.js), qué salió mal
// (gesture.js, slip) y cuándo sale y se quita (src/ui/ayuda.js).
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { element, stage } from "./dom.js";
import * as saber from "../src/ayuda.js";
import { fresh } from "../src/collection.js";
import { LIMP, slip, stretch, reach, toward } from "../src/match/gesture.js";
import { FORCE } from "../src/match/physics.js";
import { createAyuda } from "../src/ui/ayuda.js";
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

test("un martillazo o un barrido con su fuerza no es un tiro mal inclinado", () => {
  const inclina = (power, tilt) => {
    const memo = saber.memoria();
    saber.tira(nueva({ ayuda: { canto: 0 } }), memo, { power, tilt });
    return memo.inclina;
  };
  assert.equal(inclina(0.8, 0.2), false, "martillazo");
  assert.equal(inclina(0.8, 1.1), false, "barrido");
  assert.equal(inclina(0.7, 0.75), false, "precisión");
  assert.equal(inclina(0.6, 0.2), true, "arriba y sin fuerza: plano");
  assert.equal(inclina(0.6, 1.1), true);
  assert.equal(inclina(0.8, 0.44), true, "el pulgar en reposo");
});

test("las técnicas se presentan de una en una, ya que ganaste", () => {
  const s = nueva({ coach: 9, ayuda: { canto: 1 }, stats: {} }),
    memo = saber.memoria(),
    torre = (columna, abre) => () => ({ columna, abre }),
    van = (n) => (s.stats["matches.won"] = n);
  const [m, b] = saber.TECNICAS;
  van(m.ganadas - 1);
  assert.equal(saber.leccion(s, memo, torre(6)), null);
  van(m.ganadas);
  assert.equal(saber.leccion(s, memo, torre(2)), null, "espera una torre");
  // Al abrir voltea dos a lo más: ahí no se promete tres.
  assert.equal(saber.leccion(s, memo, torre(6, true)), null, "al abrir no");
  assert.equal(saber.leccion(s, memo, torre(6)), "martillo");
  memo.nueva = "martillo";
  assert.ok(saber.tira(s, memo, BIEN));
  assert.equal(s.ayuda.tecnicas, 1);
  assert.equal(saber.leccion(s, memo, torre(6)), null);
  van(b.ganadas);
  assert.equal(saber.leccion(s, memo, torre(1)), "barrido");
  memo.nueva = "barrido";
  saber.tira(s, memo, BIEN);
  assert.equal(saber.presentadas(s), 2);
  van(90);
  assert.equal(saber.leccion(s, memo, torre(6)), null);
  // Una cuenta con muchas victorias no ve las dos seguidas.
  const vieja = nueva({
      ...{ coach: 9, ayuda: { canto: 1 }, stats: { "matches.won": 40 } },
    }),
    otra = saber.memoria();
  assert.equal(saber.leccion(vieja, otra, torre(6)), "martillo");
  otra.nueva = "martillo";
  saber.tira(vieja, otra, BIEN);
  assert.equal(saber.leccion(vieja, otra, torre(6)), null);
  vieja.stats["matches.won"]++;
  assert.equal(saber.leccion(vieja, otra, torre(6)), "barrido");
});

test("un guardado sin técnicas, o con algo que no se entiende, empieza en cero", () => {
  for (const tecnicas of [undefined, null, 0, -1, 3, 1.5, "2", {}, NaN])
    assert.equal(saber.presentadas({ ayuda: { canto: 1, tecnicas } }), 0);
  assert.equal(saber.presentadas({}), 0);
  assert.equal(saber.presentadas({ ayuda: { tecnicas: 2 } }), 2);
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
  const sitio = {
    ...{ W: 390, H: 844, r: 40, alto: 300, columna: 6 },
    ...{ torre: [195, 340], punto: [195, 420] },
  };
  const ayuda = createAyuda({
    ...{ state, main, screen: s.screen },
    save: () => log.push("save"),
    cara: () => "cara",
    mesa: () => sitio,
  });
  const mano = main.querySelector("#mano"),
    coach = main.querySelector("#coach");
  return {
    ...{ s, ayuda, log, mano, coach },
    donde: (o) => Object.assign(sitio, o),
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

con(
  "la técnica sale en su tarjeta, sin figura, y al tirar ya no vuelve",
  nueva({ coach: 9, ayuda: { canto: 1 }, stats: { "matches.won": 2 } }),
  (t) => {
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), [null, saber.textos.martillo]);
    // La toca, se arrepiente: vuelve si se queda quieto.
    t.ayuda.mira(false);
    t.ayuda.mira(true);
    assert.deepEqual(t.ve(), [null, null]);
    mock.timers.tick(3000);
    assert.deepEqual(t.ve(), [null, saber.textos.martillo]);
    t.ayuda.tira(BIEN);
    t.ayuda.mira(false);
    t.ayuda.mira(true);
    mock.timers.tick(9000);
    assert.deepEqual(t.ve(), [null, null]);
    assert.deepEqual(t.log, ["save"]);
    // Y queda para repasarla en «Cómo se lanza».
    t.ayuda.pagina(() => {}, "canto");
    const dice = t.s.panel.textContent;
    assert.ok(dice.includes(saber.textos.martillo));
    assert.ok(!dice.includes(saber.textos.barrido));
  },
);

const ganador = nueva({
  ...{ coach: 9, ayuda: { canto: 1 }, stats: { "matches.won": 2 } },
});
con("el martillazo espera a que alguien abra la partida", ganador, (t) => {
  t.donde({ abre: true });
  t.ayuda.mira(true);
  mock.timers.tick(9000);
  assert.deepEqual(t.ve(), [null, null]);
  // Abre: ese tiro no gasta la presentación.
  t.ayuda.tira(BIEN);
  assert.equal(saber.presentadas(ganador), 0);
  t.ayuda.mira(false);
  t.donde({ abre: undefined, columna: 4 });
  t.ayuda.mira(true);
  assert.deepEqual(t.ve(), [null, saber.textos.martillo]);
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

test("la mano solo mueve transform y opacity", () => {
  for (const [, frames] of css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g))
    for (const [, prop] of frames.matchAll(/[{;]\s*([a-z-]+):/g))
      assert.match(prop, /^(transform|opacity|animation-timing-function)$/);
  // Los nombres de @keyframes son de todo el documento.
  for (const [, name] of css.matchAll(/@keyframes ([\w-]+)/g))
    assert.match(name, /^ay-/);
});

test("toward: el dedo que llega a un punto, de vuelta", () => {
  for (const dy of [40, 100, 170, 240, 400])
    assert.ok(Math.abs(stretch(reach(dy, 844), 844) - dy) < 1e-6, dy);
  assert.equal(toward([195, 420], 390, 844).dx, 0);
  assert.ok(toward([300, 420], 390, 844).dx > 0);
});

con("va hacia la torre, y la volteada cae hacia adentro", nueva(), (t) => {
  t.ayuda.mira(true);
  assert.match(t.mano.style.cssText, /--lado:0px.*--giro:0rad.*--salto:40px/);
  t.donde({ torre: [290, 340], punto: [290, 400] });
  t.ayuda.mira(true);
  assert.match(t.mano.style.cssText, /--lado:8\dpx.*--salto:-20px;--baja:68px/);
});
