import test from "node:test";
import assert from "node:assert/strict";
import { createHaptics } from "./haptics.js";
import { webDriver } from "./haptic-drivers.js";
import { preferences, webPattern } from "./haptic-patterns.js";

function fixture() {
  const calls = [];
  let time = 0;
  const h = createHaptics(
    webDriver({ vibrate: (p) => (calls.push(p), true) }),
    () => time,
  );
  return { h, calls, advance: (ms) => (time += ms) };
}

test("preferencias retrocompatibles y duración, no amplitud", () => {
  assert.deepEqual(preferences(), { level: "normal", ui: true });
  assert.deepEqual(preferences({ level: "bad", ui: false }), {
    level: "normal",
    ui: false,
  });
  assert.deepEqual(webPattern([20, 40, 30], "soft"), [13, 40, 20]);
  assert.deepEqual(webPattern([20], "strong", 2), [27]);
});

test("prioridad y cooldown: el golpe interrumpe la captura, no al revés", () => {
  const { h, calls, advance } = fixture();
  assert.equal(h.play("capture"), true);
  assert.equal(h.play("capture"), false);
  assert.equal(h.play("impact"), true);
  assert.equal(h.play("capture"), false);
  advance(80);
  assert.equal(h.play("capture"), true);
  assert.deepEqual(calls, [[12], [18], [12]]);
});

test("preferencias independientes y cancelación", () => {
  const { h, calls } = fixture();
  h.configure({ level: "soft", ui: false });
  assert.equal(h.play("wager", { ui: true }), false);
  assert.equal(h.play("impact"), true);
  h.configure({ level: "off" });
  assert.equal(h.play("reveal"), false);
  h.stop();
  assert.deepEqual(calls, [[12], 0]);
});

test("sin soporte, valores inválidos y fallos del navegador", () => {
  const absent = createHaptics(webDriver({}));
  assert.equal(absent.available, false);
  assert.equal(absent.play("impact"), false);
  absent.stop();
  const { h } = fixture();
  assert.equal(h.available, true);
  assert.equal(h.play("unknown"), false);
  assert.equal(h.play("impact", { strength: NaN }), false);
  assert.equal(h.play("impact", { strength: 0 }), false);
  const rejected = createHaptics(webDriver({ vibrate: () => false }));
  assert.equal(rejected.play("impact"), false);
  const broken = createHaptics(
    webDriver({
      vibrate: () => {
        throw Error("device");
      },
    }),
  );
  assert.equal(broken.play("impact"), false);
  const badStop = createHaptics({
    available: true,
    play: () => true,
    stop: () => {
      throw Error("device");
    },
  });
  assert.equal(badStop.play("impact"), true);
  assert.doesNotThrow(() => badStop.stop());
});
