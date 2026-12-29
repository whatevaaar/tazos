import test from "node:test";
import assert from "node:assert/strict";
import * as run from "../src/modes/club/run.js";
import { examen } from "../src/modes/club/examen.js";
import { decidir, oferta } from "../src/modes/club/pacto.js";
import { fundas } from "../src/modes/club/mods/fundas.js";
import { attempt } from "../tools/club.js";

function folio(at = 0) {
  const s = { bag: [], next: 1 };
  const r = run.begin(s, { seed: 1, revision: 2 });
  r.at = at;
  return { s, r };
}
test("El sobre no se vuelve a abrir y la custodia nunca vacía la apuesta", () => {
  const { r } = folio(1);
  assert.equal(oferta(r), "sobre");
  assert.ok(decidir(r, true));
  assert.ok(r.pool[0].holo);
  assert.equal(decidir(structuredClone(r), true), false);
  r.at++;
  assert.equal(decidir(r, true), false);
  r.pool.push({ ...r.pool[0], tid: r.next++ });
  assert.ok(decidir(r, true));
  assert.equal(r.seguro, r.pool[0].tid);
  r.at++;
  assert.ok(decidir(r, false));
  assert.equal(oferta(r), null);
});
test("Un golpe sobre el sello abre las dos vitrinas", () => {
  const m = run.match(folio().s);
  const f = fundas();
  assert.deepEqual(f.onSettle(m, [1, 2], 0, () => {}).back, [1, 2]);
  examen.onContact(m, { event: "hit", at: m.positions[1].p });
  assert.deepEqual(f.onSettle(m, [1, 2], 0, () => {}).ids, [1, 2]);
  assert.ok(m.table.every((d) => !d.funda));
});
test("Doble se consume una vez, la moneda cubre el fallo y el premio sale de la mesa", () => {
  for (const [n, toco, lado] of [
    [0, true, null],
    [0, false, 1],
    [1, false, 0],
  ]) {
    const m = run.match(folio(1).s);
    m.examen.apuesta = true;
    if (toco) examen.onContact(m, { event: "strike", i: 1 });
    examen.onResolve(m, { n, who: 0, snap: () => m.positions });
    assert.equal(m.examen.apuesta, false);
    assert.equal(m.won.flat().length, lado === null ? 0 : 1);
    if (lado !== null) assert.equal(m.won[lado].length, 1);
    assert.equal(m.table.length, m.positions.length);
  }
});
test("La tercera grieta hunde piezas de ambos dueños y mantiene índices", () => {
  const m = run.match(folio(2).s);
  const pts = [
    { x: 0, z: 0 },
    { x: 1, z: 0 },
    { x: 3, z: 0 },
  ];
  for (let i = 0; i < 3; i++) {
    examen.onContact(m, { event: "hit", at: pts[0] });
    examen.onResolve(
      m,
      { at: () => pts, snap: () => pts.map((p) => ({ p })) },
      () => {},
    );
  }
  assert.deepEqual(
    m.won.map((a) => a.length),
    [1, 1],
  );
  assert.equal(m.positions[0].p.x, 3);
  assert.equal(examen.onNext(m), "rebuild");
});
test("Cero permite aprobar sin voltear, incluso al reanudar", () => {
  const { s } = folio(3);
  const m = run.match(s);
  assert.equal(
    examen.onResolve(m, {
      snap: () => m.table.map((d) => ({ p: { x: d.owner ? 0 : 2, z: 0 } })),
    }),
    "end",
  );
  const recarga = JSON.parse(JSON.stringify(s));
  assert.equal(run.commit(recarga), "complete");
  assert.equal(run.commit(recarga), null);
  assert.equal(run.slot(recarga).passed, 1);
});
test("Un folio nuevo juega las cuatro aperturas con física real", () => {
  const { s } = folio();
  const { rows } = attempt("experto", 1, s);
  assert.equal(rows.length, 4);
  assert.ok(rows.every((r) => r.shots[0] > 0));
  assert.deepEqual(rows[3].flips, [0, 0]);
});

test("Un derrumbe sin volteos no acredita al aspirante", () => {
  const { s } = folio(2);
  const m = run.match(s);
  m.won[0].push(m.table.pop());
  m.fmt.winner = 0;
  assert.equal(run.commit(s), "fail");
});
test("El golpe de apertura sin captura retiene la mano una sola vez", () => {
  const m = run.match(folio().s),
    f = fundas();
  delete m.opening;
  examen.onContact(m, { event: "hit", at: m.positions[1].p });
  f.onSettle(m, [], 0, () => {});
  m.turn = 1;
  examen.onResolve(m, { who: 0, n: 0 });
  assert.equal(m.turn, 0);
  assert.deepEqual(
    m.examen.abiertas,
    m.table.slice(1).map((d) => d.tid),
  );
  examen.onThrow(m);
  m.turn = 1;
  examen.onResolve(m, { who: 0, n: 0 });
  assert.equal(m.turn, 1);
});
