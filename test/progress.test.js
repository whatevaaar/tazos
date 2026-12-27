// M6 · bus de progreso (ADR 0005, §3.9): contadores, suscriptores, grant
// idempotente y lo que cada modo avisa al terminar una partida.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, pack, finish } from "../src/collection.js";
import { migrate } from "../src/save.js";
import { emit, on, grant, stat, inbox } from "../src/progress/bus.js";
import { settleProgress, questsOf, quests, progress } from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
import * as tv from "../src/modes/canal99/canal.js";
import { seeded } from "../src/rng.js";

const clone = (x) => JSON.parse(JSON.stringify(x));
// Una cuenta como la deja el arranque (v4, con stats, designs, inbox y
// granted) y una partida de calle con `mine` volteos tuyos y `theirs` suyos.
const account = () => migrate(fresh(seeded(1)), seeded(1));
const street = (mine, theirs, extra = {}) => ({
  won: [Array(mine).fill({ uid: 1 }), Array(theirs).fill({ uid: 2 })],
  real: false,
  skill: { best: 1, chain: 1, row: 0, multi: 0 },
  ...extra,
});

test("emit: el bus cuenta antes que los suscriptores, en orden, y se dan de baja", () => {
  const s = account(),
    seen = [];
  const off = on("match:end", (st, e) =>
    seen.push([e.mode, stat(st, "matches.won")]),
  );
  emit(s, { type: "match:end", mode: "x", won: true, rounds: 2 });
  emit(s, { type: "match:end", mode: "x", won: false, rounds: 1 });
  off();
  emit(s, { type: "match:end", mode: "x", won: true });
  assert.deepEqual(seen, [
    ["x", 3],
    ["x", 4],
  ]);
  assert.equal(stat(s, "matches.won"), 5);
  emit(s, { type: "run:complete", mode: "x", run: {} });
  assert.equal(stat(s, "runs.x"), 1);
  assert.deepEqual(inbox(s), [], "5 rondas no traen la invitación (C2)");
});

test("la capa genérica no crea campos: sin progreso (campaign.js), no cuenta ni anota", () => {
  const s = { bag: [], next: 1 },
    before = clone(s);
  emit(s, { type: "match:end", mode: "x", won: true });
  const [d] = grant(s, [{ id: 3, k: 0, got: { how: "sobre" } }], "llave");
  assert.deepEqual(s, { ...before, bag: [d], next: 2 });
  assert.equal(stat(s, "matches.won"), 0);
  assert.deepEqual(inbox(s), []);
});

test("grant: uid y orden de campos de siempre, tazo:added y diseños nuevos sin variantes ni acabados", () => {
  const s = account(),
    added = [];
  const off = on("tazo:added", (_, e) => added.push([e.id, e.how, e.first]));
  const out = grant(s, [
    { id: 33, k: 0, holo: true, got: { how: "sobre", at: 5 } },
    { id: 33, k: 2, got: { how: "sobre", at: 5 } },
    { id: 0, k: 1, got: { how: "sobre", at: 5 } },
  ]);
  off();
  assert.deepEqual(Object.keys(out[0]), ["id", "k", "holo", "uid", "got"]);
  assert.deepEqual(
    out.map((d) => d.uid),
    [9, 10, 11],
  );
  assert.deepEqual(s.bag.slice(-3), out);
  assert.deepEqual(added, [
    [33, "sobre", true],
    [33, "sobre", false],
    [0, "sobre", false],
  ]);
  assert.equal(stat(s, "designs.new"), 1, "el Kraken; los iniciales no");
  // Perderlo y volverlo a ganar no lo hace nuevo otra vez.
  s.bag = s.bag.filter((d) => d.id !== 33);
  grant(s, [{ id: 33, k: 0, got: { how: "reta" } }]);
  assert.equal(stat(s, "designs.new"), 1);
  // Un inicial perdido y recuperado tampoco es nuevo.
  s.bag = s.bag.filter((d) => d.id !== 9);
  grant(s, [{ id: 9, k: 0, got: { how: "reta" } }]);
  assert.equal(stat(s, "designs.new"), 1);
});

test("grant es idempotente con llave: la misma recompensa tras recargar no duplica", () => {
  const s = account(),
    piece = { id: 48, k: 0, got: { how: "canal", at: 1 } };
  const [d] = grant(s, [piece], "canal99:tour:1");
  const reloaded = clone(s);
  assert.deepEqual(grant(reloaded, [piece], "canal99:tour:1"), []);
  assert.deepEqual(grant(s, [piece], "canal99:tour:1"), []);
  for (const t of [s, reloaded]) {
    assert.equal(t.bag.filter((x) => x.id === 48).length, 1);
    assert.equal(t.next, d.uid + 1, "no gasta uid");
    assert.equal(stat(t, "designs.new"), 1);
    assert.deepEqual(t.granted, ["canal99:tour:1"]);
  }
  // Sin llave, cada entrega es una pieza nueva.
  assert.equal(grant(s, [piece]).length, 1);
});

test("los sobres y la reta entran por grant y cuentan diseños", () => {
  const s = account();
  const cards = pack(s, 0, true);
  assert.equal(cards.length, 3);
  const fresh5 = new Set([0, 1, 2, 4, 9]);
  const novel = new Set(cards.map((d) => d.id).filter((id) => !fresh5.has(id)));
  assert.equal(stat(s, "designs.new"), novel.size);
  s.active = {
    real: true,
    rival: "lola",
    table: [],
    won: [[{ id: 47, k: 0, rid: s.rivals.lola.bag[0].rid }], []],
  };
  s.rivals.lola.bag[0].id = 47;
  s.rivals.lola.bag[0].k = 0;
  const r = finish(s, false, 9);
  assert.equal(r.gained[0].got.how, "reta");
  assert.ok(s.designs.includes(47));
});

test("rondas ganadas: calle contra la CPU, programas de Canal 99 y mangas de Tito", () => {
  const s = account(),
    won = () => stat(s, "matches.won");
  settleProgress(s, street(5, 1), modes.calle);
  assert.equal(won(), 1, "partida de calle ganada");
  settleProgress(s, street(1, 5), modes.calle);
  settleProgress(s, street(5, 1), modes.calle, "quit");
  settleProgress(s, street(5, 1, { duo: ["a", "b"] }), modes.calle);
  settleProgress(s, street(5, 1, { real: true }), modes.calle, -1);
  assert.equal(
    won(),
    1,
    "perder, abandonar, la reta local y el saldo en contra no",
  );
  settleProgress(s, street(1, 5, { real: true }), modes.calle, 2);
  assert.equal(won(), 2, "de a devis: por saldo");
  // Un mismo resultado entregado dos veces cuenta una (m.scored).
  const m = street(5, 0);
  settleProgress(s, m, modes.calle);
  settleProgress(s, m, modes.calle);
  assert.equal(won(), 3);
  // Canal 99: el programa ganado, y cada manga de Tito ganada aunque el
  // programa se pierda (al rendirse también).
  settleProgress(s, { canal: {} }, modes.canal99, "next");
  assert.equal(won(), 4);
  settleProgress(s, { canal: {} }, modes.canal99, "rematch");
  assert.equal(won(), 4);
  settleProgress(
    s,
    { fmt: { series: { mangas: [1, 2] } } },
    modes.canal99,
    "off",
  );
  assert.equal(won(), 5);
  settleProgress(
    s,
    { fmt: { series: { mangas: [2, 1] } }, noRetry: true },
    modes.canal99,
    "prize",
  );
  assert.equal(won(), 8, "Tito: el programa y sus dos mangas");
  assert.equal(stat(s, "runs.canal99"), 1);
  const a = progress(s).stats;
  assert.deepEqual([a.shows, a.tours, a.perfect], [2, 1, 1]);
});

test("ganchos por modo: cada modo declara sus eventos y sus logros", () => {
  assert.deepEqual(
    questsOf("calle").map((q) => q[0]),
    ["first", "triple", "five", "clean", "real", "run"],
  );
  assert.deepEqual(
    questsOf("canal99").map((q) => q[0]),
    ["show", "final", "perfect"],
  );
  assert.deepEqual(questsOf("club"), []);
  // Todo logro sin lanzador es de un modo; las maestrías no son de ninguno.
  const owned = new Set(
    [...questsOf("calle"), ...questsOf("canal99")].map((q) => q[0]),
  );
  for (const q of quests) assert.equal(owned.has(q[0]), q[5] == null, q[0]);
  // Un modo sin `progress` (el Club hasta C1) no rompe el bus.
  const s = account();
  emit(s, { type: "match:end", mode: "club", won: true });
  assert.equal(stat(s, "matches.won"), 1);
});

test("la edición de maestría y el premio de Canal 99 se entregan una vez", () => {
  const s = account();
  const p = progress(s);
  for (const q of quests) if (q[5] === 0) p.earned[q[0]] = true;
  settleProgress(s, street(0, 1), modes.calle);
  const twice = clone(s);
  settleProgress(twice, street(0, 1), modes.calle);
  for (const t of [s, twice]) {
    assert.equal(t.bag.filter((d) => d.edition === 0).length, 1);
    assert.deepEqual(t.granted, ["mastery:edition:0"]);
  }
  // El premio: guardado y recargado, pedirlo otra vez devuelve el mismo.
  const c = tv.canalOf(s);
  c.tour = { id: 7, eps: ["pancho", "tito"], at: 1 };
  c.found = c.found ?? [];
  const prize = tv.award(s, 1, seeded(2));
  const reloaded = clone(s);
  assert.deepEqual(tv.award(reloaded, 2, seeded(3)), prize);
  assert.equal(reloaded.bag.filter((d) => d.uid === prize.uid).length, 1);
  assert.ok(reloaded.granted.includes("canal99:tour:7"));
});
