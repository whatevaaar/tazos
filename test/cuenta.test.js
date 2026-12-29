// Canal 99 contado para quien juega: las fichas, el último tiro y por qué se
// ganó o se perdió (src/modes/canal99/cuenta.js, src/hud.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mesa, mesas } from "./e2e/canal-mesas.js";
import * as hud from "../src/hud.js";
import { play } from "../src/modes/index.js";
import * as tv from "../src/modes/canal99/canal.js";
import { closing } from "../src/modes/canal99/view.js";
import { css } from "../src/hud-css.js";
import { falta, porque, ultimo } from "../src/modes/canal99/cuenta.js";

// Una partida de `ep` que acabó `a`–`b`, con `queda` chapas en la mesa.
const fin = (ep, a, b, { queda = 0, fmt = {}, set } = {}) => {
  const m = mesa(ep).active,
    d = (n) => Array.from({ length: n }, () => ({ id: 1, k: 0 }));
  m.won = [d(a), d(b)];
  m.table = d(queda);
  Object.assign(m.fmt, { shots: [6, 6], winner: a > b ? 0 : 1 }, fmt);
  set?.(m);
  return m;
};

test("por qué: los tiros, la mesa vacía y el cierre anticipado", () => {
  assert.equal(
    porque(fin("gallo", 4, 6, { queda: 1 })),
    "Se acabaron los tiros y quedaste 4 a 6.",
  );
  assert.equal(
    porque(fin("gallo", 6, 4, { queda: 1 })),
    "Se acabaron los tiros y ganaste 6 a 4.",
  );
  assert.equal(
    porque(fin("gallo", 3, 4), { last: true }),
    "Se acabaron las chapas de la mesa y quedaste 3 a 4. Era tu revancha.",
  );
  assert.equal(
    porque(fin("gallo", 1, 3, { queda: 3, fmt: { early: 1, shots: [6, 5] } })),
    "Se acabaron tus tiros y quedaste 1 a 3.",
  );
  const seco = { queda: 3, fmt: { early: 0, shots: [5, 6], turn: 0 } };
  assert.equal(
    porque(fin("gallo", 3, 1, seco)),
    "A Gallo se le acabaron los tiros y ganaste 3 a 1.",
  );
  assert.equal(
    porque(fin("mugre", 3, 1, seco)),
    "A Mugre y Pelusa se les acabaron los tiros y ganaste 3 a 1.",
  );
  const corto = (early) => ({ queda: 1, fmt: { early, shots: [3, 3] } });
  assert.equal(
    porque(fin("gallo", 1, 5, corto(1))),
    "Iban 1 a 5 y en la mesa quedaba 1 chapa: ya no te alcanzaba.",
  );
  assert.match(
    porque(fin("mugre", 5, 1, corto(0))),
    /ya no les alcanzaba a Mugre/,
  );
});

test("por qué: rendirse, el desempate y las mangas de Tito", () => {
  const roto = fin("gallo", 1, 2);
  assert.equal(
    porque(roto, { quit: true }),
    "Dejaste el programa y se lo quedó Gallo.",
  );
  roto.fmt.winner = null;
  assert.equal(porque(roto), "");
  const duelo = (tb, winner) =>
    fin("gallo", 3, 3, { fmt: { tied: [3, 3], tb, winner } });
  assert.equal(
    porque(duelo([0, 1], 1)),
    "Empataron 3 a 3 y en el desempate perdiste 0 a 1.",
  );
  assert.match(porque(duelo([2, 0], 0)), /ganaste 2 a 0/);
  const tito = (mangas, pts, winner) =>
    fin("tito", 0, 0, {
      fmt: { winner },
      set: (m) => Object.assign(m.fmt.series, { mangas, pts }),
    });
  assert.equal(
    porque(tito([1, 2], [1, 3], 1)),
    "Tito ganó 2 de 3 mangas; la última, 1 a 3.",
  );
  assert.equal(
    porque(tito([2, 0], [1, 1], 0)),
    "Ganaste 2 de 3 mangas; la última, en desempate.",
  );
});

test("por qué: la regla del programa, solo si decidió", () => {
  const rocco = (a, b, bonus, winner) =>
    fin("rocco", a, b, {
      fmt: { winner },
      set: (m) => (m.mods.bank.bonus = bonus),
    });
  assert.equal(
    porque(rocco(3, 2, [0, 2], 1)),
    "Quedaste 3 a 4: sus rebotes valieron doble.",
  );
  assert.match(porque(rocco(2, 3, [2, 0], 0)), /tus rebotes valieron doble/);
  assert.doesNotMatch(porque(rocco(1, 4, [0, 1], 1)), /doble/);
  const profe = (a, b, copias, w) =>
    fin("profesor", a, b, {
      set: (m) => m.won[w].slice(0, copias).forEach((d) => (d.copy = true)),
    });
  assert.match(porque(profe(3, 4, 1, 1)), /contó la copia que volteó/);
  assert.match(
    porque(profe(4, 3, 2, 0)),
    /contaron las 2 copias que volteaste/,
  );
  assert.doesNotMatch(porque(profe(1, 4, 1, 1)), /copia/);
});

test("el último tiro y lo que pide", () => {
  const m = mesas.pierde().active;
  assert.equal(ultimo(m), true);
  assert.equal(falta(m), "Con 1 empatas, con 2 ganas");
  m.won[1].push(m.table.pop());
  assert.equal(falta(m), "Necesitas 2");
  m.won[1] = [];
  assert.equal(falta(m), "Con una ganas");
  m.fmt.shots = [5, 5];
  assert.equal(falta(m), "Van empatados");
  m.won[1].push({});
  assert.equal(falta(m), "Vas 1 abajo");
  m.won[0].push({}, {});
  assert.equal(falta(m), "Vas arriba");
  // Ni con un tiro extra, ni con un turno de regalo, ni en un desempate.
  m.mods.canal99.ad = "refresco";
  assert.equal(ultimo(m), false);
  m.mods.canal99.ad = null;
  m.fmt.free = true;
  assert.equal(ultimo(m), false);
  m.fmt.free = false;
  m.fmt.duel = { got: [null, null] };
  assert.equal(ultimo(m), false);
  const t = mesas.manga().active;
  assert.equal(ultimo(t), true);
  t.fmt.series.pts = [0, 1];
  assert.equal(falta(t), "Con 1 empatas, con 2 ganas");
});

test("el primer tiro que no repite: ni extra, ni último, ni causa", () => {
  // La misma mesa, con la regla y guardada antes de ella (sin `opening`).
  for (const opening of [true, false]) {
    const m = mesa("rocco", { opening }).active,
      { format } = play(m);
    m.won[0].push(m.table.pop());
    assert.equal(ultimo(m), false);
    assert.equal(format.after(m, 0, 1), "go");
    assert.deepEqual(m.fmt.shots, [1, 0]);
    // Con la regla pasa el turno; sin ella, te toca el tiro extra.
    assert.equal(m.turn, opening ? 1 : 0);
    const { html, sign } = pinta(m);
    assert.equal(/class="libre"/.test(html), !opening);
    assert.equal(sign.textContent, opening ? "Su turno" : "Tu turno");
    // La causa cuenta lo volteado, repita o no.
    Object.assign(m.fmt, { shots: [6, 6], winner: 0, free: false });
    assert.equal(
      porque(m),
      "Se acabaron los tiros y ganaste 1 a 0.",
      "opening " + opening,
    );
  }
  // Quien abre cargando deja el primer tiro al otro: tampoco es el último.
  const g = mesa("gallo", { opening: true }).active;
  tv.charge(g);
  assert.equal(g.opening, true);
  assert.equal(ultimo(g), false);
});

const pinta = (m, ctx = {}, out = {}) => {
  const sign = { on: {}, classList: { toggle: (c, v) => (sign.on[c] = v) } };
  const named = (i) => (i ? "Rocco" : "Tú");
  const v = hud.onAir(m, { last: ultimo(m), named, ...ctx });
  hud.paint(v, sign, out);
  return { sign, out, v, html: out.innerHTML };
};
const cuantas = (html, re) => (html.match(re) ?? []).length;

test("tablero: fichas que se gastan, tiro extra, mangas y desempate", () => {
  const m = mesa("rocco").active;
  m.fmt.shots = [2, 1];
  const { html, out, sign } = pinta(m);
  assert.match(html, /aria-label="Le quedan 4 de 6"/);
  assert.match(html, /aria-label="Le quedan 5 de 6"/);
  assert.equal(cuantas(html, /<i class="ya">/g), 3);
  assert.equal(cuantas(html, /<i class="va">/g), 1, "la que está en juego");
  assert.match(html, /class="cuenta callada">TIRO 3\/6/);
  assert.equal(sign.textContent, "Tu turno");
  // Al gastarse, cae una vez, aunque se repinte.
  m.fmt.shots = [3, 1];
  assert.equal(cuantas(pinta(m, {}, out).html, /ya gasta/g), 1);
  assert.equal(cuantas(pinta(m, {}, out).html, /ya gasta/g), 1);
  m.fmt.free = true;
  const extra = pinta(m).html;
  assert.match(extra, /class="libre" role="img" aria-label="Tiro extra">\+1/);
  assert.equal(cuantas(extra, /<i class="va">/g), 0);
  Object.assign(m.fmt, { free: false, shots: [5, 6] });
  const fin = pinta(m);
  assert.equal(fin.sign.textContent, "¡Último tiro!");
  assert.equal(fin.sign.on.ultimo, true);
  Object.assign(m.fmt, { shots: [6, 5] });
  m.turn = 1;
  assert.equal(pinta(m).sign.textContent, "Su último tiro");
  m.turn = 0;
  Object.assign(m.fmt, { tied: [2, 2], duel: { got: [1, null] } });
  const duelo = pinta(m).html;
  assert.match(duelo, /Le quedan 0 de 1.*Le quedan 1 de 1/);
  assert.match(duelo, /class="cuenta">EMPATE 2–2/);
  const t = mesas.final().active,
    tito = pinta(t).html;
  assert.match(tito, /Le quedan 1 de 3. Mangas ganadas: 1/);
  assert.match(tito, /★☆/);
  assert.match(css, /prefers-reduced-motion: no-preference/);
});

test("la línea de la mesa cuando se cierra antes del último tiro", () => {
  const dice = (ep, early, o = {}) =>
    closing(fin(ep, 0, 0, { fmt: { early, winner: early, ...o } }));
  assert.match(dice("gallo", 0), /A Gallo ya no le quedan tiros/);
  assert.match(
    dice("mugre", 0, { shots: [3, 3] }),
    /A Mugre y Pelusa ya no les alcanzan las chapas/,
  );
  assert.match(dice("gallo", 1), /¡Se acabaron tus tiros! Gallo ya ganó/);
  assert.match(
    dice("mugre", 1, { shots: [3, 3] }),
    /¡Ya no te alcanzan! Mugre y Pelusa ya ganaron/,
  );
  assert.match(dice("tito", 0, { winner: null }), /¡Manga para ti!/);
  assert.match(dice("tito", 1, { winner: null }), /Manga para Tito/);
  assert.match(dice("tito", 0), /¡Ya es tuyo! Mangas 0–0/);
  assert.match(dice("tito", 1), /¡Ya no te alcanzan! Mangas/);
});
