import test from "node:test";
import assert from "node:assert/strict";
import { begin, match, commit } from "../src/modes/club/run.js";
import { examen } from "../src/modes/club/examen.js";
import { take } from "../src/match/rules.js";
function inicio() {
  const s = { bag: [], next: 1 };
  const r = begin(s, { seed: 15, revision: 3 });
  const m = match(s);
  return { m, r, s };
}
function tiro(m, ids) {
  const who = m.turn;
  const n = take(m, examen.onSettle(m, ids, who).ids).length;
  return examen.onResolve(m, { who, n });
}
test("Dos pilas separadas, solo capturas ajenas y liquidación única", () => {
  const { m, r, s } = inicio();
  assert.equal(m.table.length, 7);
  m.table.forEach((d, i) => assert.equal(m.positions[i].p.x > 0, !!d.owner));
  assert.equal(tiro(m, [0, 1]), "go");
  assert.equal(m.won[0].length, 1);
  assert.equal(commit(s), null);
  assert.equal(
    tiro(
      m,
      m.table.map((_, i) => i),
    ),
    "end",
  );
  assert.equal(commit(s), "next");
  assert.equal(r.pool.length, 7);
  assert.equal(commit(s), null);
});
test("Perder la apuesta elimina aunque hayas capturado", () => {
  const { s, m } = inicio();
  tiro(m, [1]);
  m.turn = 1;
  assert.equal(
    tiro(
      m,
      m.table.map((_, i) => i),
    ),
    "end",
  );
  assert.equal(commit(s), "fail");
});
test("Cuatro fallos habilitan impacto directo, incluso tras recargar", () => {
  const { m } = inicio();
  for (let i = 0; i < 4; i++) assert.equal(tiro(m, []), "go");
  const copia = JSON.parse(JSON.stringify(m));
  examen.onContact(copia, { event: "strike", i: 1 });
  tiro(copia, []);
  assert.equal(copia.won[0].length, 1);
});
