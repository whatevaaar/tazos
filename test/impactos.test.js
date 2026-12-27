import test from "node:test";
import assert from "node:assert/strict";
import { lab, normal, ready } from "../src/match/physics.js";
import { flick, release } from "../src/match/gesture.js";
await ready;
test("la pausa breve al levantar el dedo conserva la fuerza a 30, 60 y 120 Hz", () => {
  for (const hz of [30, 60, 120]) {
    const samples = [];
    const move = (t, y) => flick(samples, { timeStamp: t, clientY: y }, 1000);
    for (let i = 0; i <= hz / 5; i++)
      move((i * 1000) / hz, 800 - (1000 * i) / hz);
    const v = move(300, 600);
    assert.ok(v >= 0.79 && v <= 1);
    assert.ok(
      release({ x: 200, y: 400 }, { origin: 200 }, v, 400, 1000).power > 0.6,
    );
    assert.equal(move(410, 600), 0);
  }
});
test("corregir el gesto hacia atrás descarta el pico de velocidad", () => {
  const s = [];
  for (const [timeStamp, clientY] of [
    [0, 800],
    [60, 710],
    [90, 750],
  ])
    flick(s, { timeStamp, clientY }, 1000);
  assert.equal(flick(s, { timeStamp: 110, clientY: 750 }, 1000), 0);
});
test("un golpe central fuerte desplaza varias piezas sin regalar volteos", () => {
  function travel(power) {
    let hits = 0;
    const g = lab(5, [], (event) => {
      if (event === "hit") hits++;
    });
    try {
      g.shoot(0, 0, 0, power, 0, 0.7);
      for (let i = 0; i < 480; i++) g.advance();
      assert.equal(hits, 1);
      return g.pieces.map((b) => {
        assert.ok(normal(b) > 0.8);
        const { x, z } = b.translation();
        return Math.hypot(x, z);
      });
    } finally {
      g.w.free();
    }
  }
  const soft = travel(0.3),
    hard = travel(1);
  assert.ok(hard[4] > 1 && hard[4] > 2 * soft[4]);
  assert.ok(hard[3] > 0.2);
});
test("el borde lejano reconoce la pieza que recibió el impacto", () => {
  for (const type of [0, 1, 2]) {
    const g = lab(1);
    try {
      g.shoot(type, 0, -1, 0.65, 0, 0.7);
      for (let i = 0; i < 480; i++) g.advance();
      assert.ok(normal(g.pieces[0]) < -0.8);
    } finally {
      g.w.free();
    }
  }
});
