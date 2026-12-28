import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  liquid,
  drinks,
  detail,
  animateLiquid,
} from "../src/render/aqua.js";
import { tazoArt, parseArtKey } from "../src/artkeys.js";
import { finish as style } from "../src/render/finishes.js";
test("Aqua · mesa cubierta no consulta velocidad, dispersión reactiva las piezas", () => {
  const list = drinks.map(() => ({ r: 1, screenX: 0, screenY: 0 }));
  assert.deepEqual(
    list.map((_, i) => detail(list, i)),
    [0, 0, 0, 0, 0, 0, 0, 2],
  );
  const s = liquid();
  animateLiquid({ styleId: { value: 4 } }, s, null, null, 0, 0, 0);
  assert.equal(s.last, null);
  list.forEach((d, i) => (d.screenX = i * 2));
  assert.ok(list.every((_, i) => detail(list, i) === 2));
});
test("Aqua · 50 partidas, ocho acabados, tres flotantes acotados, sin deriva a velocidad constante", () => {
  for (let run = 0; run < 50; run++)
    for (const spec of drinks) {
      const key = tazoArt({ id: 58 + spec.index, aqua: true, k: 0 });
      assert.equal(style(key, 0), 4);
      assert.ok(parseArtKey(key).aqua);
      const s = liquid(),
        buffer = s.fruit;
      advance(s, spec, 0, 4, 4, 0);
      advance(s, spec, 16, 4, 4, 0);
      const rest = s.wave;
      advance(s, spec, 32, -10, 7, Math.PI);
      assert.ok(s.wave > rest);
      for (let frame = 3; frame < 160; frame++) {
        advance(s, spec, frame * 16, 0, 0, 0);
        for (let i = 0; i < 6; i += 2)
          assert.ok(Math.hypot(buffer[i], buffer[i + 1]) <= 0.800001);
      }
      assert.equal(s.fruit, buffer);
      assert.ok(s.wave < rest + 0.001);
    }
});
