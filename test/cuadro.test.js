// El trabajo de cada cuadro (src/cuadro.js): lo que se adelanta, lo que no se
// repite y el tiempo del tiro a 30 y a 60 cuadros por segundo.
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { adelanta, compas, enCuadros, firma, reparte } from "../src/cuadro.js";

// Juega `total` segundos a `fps` desde el golpe: cuánto tiró la física.
function corre(fps, total, freeze, slow) {
  let tiempo = 0,
    r = { freeze, slow };
  for (let i = 0; i < Math.round(total * fps); i++) {
    r = reparte(1000 / fps, r.freeze, r.slow, false);
    tiempo += r.tiempo;
  }
  return tiempo;
}
test("la pausa y la cámara lenta del golpe duran lo mismo a 30 que a 60", () => {
  for (const [freeze, slow] of [
    [0.045, 0.22],
    [0.034, 0.42],
    [0, 0.22],
  ]) {
    const args = [1, enCuadros(freeze), enCuadros(slow)],
      a60 = corre(60, ...args);
    for (const fps of [20, 30, 120])
      assert.ok(Math.abs(corre(fps, ...args) - a60) < 1e-9, fps + " cuadros");
  }
});
test("a 60, la pausa detiene cuadros enteros, como siempre", () => {
  let r = { freeze: enCuadros(0.045), slow: 0 };
  const parados = [];
  for (let i = 0; i < 5; i++) {
    r = reparte(1000 / 60, r.freeze, 0, false);
    parados.push(r.parado || r.tiempo < 1e-9);
  }
  assert.deepEqual(parados, [true, true, true, false, false]);
});
test("un cuadro perdido se recupera; un hueco largo no da un salto", () => {
  assert.equal(reparte(66, 0, 0, false).tiempo, 0.066);
  assert.equal(reparte(5000, 0, 0, false).tiempo, 0.1);
  assert.equal(reparte(-4, 0, 0, false).tiempo, 0);
  assert.ok(reparte(5000, 0, 0, true).tiempo < 0.151, "con prisa, menos");
  assert.ok(Math.abs(reparte(20, 0, 0.4, true).tiempo - 0.06) < 1e-9);
});
test("firma: igual solo si nada cambió, y nunca tras olvidar", () => {
  const f = firma();
  assert.equal(f.igual([1, "a", null]), false);
  assert.equal(f.igual([1, "a", null]), true);
  assert.equal(f.igual([1, "b", null]), false);
  assert.equal(f.igual([1, "b"]), false);
  assert.equal(f.igual([1, "b"]), true);
  f.olvida();
  assert.equal(f.igual([1, "b"]), false);
});
test("adelanta: por partes, y uno nuevo cancela el anterior", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    let viejo = 0,
      nuevo = 0;
    adelanta(() => (viejo++, false));
    adelanta(() => ++nuevo === 4);
    for (let i = 0; i < 20; i++) mock.timers.tick(60);
    assert.deepEqual([viejo, nuevo], [0, 4]);
  } finally {
    mock.timers.reset();
  }
});
test("compás: lo que avanza por cuadros dura igual a 30 que a 60", () => {
  const corre = (tiempos) => {
    const pasa = compas();
    return tiempos.map((t) => pasa(t));
  };
  const cada = (ms, n) => Array.from({ length: n }, (_, i) => 500 + i * ms);
  assert.deepEqual([...new Set(corre(cada(1000 / 60, 60)))], [1]);
  assert.deepEqual(corre(cada(1000 / 30, 5)), [1, 2, 2, 2, 2]);
  const suma = (v) => v.reduce((a, b) => a + b, 0);
  assert.equal(suma(corre(cada(1000 / 120, 121))), 61);
  // La marca de cada cuadro baila un poco: ninguno se salta.
  const baila = cada(1000 / 60, 60).map((t, i) => t + (i % 2 ? 1.5 : -1.5));
  assert.deepEqual([...new Set(corre(baila))], [1]);
  assert.deepEqual(corre([0, 9000, 9017]), [1, 6, 1]);
});
