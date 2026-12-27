import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, stream, seeded } from "../src/rng.js";

// Las copias que había antes de rng.js (canal.js, campaign.js y las pruebas),
// tal cual: la secuencia unificada tiene que ser exactamente la misma.
const old = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test("rng: la misma secuencia que las copias que reemplaza", () => {
  for (const seed of [0, 1, 7, 99, -5, 0x7177a5, 2 ** 31 - 1, 12345.5]) {
    const a = old(seed),
      b = seeded(seed),
      box = { s: seed },
      c = stream(box);
    for (let i = 0; i < 500; i++) {
      const v = a();
      assert.equal(b(), v);
      assert.equal(c(), v);
    }
  }
});

test("rng: el cursor vive en la caja y sigue donde quedó", () => {
  const box = { s: 42 },
    first = [draw(box), draw(box)],
    saved = JSON.parse(JSON.stringify(box));
  assert.notEqual(first[0], first[1]);
  assert.equal(draw(saved), draw(box));
  const v = draw({ s: 3 });
  assert.ok(v >= 0 && v < 1);
});
