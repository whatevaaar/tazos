import test from "node:test";
import assert from "node:assert/strict";
import { lab, normal, ready } from "../src/match/physics.js";
import { still } from "../src/match/flight.js";
import { grip } from "../src/match/gesture.js";
import { stroke, streetShot } from "../src/match/stroke.js";
import { open } from "../src/match/engine.js";
import { drill } from "../src/match/practice.js";
await ready;
const tiltAt = (y) => grip(195, y * 844, 390, 844).tilt;
const hammer = [0, 0.8, tiltAt(0.69)],
  classic = [0.86, 0.7, 0.62],
  sweep = [0.6, 0.86, tiltAt(0.8)];
test("La aceleración matiza el agarre sin cruzar de técnica", () => {
  const fast = [{ v: 0.4 }, { v: 1.8 }];
  assert.ok(stroke(hammer[2], fast) > stroke(hammer[2]));
  assert.equal(stroke(tiltAt(0.742), fast), 0);
  assert.ok(stroke(sweep[2], fast) < 0);
  assert.equal(stroke(tiltAt(0.8)), stroke(grip(200, 800, 400, 1000).tilt));
});
function result(n, [z, p, t], spots) {
  const g = lab(n, [], undefined, spots);
  try {
    const b = g.shoot(0, 0, z, p, 0, t, undefined, false, stroke(t));
    for (let i = 0; i < 2400; i++) {
      g.advance();
      if (i > 101 && b.isEnabled() && still(b)) b.setEnabled(false);
      if (!b.isEnabled() && g.pieces.every(still))
        return g.pieces.filter((d) => normal(d) < 0).length;
    }
    assert.fail("El tiro no se detuvo");
  } finally {
    g.w.free();
  }
}
test("Martillazo penetra la torre y pierde contra precisión en una sola", () => {
  assert.ok(result(6, hammer) > result(6, classic));
  assert.equal(result(1, hammer), 0);
  assert.equal(result(1, classic), 1);
  assert.equal(result(6, sweep), 0);
});
test("Barrido necesita contactos reales en la línea de tiro", () => {
  const row = [0, -2.6, -5.2].map((z) => ({ x: 0, z, level: 0 }));
  assert.ok(result(3, sweep, row) > result(3, classic, row));
  assert.equal(
    result(
      3,
      sweep,
      row.map((q, i) => ({ ...q, x: i * 4 })),
    ),
    1,
  );
});
test("El tiro guardado conserva la técnica y la CPU lee la torre", () => {
  const m = {
    table: Array.from({ length: 5 }, () => ({ k: 0 })),
    turn: 0,
    won: [[], []],
  };
  const e = open(m);
  try {
    const intent = streetShot(e.pieces(), {
      x: 0,
      z: -0.86,
      p: 0.85,
      angle: Math.PI,
      tilt: 0.7,
    });
    assert.ok(intent.stroke > 0);
    const save = JSON.parse(JSON.stringify(e.throw(intent, null)));
    assert.equal(save.stroke, intent.stroke);
    assert.ok(e.fire(save));
  } finally {
    e.close();
  }
  assert.equal(drill(1).mods[0].world().spots.length, 5);
  assert.equal(drill(3).label, drill(0).label);
});
