import test from "node:test";
import assert from "node:assert/strict";
import { fresh, discover, sodas, provenance } from "../src/collection.js";
import { migrate } from "../src/save.js";
import {
  claimGift,
  pendingGift,
  packArt,
  lastPack,
  giftButton,
} from "../src/aqua-gift.js";

test("Regalo Aqua · nuevo y veterano con sobre en espera, incluido quien ya tiene Aqua", () => {
  for (const veteran of [false, true]) {
    const s = migrate(fresh());
    if (veteran) {
      s.last = 123;
      s.aquaSeen = true;
      s.bag.push({ id: 58, aqua: true, k: 0, uid: s.next++ });
    }
    const before = s.bag.length;
    assert.ok(pendingGift(s));
    const pieces = claimGift(s, 999, () => 0);
    assert.equal(pieces.length, 3);
    assert.equal(new Set(pieces.map((d) => d.id)).size, 3);
    assert.ok(
      pieces.every(
        (d) =>
          sodas.includes(d.id) &&
          d.k === 0 &&
          provenance(d, {}).startsWith("Regalo Aqua"),
      ),
    );
    assert.equal(pieces.filter((d) => d.aqua).length, 1);
    assert.equal(s.last, veteran ? 123 : undefined);
    assert.equal(s.bag.length, before + 3);
    const copy = migrate(JSON.parse(JSON.stringify(s)));
    assert.equal(pendingGift(copy), false);
    assert.deepEqual(claimGift(copy, 1000), []);
    assert.equal(copy.bag.length, before + 3);
    if (!veteran) assert.ok(discover(copy, [{ id: 63, k: 0 }])[0].aqua);
  }
});
test("El envoltorio y el reloj del día siguen independientes", () => {
  const backs = Array.from({ length: 9 }, (_, i) => ({ src: "back" + i }));
  const s = migrate(fresh()),
    pieces = claimGift(s, 500);
  assert.match(
    packArt(true, pieces, backs, () => 8),
    /Aqua garantizado/,
  );
  assert.doesNotMatch(
    packArt(false, pieces, backs, () => 8),
    /aqua-pack/,
  );
  lastPack(s, { read: () => ({ last: 999 }) });
  assert.equal(s.last, 999);
  lastPack(s, { read: () => ({ last: 123 }) });
  assert.equal(s.last, 999);
  giftButton({ append: () => assert.fail() }, s, {});
});

test("El acceso no duplica una entrega al tocar dos veces o abrir otra pestaña", (t) => {
  const state = migrate(fresh());
  let button,
    reloads = 0,
    opened = [];
  const dock = { append: (b) => (button = b) };
  for (const [name, value] of Object.entries({
    document: { createElement: () => ({ setAttribute() {} }) },
    localStorage: { getItem: () => "{}" },
    location: { reload: () => reloads++ },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old);
      else delete globalThis[name];
    });
  }
  const saved = structuredClone(state);
  const show = () =>
    giftButton(
      dock,
      state,
      { read: () => saved },
      (f) => f,
      (kind) => opened.push(kind),
    );
  show();
  button.onclick();
  button.onclick();
  assert.deepEqual(opened, ["gift"]);
  show();
  claimGift(saved, 1000);
  button.onclick();
  assert.equal(reloads, 1);
  assert.equal(opened.length, 1);
});
