// La ficha única de una prueba (src/modes/club/ficha.js): qué dice, qué se
// puede sacar de la apuesta y qué se guarda. Las reglas, en
// club-cambista.test.js y club-vidas.test.js.
import test from "node:test";
import assert from "node:assert/strict";
import { element, stage } from "./dom.js";
import * as ficha from "../src/modes/club/ficha.js";
import { css } from "../src/modes/club/ficha-css.js";
import { minis } from "../src/modes/club/minis.js";
import { apuesta } from "../src/modes/club/cambista.js";
import { ORDER } from "../src/modes/club/config.js";
import { begin, rivalStake } from "../src/modes/club/run.js";

function abrir(at, { extra = 0, first = false, set } = {}) {
  const s = { bag: [], next: 1, granted: [] },
    r = begin(s, { seed: 5, revision: 3 });
  r.at = at;
  for (let i = 0; i < at; i++)
    r.log.push({ enc: ORDER[i], winner: 0, start: 4, end: i ? 3 : 5 });
  for (let i = 0; i < extra; i++) r.pool.push({ ...r.pool[0], tid: 90 + i });
  set?.(r);
  const { kit } = stage(),
    panel = element();
  panel.root = true;
  const p = ficha.page(r, kit, { first, rand: () => 0 });
  panel.innerHTML =
    p.body +
    p.actions
      .map(([t, , c]) => `<button class="${c ?? ""}">${t}</button>`)
      .join("");
  let saves = 0;
  ficha.wire(panel, r, { kit, save: () => saves++, reduce: true });
  const $ = (q) => panel.querySelector(q);
  return {
    ...{ r, p, $, panel },
    saves: () => saves,
    mias: panel.querySelectorAll("button.pieza"),
    juegan: () => apuesta(r).map((d) => d.tid),
    oro: () => $("button.gold"),
    pista: () => $(".pista").textContent,
  };
}

test("cada examinador: su regla en 8 palabras, su miniatura y las dos pilas", () => {
  assert.deepEqual(Object.keys(ficha.cortas), ORDER);
  for (const [at, id] of ORDER.entries()) {
    const t = abrir(at);
    assert.ok(ficha.cortas[id].split(" ").length <= 8, id);
    assert.ok(minis[id] && css.includes(`data-mini="${id}"`), id);
    assert.equal(t.$(".frase").textContent, ficha.cortas[id]);
    assert.ok(t.$(".mini").children.length > 1, "ya pintada");
    assert.equal(
      t.panel.querySelectorAll(".suyas .pieza").length,
      rivalStake(t.r).length,
    );
    assert.equal(t.panel.querySelectorAll(".tuyas .pieza").length, 4);
    assert.match(t.$(".riesgo").textContent, /se acaba/);
    t.$(".duda").click();
    assert.match(t.$(".completa").textContent, /golpe directo/);
    assert.ok(t.$(".vista").hidden);
  }
});

test("la primera prueba apuesta todo, como siempre: nada que tocar", () => {
  const t = abrir(0, { first: true });
  assert.equal(t.mias.length, 0);
  assert.equal(t.$(".pista"), null);
  assert.equal(t.$(".kicker").textContent, "Prueba 1 de 4");
  assert.match(t.$(".meta").textContent, /^Vacía su pila/);
  assert.deepEqual(
    t.p.actions.map((a) => a[0]),
    ["Apostar las cuatro", "Guardar y volver"],
  );
  assert.equal(abrir(1).$(".meta"), null);
});

test("tocar una tuya la saca de la apuesta y se guarda; otro toque la regresa", () => {
  const t = abrir(1);
  assert.match(t.$(".kicker").textContent, /^Venciste al Coleccionista · \+1$/);
  assert.match(
    abrir(2).$(".kicker").textContent,
    /^Venciste a Madame Fortuna · −1$/,
  );
  assert.equal(t.p.actions[1][0], "El Cambista");
  assert.equal(t.pista(), "Toca una para no apostarla.");
  const [a, b, c, d] = t.mias,
    todas = t.juegan();
  assert.match(a.getAttribute("aria-label"), /, /);
  b.click();
  assert.equal(b.getAttribute("aria-pressed"), "false");
  assert.deepEqual(t.juegan(), [todas[0], todas[2], todas[3]]);
  assert.equal(t.oro().textContent, "Apostar tres");
  assert.equal(t.pista(), "Las grises no se juegan.");
  assert.equal(t.saves(), 1);
  b.click();
  assert.deepEqual(t.juegan(), [todas[0], todas[2], todas[3], todas[1]]);
  assert.equal(t.oro().textContent, "Apostar las cuatro");
  // Sin ninguna no se puede entrar, y no se guarda una apuesta vacía.
  for (const p of [a, b, c, d]) p.click();
  assert.equal(t.oro().disabled, true);
  assert.equal(t.oro().textContent, "Elige una");
  assert.equal(t.juegan().length, 1);
  assert.equal(t.saves(), 5);
});

test("Cero: empiezan tres justas, y las demás de reserva", () => {
  const t = abrir(3, { extra: 1 });
  assert.equal(t.oro().textContent, "Entrar con tres");
  assert.match(t.pista(), /^Empiezan tres/);
  assert.equal(
    t.mias.filter((p) => p.getAttribute("aria-pressed") === "true").length,
    3,
  );
  t.mias[0].click();
  assert.equal(t.oro().disabled, true);
  assert.equal(t.oro().textContent, "Elige tres");
  assert.match(t.pista(), /reserva/);
  assert.equal(t.saves(), 0);
  t.mias[4].click();
  assert.equal(t.oro().disabled, false);
  assert.equal(t.saves(), 1);
  assert.ok(t.juegan().includes(90));
});

test("sin elección: con pacto de sangre o con lo justo para Cero", () => {
  assert.equal(abrir(1, { set: (r) => (r.pacto = true) }).mias.length, 0);
  const justo = abrir(3, { set: (r) => r.pool.pop() });
  assert.equal(justo.mias.length, 0);
  assert.equal(justo.oro().textContent, "Entrar con tres");
  assert.equal(
    ficha.boton({ justas: null }, 12, 13),
    "Apostar 12",
    "más de siete, con cifra",
  );
});
