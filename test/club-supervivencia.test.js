import test from "node:test";
import assert from "node:assert/strict";
import { abrirVacio, resolverVacio } from "../src/modes/club/supervivencia.js";
const mesa = (...owners) => owners.map((owner, tid) => ({ owner, tid }));
const snap = (...xs) => xs.map((x) => ({ p: { x, z: 0 } }));
test("La caída de la última pieza rival basta sin volteos", () => {
  const m = abrirVacio(mesa(0, 1), 10);
  const fin = resolverVacio(m, snap(7, 1.5));
  assert.equal(fin.winner, 0);
  assert.equal(fin.turn, null);
  assert.throws(() => resolverVacio(fin, snap(7)));
  assert.equal(m.table.length, 2);
});
test("El vacío afecta al tirador y admite caída simultánea", () => {
  const m = abrirVacio(mesa(0, 1), 10);
  assert.equal(resolverVacio(m, snap(0, 8)).winner, 1);
  const empate = resolverVacio(m, snap(1, -1));
  assert.equal(empate.done, true);
  assert.equal(empate.winner, null);
});
test("Crece tras ambos tiros y conserva pieza y posición al recargar", () => {
  const m = abrirVacio(mesa(0, 1, 0), 10, 2);
  const a = resolverVacio(m, snap(2, 4, 9));
  assert.equal(a.radio, m.radio);
  assert.equal(a.turn, 1);
  const b = resolverVacio(JSON.parse(JSON.stringify(a)), snap(2, 4, 9));
  assert.equal(b.winner, 0);
  assert.deepEqual(b.fallen, [0, 1]);
  assert.deepEqual(b.positions, snap(9));
  assert.equal(b.table[0].tid, 2);
});
test("El cierre alcanza piezas desplazadas y resuelve empates sin favorecer el índice", () => {
  const m = abrirVacio(mesa(1, 0), 10, 1);
  const a = resolverVacio(m, snap(8, 9));
  assert.equal(resolverVacio(a, snap(13, 12)).winner, 1);
  assert.equal(resolverVacio(a, snap(12, -12)).winner, null);
  assert.throws(() => resolverVacio(a, snap(3)));
  assert.throws(() => resolverVacio(a, snap(3, NaN)));
});
