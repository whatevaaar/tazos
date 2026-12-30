import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  cast,
  dungeon,
  redemption,
  packPiece,
  keyFor,
  malditoFilter,
} from "../src/dungeon.js";
import {
  aquaCopy,
  finish,
  fresh,
  family,
  albumSlots,
  names,
  albumFinish,
  roster,
} from "../src/collection.js";
import { offer, stock } from "../src/modes/calle/apuesta.js";
import { campaignRoll, roll } from "../src/collection.js";
import { cursed } from "../src/dungeon.js";
import {
  logrosView,
  progress,
  quests,
  settleProgress,
} from "../src/mastery.js";
import { repes } from "../src/modes/calle/repes.js";
import { SERIES } from "../src/modes/canal99/canal.js";
import { modes } from "../src/modes/index.js";
import { seeded } from "../src/rng.js";
import { migrate } from "../src/save.js";
import { finishName } from "../src/ui.js";
import { localPoint } from "../src/render/curse-match.js";
import { advance } from "../src/render/curse-wounds.js";
test("Mazmorra · una pareja de caras por personaje y filtro propio", () => {
  const bag = dungeon.map((id, i) => ({ id, k: 0, holo: false, uid: i + 1 }));
  assert.equal(bag.length, 32);
  assert.equal(new Set(roster.flat()).size, names.length);
  for (const [i, d] of bag.entries()) {
    assert.equal(names[d.id], cast[i]);
    assert.equal(albumFinish(d), malditoFilter);
    assert.equal(packPiece(assert.fail, () => (i + 0.5) / 320).id, d.id);
    for (const alt of [true, false])
      assert.ok(
        fs.existsSync(new URL("../" + keyFor(cast[i], alt), import.meta.url)),
      );
  }
  assert.equal(
    packPiece(
      () => 42,
      () => 0.1,
    ),
    42,
  );
  assert.equal(albumSlots(bag, { kind: malditoFilter }).length, 32);
  assert.equal(
    albumSlots(bag, { group: family(dungeon[0]), kind: 0 }).length,
    0,
  );
  assert.equal(redemption(names.indexOf("Kael")), false);
  assert.equal(redemption(names.indexOf("Vesper")), true);
});
// ── De a devis ──────────────────────────────────────────────────────────
const own = (uid, id, o = {}) => ({ uid, id, k: 0, ...o });
const table = () => {
  const s = fresh(seeded(3));
  // Lo que se arriesga abajo, en el álbum: contra ello se iguala.
  for (const [i, id] of [66, 70, 90].entries()) s.bag.push(own(100 + i, id));
  for (let id = 20; id < 24; id++) s.bag.push(own(90 + id, id));
  s.bag.push(own(120, 58, aquaCopy(58)));
  stock(s, "chuy", seeded(4));
  return s;
};
const cursedIn = (s) => s.rivals.chuy.bag.filter((d) => cursed(d.id));
test("De a devis · Maldito contra Maldito, y lo demás nunca saca uno", () => {
  const s = table();
  // Tres que tienes, para igualar, y las dos nuevas de su cupo.
  assert.equal(cursedIn(s).length, 5);
  const [m1, m2, m3] = [66, 70, 90].map((id, i) => own(100 + i, id));
  const got = offer(s, [m1, m2, m3], "chuy");
  assert.ok(got.every((d) => cursed(d.id)));
  assert.equal(new Set(got.map((d) => d.rid)).size, 3, "tres distintos");
  // Plástico, holográfico, jumbo, metálico y Aqua: del suyo, aunque no los
  // tengas y él tenga Malditos de sobra.
  for (const o of [{}, { holo: true }, { k: 1 }, { k: 2 }])
    for (const d of offer(
      s,
      [1, 2, 3].map((i) => own(i, 20 + i, o)),
      "chuy",
    ))
      assert.ok(!cursed(d.id) && d.k === (o.k ?? 0) && !!d.holo === !!o.holo);
  assert.ok(offer(s, [own(1, 58, aquaCopy(58))], "chuy")[0].aqua);
  // Contra un protegido, uno de a mentís común.
  s.rivals.chuy.bag.unshift(...cursedIn(s).map((d) => ({ ...d })));
  const safe = [1, 2, 3].map((i) => own(i, i, { safe: true }));
  assert.ok(offer(s, safe, "chuy").every((d) => d.play && !cursed(d.id)));
});
test("De a devis · un guardado de antes recibe los suyos, una sola vez", () => {
  const s = table(),
    r = s.rivals.chuy;
  r.bag = r.bag.filter((d) => !cursed(d.id));
  // Uno que perdiste cuando se igualaba como plástico.
  r.bag.push({ id: 77, k: 0, holo: false, from: "you", rid: r.next++ });
  const rest = JSON.stringify(r.bag);
  stock(s, "chuy", seeded(9));
  assert.equal(JSON.stringify(r.bag.slice(0, -5)), rest, "lo suyo, igual");
  assert.equal(cursedIn(s).length, 6);
  assert.equal(new Set(r.bag.map((d) => d.rid)).size, r.bag.length);
  const full = r.bag.length;
  stock(s, "chuy", seeded(10));
  assert.equal(r.bag.length, full);
});
test("De a devis · el Maldito que pierdes se puede recuperar", () => {
  const s = table(),
    mine = own(100, 77);
  s.bag.push(mine, own(101, 66));
  const play = (stake, won) => {
    s.active = { real: true, rival: "chuy", table: [], won };
    return finish(s);
  };
  const lost = play([mine], [[], [mine]]).lost;
  assert.deepEqual(lost, [mine]);
  assert.ok(cursedIn(s).some((d) => d.id === 77 && d.from === "you"));
  // Ya no lo tienes: es lo primero que ella pone contra otro Maldito.
  for (const d of cursedIn(s)) if (d.from !== "you") d.id = 66;
  const [back] = offer(s, [own(101, 66)], "chuy");
  assert.equal(back.id, 77);
  const { gained } = play([], [[back], []]);
  assert.deepEqual([gained[0].id, gained[0].got.back], [77, true]);
});
test("Repetidos · los Malditos se agrupan aparte, al final a igual número", () => {
  const list = repes([
    ...[own(1, 70), own(2, 70), own(3, 70)],
    ...[own(4, 80), own(5, 80)],
    ...[own(6, 30, { k: 2 }), own(7, 30, { k: 2 })],
    ...[own(8, 25), own(9, 25), own(10, 90)],
  ]);
  assert.deepEqual(
    list.map((g) => [g.d.id, g.copies, g.free.length]),
    [
      [70, 3, 2],
      [25, 2, 1],
      [30, 2, 1],
      [80, 2, 1],
    ],
  );
  assert.equal(finishName(own(1, 70)), "Maldito");
});

// ── Lo que lee el tamaño del catálogo ───────────────────────────────────
test("Logros · 32 diseños más no cambian ninguna meta ni quitan lo ganado", () => {
  const s = migrate(fresh(seeded(1)), seeded(1)),
    p = progress(s);
  Object.assign(p.stats, { wins: 3, best: 5, run: 3 });
  for (const [key] of quests) p.earned[key] = true;
  const before = JSON.stringify(p),
    again = migrate(JSON.parse(JSON.stringify(s)), seeded(1));
  assert.equal(JSON.stringify(progress(again)), before);
  const v = logrosView(again);
  assert.deepEqual([v.count, v.total, v.next], [21, 21, null]);
  // Ninguna meta se mide contra el catálogo.
  assert.ok(quests.every(([, , , , goal]) => goal <= 20));
  // Ganar con un lanzador Maldito no llena la maestría de otro acabado.
  const t = migrate(fresh(seeded(1)), seeded(1));
  t.bag.push(own(500, 70));
  t.launcher = 500;
  const won = {
    won: [[own(1, 1), own(2, 1)], [own(3, 1)]],
    table: [],
    skill: { best: 1 },
  };
  settleProgress(t, won, modes.calle);
  const a = progress(t);
  assert.equal(a.stats.wins, 1);
  assert.deepEqual(Object.keys(a.earned), ["first"]);
});
test("Malditos · ni el Club, ni Canal 99, ni el regalo, ni otro sobre los reparten", () => {
  const r = seeded(5);
  for (let i = 0; i < 4000; i++) {
    assert.ok(!cursed(roll(r).id));
    assert.ok(!cursed(campaignRoll(0, false, r).id));
  }
  assert.deepEqual(modes.canal99 && SERIES, [48, 49, 50, 51, 52, 53, 54, 55]);
});

test("Malditos · impacto local, giro y saturación", () => {
  const b = {
    translation: () => ({ x: 4, y: 2, z: -1 }),
    rotation: () => ({ x: 0, y: 1, z: 0, w: 0 }),
  };
  assert.deepEqual(localPoint(b, { x: 4.5, y: 2, z: -1 }), [-0.5, 0]);
  assert.ok(advance(0, 2) < advance(0, 25));
});
