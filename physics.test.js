import test from "node:test";
import assert from "node:assert/strict";
import { lab, normal, ready } from "./physics.js";
await ready;
function run(n, k, z) {
  const { w, pieces, shoot, advance } = lab(n);
  shoot(k, 0, z);
  for (let i = 0; i < 480; i++) advance();
  for (const b of pieces)
    assert.ok(b.translation().y > 0.03 && b.translation().y < 2);
  const flipped = pieces.filter((b) => normal(b) < -0.8).length;
  w.free();
  return flipped;
}
for (let k = 0; k < 3; k++) {
  test("torre " + k, () => assert.ok(run(5, k, 0) > 0));
  test("aislado " + k, () => assert.ok(run(1, k, -0.25) || run(1, k, -0.5)));
  test("fallo " + k, () => assert.equal(run(5, k, 6), 0));
}
