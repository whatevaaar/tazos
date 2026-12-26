import test from "node:test";
import assert from "node:assert/strict";
import { createHaptics } from "./haptics.js";
import { webDriver } from "./haptic-drivers.js";
import {
  preferences,
  webPattern,
  contactCue,
  captureCue,
} from "./haptic-patterns.js";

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

test("prioridad y cooldown: la captura interrumpe el golpe, no al revés", () => {
  const { h, calls, advance } = fixture();
  assert.equal(h.play("impact"), true);
  assert.equal(h.play("impact"), false);
  assert.equal(h.play("capture"), true);
  assert.equal(h.play("impact"), false);
  advance(80);
  assert.equal(h.play("impact"), true);
  assert.deepEqual(calls, [[18], [19], [18]]);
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

test("contactos: material físico, fuerza comprimida y caídas no continuas", () => {
  for (const [k, material] of ["plastic", "jumbo", "metal"].entries()) {
    const weak = contactCue("hit", 4, k);
    const hard = contactCue("hit", 120, k);
    assert.equal(weak.event, "impact-" + material);
    assert.ok(weak.strength < hard.strength);
    assert.equal(hard.strength, 1);
  }
  assert.equal(contactCue("hit", 5, 99).event, "impact-plastic");
  assert.equal(contactCue("floor", 8, 0).event, "floor");
  assert.equal(contactCue("floor", 8, 0, true), null);
  assert.equal(contactCue("fall", 6, 0, true), null);
  assert.equal(contactCue("fall", 8, 0, false), null);
  assert.equal(contactCue("fall", 8, 0, true).event, "landing");
  assert.equal(contactCue("roll", 8, 0, true), null);
  assert.equal(contactCue("slide", 8, 0), null);
  assert.equal(contactCue("strike", 8, 0), null);
  assert.equal(contactCue("hit", 0, 0), null);
  assert.equal(contactCue("hit", Infinity, 0), null);
});
test("capturas agrupadas y acotadas; no hay pulso para un fallo", () => {
  const { h, calls } = fixture();
  for (const [n, event] of [
    [0, null],
    [1, "capture"],
    [2, "capture-two"],
    [3, "capture-many"],
    [9, "capture-many"],
  ])
    assert.equal(captureCue(n), event);
  assert.equal(h.play(captureCue(0)), false);
  assert.equal(h.play(captureCue(9)), true);
  assert.deepEqual(calls, [[18, 90, 23, 90, 28]]);
});
