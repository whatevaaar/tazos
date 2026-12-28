import test from "node:test";
import assert from "node:assert/strict";
import { begin, match, commit, retirar } from "../src/modes/club/run.js";
import {
  ofertas,
  comprar,
  apostar,
  retirarables,
} from "../src/modes/club/cambista.js";
import { rules } from "../src/modes/club/match.js";
function preparar(at = 1, seed = 2) {
  const s = { bag: [], next: 1, granted: [] };
  const r = begin(s, { seed, revision: 3 });
  r.at = at;
  r.log.push({ enc: "coleccionista", start: 4, end: 4, winner: 0 });
  r.pool[0].origen = "El Coleccionista";
  return { s, r };
}
test("Cada compra consume piezas únicas, persiste y aplica al motor", () => {
  const vistos = new Set();
  for (let seed = 1; seed <= 15; seed++) {
    const { r, s } = preparar(1, seed);
    const [o] = ofertas(r);
    vistos.add(o.nombre);
    const ids = r.pool.slice(0, o.precio).map((d) => d.tid);
    assert.equal(comprar(r, 0, [...ids, ids[0]]), false);
    assert.ok(comprar(r, 0, ids));
    assert.equal(comprar(r, 0, ids), false);
    const m = match(JSON.parse(JSON.stringify(s)));
    assert.equal(
      m.table.filter((d) => !d.owner).length,
      4 - o.precio + Number(!!o.sobre),
    );
    if (o.k) assert.equal(rules.launcher(m, 0), o.k);
    if (o.firme) assert.ok(rules.steady(m, 0));
    if (o.repetir) assert.ok(m.examen.repetir);
    if (o.sobre) assert.ok(r.pool.at(-1).holo);
  }
  assert.equal(vistos.size, 5);
});
test("La banca se conserva sin duplicar tras una victoria", () => {
  const { s, r } = preparar();
  assert.equal(apostar(r, []), false);
  assert.ok(apostar(r, [2, 4]));
  const m = match(s);
  assert.equal(m.table.length, 6);
  assert.equal(apostar(r, [1]), false);
  m.won[0] = m.table.filter((d) => d.owner);
  m.table = m.table.filter((d) => !d.owner);
  m.fmt.winner = 0;
  assert.equal(commit(s), "next");
  assert.equal(new Set(r.pool.map((d) => d.tid)).size, 8);
  assert.equal(r.pool.filter((d) => d.origen).length, 5);
});
test("El retiro es único y no da membresía ni Eclipse", () => {
  const { s, r } = preparar();
  assert.equal(retirar(s, 2, 4), null);
  assert.equal(retirarables(r).length, 1);
  assert.ok(retirar(s, 1, 4));
  assert.equal(retirar(s, 1, 4), null);
  assert.equal(s.bag.length, 1);
  assert.equal(s.bag[0].got.origen, "El Coleccionista");
  assert.equal(s.progress.club.member, null);
});
test("El orden elegido para Cero determina quién queda de reserva", () => {
  const { s, r } = preparar(3);
  assert.ok(apostar(r, [4, 3, 2]));
  assert.equal(match(s).examen.reserva[0].tid, 1);
});
