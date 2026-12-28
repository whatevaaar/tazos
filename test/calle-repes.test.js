// Qué copias sobran para apostar (src/modes/calle/repes.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  next,
  placed,
  repes,
  spare,
  without,
} from "../src/modes/calle/repes.js";

const d = (uid, id, o = {}) => ({ uid, id, k: 0, ...o });
const free = (bag, launcher) =>
  repes(bag, launcher).map((g) => g.free.map((x) => x.uid));

test("repetidos: siempre se queda una", () => {
  assert.deepEqual(free([d(3, 5), d(1, 5), d(2, 5)]), [[2, 3]], "la más vieja");
  assert.deepEqual(free([d(1, 5), d(2, 5, { safe: true })]), [[1]]);
  assert.deepEqual(free([d(1, 5), d(2, 5)], 2), [[1]], "la del lanzador");
  // Protegida y lanzador a la vez: las dos se quedan.
  const both = [d(1, 5), d(2, 5, { safe: true }), d(3, 5)];
  assert.deepEqual(free(both, 3), [[1]]);
  assert.deepEqual(free([d(1, 5), d(2, 6), d(3, 7, { safe: true })]), []);
});

test("repetidos: cada acabado y cada edición, por su lado", () => {
  const bag = [
    d(1, 5),
    d(2, 5, { holo: true }),
    d(3, 5, { k: 2 }),
    d(4, 58, { aqua: true }),
    d(5, 58),
    d(6, 0),
    d(7, 0, { edition: 0, safe: true }),
  ];
  assert.deepEqual(free(bag), []);
});

test("repetidos: más copias primero; a igualdad, plástico antes que especial", () => {
  const twice = (uid, id, o) => [d(uid, id, o), d(uid + 1, id, o)],
    list = repes([
      ...twice(1, 3, { k: 2 }),
      ...twice(3, 9),
      ...twice(5, 8, { holo: true }),
      ...twice(7, 40, { k: 1 }),
      d(9, 40, { k: 1 }),
      ...twice(10, 7),
    ]);
  assert.deepEqual(
    list.map((g) => g.d.id),
    [40, 7, 9, 8, 3],
  );
  assert.equal(spare(list), 6);
});

test("repetidos: poner y quitar cuenta también lo elegido en Todos", () => {
  const bag = [d(1, 5), d(2, 5), d(3, 5)],
    [g] = repes(bag);
  assert.equal(next(g, []), bag[1]);
  // En Todos puso la que se quedaría: aún puede poner otra, no dos.
  assert.equal(placed(g, [bag[0]]), 1);
  assert.equal(next(g, [bag[0]]), bag[1]);
  assert.equal(next(g, [bag[0], bag[1]]), undefined);
  assert.deepEqual(
    without(g, [bag[0], d(9, 8), bag[1]]).map((x) => x.uid),
    [1, 9],
  );
});
