import test from "node:test";
import assert from "node:assert/strict";
import { begin, match, commit } from "../src/modes/club/run.js";
import { examen } from "../src/modes/club/examen.js";
import { take } from "../src/match/rules.js";
// Una mesa a media partida: el primer tiro, que no repite, ya pasó
// (opening.test.js).
function inicio() {
  const s = { bag: [], next: 1 };
  const r = begin(s, { seed: 15, revision: 3 });
  const m = match(s);
  delete m.opening;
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
function mesa(at) {
  const { r, s } = inicio();
  r.at = at;
  r.match = null;
  const m = match(s);
  delete m.opening;
  return m;
}
test("Fortuna arriesga lo ganado y una vida, sin duplicar piezas", () => {
  const m = mesa(1);
  tiro(m, [1]);
  assert.equal(m.examen.bote, 1);
  m.turn = 1;
  examen.onResolve(m, { who: 0, n: 0, snap: () => m.table.map(() => ({})) });
  assert.equal(m.won[1].length, 2);
  assert.equal(m.won[0].length, 0);
  assert.equal(m.table.length, 6);
});
test("Derrumbe destruye para ambos sin sumar capturas", () => {
  const m = mesa(2);
  m.examen.golpes = [{ x: 0, z: 0, n: 3 }];
  examen.onResolve(
    m,
    {
      who: 1,
      n: 0,
      at: () => m.table.map((_, i) => ({ x: i < 2 ? 0 : 3, z: 0 })),
      snap: () => m.positions,
    },
    () => {},
  );
  assert.equal(m.table.length, 7);
  assert.equal(m.won.flat().length, 0);
});
test("Cero separa hemisferios y conserva el excedente", () => {
  const m = mesa(3);
  assert.equal(m.examen.reserva.length, 1);
  m.table.forEach((d, i) => assert.equal(m.positions[i].p.z < 0, !!d.owner));
});
test("El Coleccionista devuelve el turno incluso tras robar la pieza marcada", () => {
  const { m } = inicio();
  m.turn = 1;
  const i = m.table.findIndex((d) => d.tid === m.examen.marca);
  assert.equal(tiro(m, [i]), "rebuild");
  assert.equal(m.turn, 0);
  assert.equal(m.table.at(-1).owner, 1);
  assert.equal(m.table.at(-1).tid, m.examen.marca);
});
test("Fortuna liquida un holográfico por acierto encadenado, una vez", () => {
  const { r, s } = inicio();
  r.at = 1;
  r.match = null;
  const m = match(s);
  delete m.opening;
  tiro(m, [1]);
  tiro(m, [2]);
  assert.equal(m.examen.extra, 1);
  tiro(
    m,
    m.table.map((_, i) => i),
  );
  assert.equal(commit(s), "next");
  assert.equal(
    r.pool.filter((d) => d.origen === "Racha de Fortuna" && d.holo).length,
    2,
  );
  assert.equal(new Set(r.pool.map((d) => d.tid)).size, 10);
  assert.equal(commit(s), null);
});
test("Última apuesta aplica a ambos lados y exige contacto con el rival", () => {
  for (const who of [0, 1]) {
    const { m } = inicio();
    m.table = m.table.slice(0, 2);
    m.turn = who;
    examen.onContact(m, { event: "strike", i: who });
    assert.equal(tiro(m, []), "go");
    examen.onThrow(m);
    m.turn = who;
    examen.onContact(m, { event: "strike", i: 1 - who });
    assert.equal(tiro(m, []), "end");
    assert.equal(m.fmt.winner, who);
  }
});
import { job } from "../tools/club.js";
test("El simulador usa la misma apertura y el mismo veredicto que el navegador", () => {
  const [intento] = job({ seed: 1, n: 1, who: "aprendiz" });
  assert.equal(intento.rows[0].table, 7);
  for (const row of intento.rows) assert.equal(row.passed, row.winner === 0);
});
