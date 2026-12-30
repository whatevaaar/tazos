import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  liquid,
  drinks,
  detail,
  animateLiquid,
  projectLiquid,
  drink,
  registerAtlas,
  stillAqua,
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
import {
  albumSlots,
  discover,
  fresh,
  finish,
  roll,
  finish4,
  shownFamilies,
  family,
} from "../src/collection.js";
import { offer, stock } from "../src/modes/calle/apuesta.js";
test("Gen III · 40 combinaciones, sin descubrir el Club", () => {
  const combos = new Set();
  for (let i = 48; i < 56; i++) {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (let j = 0; j < 100; j++) {
      const draws = [(i + 0.5) / 56, (j + 0.5) / 100],
        d = roll(() => draws.shift());
      assert.equal(d.id, i + 10);
      counts[finish4(d)]++;
      combos.add(d.id + ":" + finish4(d));
    }
    assert.deepEqual(counts, [57, 8, 20, 10, 0, 0, 5]);
  }
  assert.equal(combos.size, 40);
  assert.equal(albumSlots([], { kind: 6, group: family(58) }).length, 8);
  assert.ok(shownFamilies([]).includes("Refrescos Radioactivos"));
  assert.ok(!shownFamilies([]).includes("El Club"));
});
test("Aqua · el primer refresco del sobre se garantiza una vez y sobrevive al cambio de dueño", () => {
  const s = fresh(),
    d = { id: 58, k: 2, uid: s.next++ };
  discover(s, [d]);
  s.bag.push(d);
  assert.ok(d.aqua);
  assert.equal(d.k, 0);
  stock(s);
  const [r] = offer(s, [d]);
  assert.ok(r.aqua);
  s.active = { real: true, won: [[r], [d]] };
  const result = finish(s);
  assert.ok(result.gained[0].aqua);
  assert.ok(s.rivals.lola.bag.find((t) => t.from === "you").aqua);
  s.bag = [];
  assert.ok(
    !discover(JSON.parse(JSON.stringify(s)), [{ id: 58, k: 0 }])[0].aqua,
  );
});

test("Aqua · cobertura proyectada, reposo y despertar por impacto", () => {
  const bottom = { r: 1 },
    top = { r: 1 };
  projectLiquid(bottom, { x: 2, y: 0, z: 0 });
  projectLiquid(top, { x: 2, y: 0.5, z: 0 });
  assert.equal(detail([bottom, top], 0), 1);
  top.r = 0.7;
  assert.equal(detail([bottom, top], 0), 2);
  const s = liquid(),
    u = {
      aqua: { value: [0, 0, 0, 0] },
      fruit: {},
      wave: {},
      fizz: { value: 1 },
    };
  let sleeping = true,
    calls = 0;
  const body = {
    isSleeping: () => sleeping,
    linvel: () => {
      calls++;
      return { x: sleeping ? 0 : 9, z: 0 };
    },
  };
  const tick = (time, quality) =>
    animateLiquid(u, s, drink(58), body, Math.PI / 2, quality, time);
  tick(0, 1);
  assert.equal(u.fizz.value, 0);
  assert.equal(u.aqua.value[1], 1);
  assert.equal(u.fruit.value, s.fruit);
  const rest = u.wave.value;
  tick(16, 1);
  assert.equal(calls, 1);
  tick(60, 1);
  assert.equal(calls, 2);
  sleeping = false;
  tick(76, 2);
  assert.equal(calls, 3);
  assert.ok(u.wave.value > rest);
  assert.equal(u.aqua.value[0], s.time);
});
test("Aqua · Canvas2D recorta la bebida y toma tres objetos de la celda correcta por marca", () => {
  const atlas = { width: 1024 },
    front = { width: 294 };
  registerAtlas(atlas);
  for (let n = 0; n < 8; n++) {
    const draws = [],
      fills = [];
    let clipped = false,
      rim = false;
    const ctx = {
      save() {},
      restore() {},
      moveTo() {},
      lineTo() {},
      beginPath() {},
      arc(x, y, r) {
        if (!clipped) assert.deepEqual([x, y, r], [147, 147, 147]);
      },
      clip() {
        clipped = true;
      },
      stroke() {
        rim = true;
      },
      fill() {
        assert.ok(clipped);
        fills.push(this.fillStyle);
      },
      drawImage(...args) {
        draws.push(args);
      },
    };
    const spec = drink(58 + n);
    stillAqua(ctx, front, spec, 294);
    assert.ok(rim && ctx.lineWidth > 0);
    assert.equal(fills[0], spec.color + "ed");
    assert.equal(fills.length, 3);
    assert.deepEqual(draws.shift(), [front, 0, 0, 294, 294]);
    assert.equal(draws.length, 3);
    for (const [image, x, y, w, h, left, top, width, height] of draws) {
      assert.equal(image, atlas);
      assert.deepEqual(
        [x, y, w, h],
        [256 * (n % 4), 256 * Math.floor(n / 4), 256, 256],
      );
      assert.ok(
        left >= 0 && top >= 0 && left + width <= 294 && top + height <= 294,
      );
    }
  }
});

test("Aqua · la viscosidad amortigua el golpe y ralentiza la onda", () => {
  const [thin, thick] = [0, 1].map((viscosity) => {
    const spec = { ...drinks[0], viscosity };
    const s = liquid(spec);
    advance(s, spec, 0, 0, 0, 0);
    return advance(s, spec, 50, 4, 0, 0);
  });
  assert.ok(thick.wave < thin.wave);
  assert.ok(thick.time < thin.time);
});
test("Aqua · los flotantes conservan sus huecos al asentarse", () => {
  for (const spec of drinks) {
    const s = liquid(spec),
      initial = s.fruit.slice();
    for (let t = 0; t <= 4000; t += 16) advance(s, spec, t, 0, 0, 0);
    for (let i = 0; i < initial.length; i++)
      assert.ok(Math.abs(s.fruit[i] - initial[i]) < 0.09);
  }
});
test("Aqua · la superficie se rezaga, rebota y se estabiliza al inclinar", () => {
  const spec = drinks[0],
    s = liquid(spec);
  advance(s, spec, 0, 0, 0, 0);
  advance(s, spec, 16, 0, 0, 0.5);
  assert.ok(s.roll < 0);
  let overshoot = false;
  for (let t = 32; t < 2000; t += 16) {
    advance(s, spec, t, 0, 0, 0.5);
    if (s.roll > 0) overshoot = true;
  }
  assert.ok(overshoot);
  assert.ok(Math.abs(s.roll) < 0.001);
});
