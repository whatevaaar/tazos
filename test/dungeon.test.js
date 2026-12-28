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
  family,
  albumSlots,
  names,
  albumFinish,
  roster,
} from "../src/collection.js";
import { localPoint, advanceCurse } from "../src/render/curse-match.js";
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
test("Malditos · impacto local, giro y saturación", () => {
  const b = {
    translation: () => ({ x: 4, y: 2, z: -1 }),
    rotation: () => ({ x: 0, y: 1, z: 0, w: 0 }),
  };
  assert.deepEqual(localPoint(b, { x: 4.5, y: 2, z: -1 }), [80, 160]);
  assert.ok(advanceCurse(0, 2) < advanceCurse(0, 25));
  assert.equal(advanceCurse(0, 65), 1);
  assert.equal(advanceCurse(advanceCurse(0, 30), 30), 1);
});
