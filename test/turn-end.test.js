import test from "node:test";
import assert from "node:assert/strict";
import { lab, ready, RING, types, AIR } from "../src/match/physics.js";
import { open } from "../src/match/engine.js";
import { departed, finishMiss } from "../src/match/camera.js";
import { returnSpot } from "../src/match/impact.js";
await ready;
test("el borde no mueve una ficha dentro del círculo y el regreso esquiva el centro", () => {
  const g = lab(3);
  try {
    const [outer, mid, rim] = g.pieces;
    outer.setTranslation({ x: 5, y: 0.1, z: 0 }, true);
    mid.setTranslation({ x: 1, y: 0.1, z: 0 }, true);
    rim.setTranslation({ x: 0, y: 0.1, z: 3 }, true);
    assert.equal(g.corral(), 1);
    assert.equal(rim.translation().z, 3);
    const { x, z } = outer.translation();
    assert.ok(Math.hypot(x, z) < RING);
    assert.ok(Math.hypot(x - 1, z) > 2);
    assert.equal(g.corral(), 0);
  } finally {
    g.w.free();
  }
});
test("si no cabe, no fuerza la pieza al centro", () => {
  const at = (x, z) => ({ kind: 0, translation: () => ({ x, z }) });
  const b = at(6, 0),
    others = [
      at(0, 0),
      ...Array.from({ length: 6 }, (_, i) =>
        at(2 * Math.cos((i * Math.PI) / 3), 2 * Math.sin((i * Math.PI) / 3)),
      ),
    ];
  assert.equal(returnSpot(b, [b, ...others], types, RING), null);
});
test("un tazo que voltea conserva colisiones con vecinos sólidos", () => {
  const g = lab(2);
  try {
    g.shoot(0, 0, 0.85, 0.5, 0, 0.7);
    for (let i = 0; i < 150; i++) g.advance();
    const groups = g.pieces.map((d) => d.collider(0).collisionGroups());
    assert.ok(groups.includes(AIR));
    assert.ok((groups[0] >>> 16) & groups[1]);
    assert.ok((groups[1] >>> 16) & groups[0]);
  } finally {
    g.w.free();
  }
});
test("salida completa y sin rebote adelanta los mismos pasos que la repetición", () => {
  function run(fast) {
    const e = open({ table: [{ k: 0 }], won: [[], []], turn: 0 });
    try {
      e.ready();
      e.fire({ x: 5, z: 0, p: 0.8, angle: 0, tilt: 0.7, kind: 0 });
      const outside = () => departed(e, () => [550, 100], 390, 840, 60, 1);
      assert.equal(outside(), false);
      let frames = 0;
      while (++frames < 4000) {
        if (fast && outside()) {
          assert.equal(
            departed(e, () => [400, 100], 390, 840, 60, 1),
            false,
          );
          assert.equal(
            departed(
              { shot: e.shot, world: { sides: [1] } },
              () => [550, 100],
              390,
              840,
              60,
              1,
            ),
            false,
          );
          if (finishMiss(e, () => false)) break;
        } else if (e.step()) break;
      }
      return { frames, steps: e.steps, result: e.settle() };
    } finally {
      e.close();
    }
  }
  const a = run(false),
    b = run(true);
  assert.ok(b.frames < a.frames);
  assert.equal(b.steps, a.steps);
  assert.deepEqual(b.result, a.result);
});
