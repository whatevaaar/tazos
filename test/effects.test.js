// The sound must come back on its own: an AudioContext that iOS interrupts or
// a browser suspends wakes at the next gesture, a closed one is replaced, and
// nothing scheduled while it sleeps piles up for later.
import { test } from "node:test";
import assert from "node:assert/strict";

class FakeContext {
  static made = [];
  constructor() {
    this.state = "suspended";
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.resumes = 0;
    this.started = 0;
    this.fail = false;
    FakeContext.made.push(this);
  }
  resume() {
    this.resumes++;
    if (this.fail) return Promise.reject(new Error("interrupted"));
    this.state = "running";
    return Promise.resolve();
  }
  close() {
    this.state = "closed";
    return Promise.resolve();
  }
  decodeAudioData(data, ok) {
    ok({ data });
    return Promise.resolve();
  }
  node() {
    const ctx = this;
    const param = {
      value: 0,
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    };
    return {
      gain: param,
      frequency: param,
      playbackRate: param,
      Q: param,
      connect: (n) => n,
      start() {
        ctx.started++;
      },
      stop() {},
    };
  }
  createBufferSource() {
    return this.node();
  }
  createGain() {
    return this.node();
  }
  createOscillator() {
    return this.node();
  }
  get destination() {
    return {};
  }
}

function target() {
  const on = {};
  return {
    hidden: false,
    on,
    addEventListener(type, fn) {
      (on[type] ??= []).push(fn);
    },
    fire(type) {
      for (const fn of on[type] ?? []) fn();
    },
  };
}

let n = 0;
async function fresh() {
  FakeContext.made = [];
  globalThis.window = { AudioContext: FakeContext };
  const fx = await import(`../src/fx/effects.js?t=${n++}`);
  const win = target(),
    doc = target();
  let hidden = 0;
  fx.listen(() => hidden++, win, doc);
  return { fx, win, doc, hides: () => hidden };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
const last = () => FakeContext.made.at(-1);

test("any gesture creates and resumes the context, not only a throw", async () => {
  const { win } = await fresh();
  assert.equal(FakeContext.made.length, 0);
  win.fire("click");
  assert.equal(FakeContext.made.length, 1);
  assert.equal(last().resumes, 1);
  await tick();
  assert.equal(last().state, "running");
});

test("an interrupted context (iOS) resumes at the next gesture", async () => {
  const { win } = await fresh();
  win.fire("pointerdown");
  await tick();
  const ctx = last();
  ctx.state = "interrupted";
  win.fire("touchend");
  assert.equal(ctx.resumes, 2);
  await tick();
  assert.equal(ctx.state, "running");
  // Resume is asked at every gesture, not once.
  ctx.state = "suspended";
  win.fire("keydown");
  ctx.state = "suspended";
  win.fire("pointerup");
  assert.equal(ctx.resumes, 4);
});

test("a running context is left alone", async () => {
  const { win } = await fresh();
  win.fire("click");
  await tick();
  win.fire("click");
  win.fire("click");
  assert.equal(last().resumes, 1);
  assert.equal(FakeContext.made.length, 1);
});

test("coming back to the page wakes the context", async () => {
  const { win, doc, hides } = await fresh();
  win.fire("click");
  await tick();
  last().state = "suspended";
  doc.hidden = true;
  doc.fire("visibilitychange");
  assert.equal(hides(), 1);
  assert.equal(last().resumes, 1);
  doc.hidden = false;
  doc.fire("visibilitychange");
  assert.equal(last().resumes, 2);
  last().state = "suspended";
  win.fire("pageshow");
  assert.equal(last().resumes, 3);
  win.fire("pagehide");
  assert.equal(hides(), 2);
});

test("a closed context is replaced, keeping the clips", async () => {
  const { fx, win } = await fresh();
  win.fire("click");
  await tick();
  const old = last();
  old.state = "closed";
  win.fire("click");
  assert.equal(FakeContext.made.length, 2);
  await tick();
  assert.equal(last().state, "running");
  fx.sound(0, 0.5);
  assert.equal(last().started, 1);
  assert.equal(old.started, 0);
});

test("a context that refuses to resume is replaced at the next gesture", async () => {
  const { win } = await fresh();
  win.fire("click");
  await tick();
  const stuck = last();
  stuck.state = "interrupted";
  stuck.fail = true;
  win.fire("click");
  await tick();
  win.fire("click");
  assert.equal(stuck.state, "closed");
  assert.equal(FakeContext.made.length, 2);
  await tick();
  assert.equal(last().state, "running");
});

test("nothing piles up while the context sleeps", async () => {
  const { fx, win } = await fresh();
  win.fire("click");
  await tick();
  const ctx = last();
  fx.sound(0, 0.5);
  fx.impact(0, false, 0.5);
  assert.equal(ctx.started, 2);
  ctx.state = "suspended";
  const real = performance.now;
  performance.now = () => real.call(performance) + 5000;
  try {
    fx.sound(0, 0.5);
    fx.impact(0, false, 0.5);
    assert.equal(ctx.started, 2);
  } finally {
    performance.now = real;
  }
});

test("muting and unmuting leaves the sound on", async () => {
  const { fx, win } = await fresh();
  fx.setSound(false);
  win.fire("click");
  assert.equal(FakeContext.made.length, 0);
  fx.setSound(true);
  assert.equal(FakeContext.made.length, 1);
  await tick();
  fx.sound(0, 0.5);
  assert.equal(last().started, 1);
});

test("a clip that fails to decode is retried", async () => {
  const { fx, win } = await fresh();
  const decode = FakeContext.prototype.decodeAudioData;
  FakeContext.prototype.decodeAudioData = (_data, _ok, err) => {
    err(new Error("bad"));
    return Promise.reject(new Error("bad"));
  };
  try {
    win.fire("click");
    await tick();
  } finally {
    FakeContext.prototype.decodeAudioData = decode;
  }
  fx.sound(0, 0.5);
  assert.equal(last().started, 0);
  win.fire("click");
  await tick();
  fx.sound(0, 0.5);
  assert.equal(last().started, 1);
});
