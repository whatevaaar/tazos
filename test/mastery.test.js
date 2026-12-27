import test from "node:test";
import assert from "node:assert/strict";
import { fresh, risk, albumSlots, finish4 } from "../src/collection.js";
import {
  quests,
  editions,
  recordShot,
  settleProgress as settle,
  bonusPack,
  progress,
} from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
// M6: settleProgress pasó al bus; cada modo arma sus eventos.
const settleProgress = (s, m, outcome) =>
  settle(s, m, m.canal ? modes.canal99 : modes.calle, outcome);
function match() {
  const m = { won: [Array(6).fill({ uid: 6 }), []], real: false };
  for (const n of [3, 2, 1]) recordShot(m, n);
  return m;
}
test("21 claves estables, cuatro premios únicos, una entrega por partida", () => {
  assert.equal(new Set(quests.map((q) => q[0])).size, 21);
  let s = fresh();
  editions.forEach((e, i) => {
    const d = { id: 1, k: e.k, holo: e.holo, uid: s.next++ };
    s.bag.push(d);
    s.launcher = d.uid;
    for (let j = 0; j < 5; j++) {
      const m = match();
      settleProgress(s, m);
      settleProgress(s, m);
      s = JSON.parse(JSON.stringify(s));
    }
    const earned = s.bag.filter((x) => x.edition === i);
    assert.equal(earned.length, 1);
    assert.equal(finish4(earned[0]), i);
    assert.equal(risk(s, earned[0]), false);
    assert.equal(earned[0].id, e.id);
  });
  assert.equal(progress(s).stats.wins, 20);
  assert.equal(
    albumSlots(s.bag, { kind: 5 }).filter((x) => x.latest).length,
    4,
  );
});
test("los sobres de logro conservan el reloj y garantizan acabado", () => {
  const s = fresh();
  s.last = 23;
  progress(s).packs = [1, 3];
  for (const i of [1, 3]) assert.equal(finish4(bonusPack(s, 100)[2]), i);
  assert.deepEqual(bonusPack(s, 100), []);
  assert.equal(s.last, 23);
});
test("abandono rompe la racha y la reta local no cuenta", () => {
  const s = fresh();
  settleProgress(s, match());
  settleProgress(s, { ...match(), duo: ["a", "b"] });
  settleProgress(s, match(), "quit");
  assert.equal(s.mastery.stats.row, 0);
  assert.equal(s.mastery.stats.wins, 1);
  assert.equal(s.mastery.stats.total0, 6);
});
test("Canal 99 separa victoria y programación invicta", () => {
  const s = fresh();
  settleProgress(s, { canal: {} }, "prize");
  assert.equal(s.mastery.stats.perfect, undefined);
  settleProgress(s, { canal: {}, noRetry: true }, "prize");
  assert.equal(s.mastery.stats.perfect, 1);
  assert.equal(s.mastery.stats.tours, 2);
});
test("de a devis se decide por saldo, aunque el conteo de volteos favorezca al jugador", () => {
  const s = fresh();
  settleProgress(s, { ...match(), real: true }, -1);
  assert.equal(s.mastery.stats.wins, undefined);
  settleProgress(s, { ...match(), real: true }, 1);
  assert.equal(s.mastery.stats.real, 1);
});
