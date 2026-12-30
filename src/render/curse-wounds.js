// How a Maldito opens: a wound per hit, and how far each one has grown. Plain
// numbers, no canvas: the table's shader (curse-shader.js) and the Canvas 2D
// print (curse.js) both draw from here.
//
// Units: the disc has radius 1, x to the right and y up, as in the shader.

// How much of the face one hit opens: gain * sqrt(impulse), within these. A
// normal hit (impulse 20 to 45, measured in real matches) opens 27 to 40 %, so
// it takes three or four. From `done` on, what is left is too thin to wait.
export const HIT = { gain: 0.06, weakest: 0.2, strongest: 0.42, done: 0.88 };
// As many as the weakest hits it takes: one each.
export const WOUNDS = Math.ceil(HIT.done / HIT.weakest);
export const step = (impulse) =>
  Math.min(
    HIT.strongest,
    Math.max(HIT.weakest, HIT.gain * Math.sqrt(Math.max(0, impulse))),
  );
export function advance(before, impulse) {
  const after = before + step(impulse);
  return after >= HIT.done ? 1 : after;
}

// The part of the face under the art, inside the rune rim.
export const INNER = 0.93;
const SPOTS = (() => {
  const out = [],
    n = 24;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = ((i + 1 / 2) * 2) / n - 1,
        y = ((j + 1 / 2) * 2) / n - 1;
      if (Math.hypot(x, y) < INNER) out.push([x, y]);
    }
  return out;
})();
// How much of the face the wounds open (0 to 1): what the eye reads as «this
// much cursed». A wound near the rim, or over another one, opens less.
export function covered(list) {
  let open = 0;
  for (const [x, y] of SPOTS)
    if (list.some((w) => Math.hypot(x - w.x, y - w.y) < w.to)) open++;
  return open / SPOTS.length;
}
// The radius that takes a wound over the whole face, its jagged edge included.
export const reach = (w) => (1 + Math.hypot(w.x, w.y)) * CLOSED;
const CLOSED = 1.03,
  // An older wound also widens with a new hit, but less than the new one.
  OLDER = 0.35,
  HALVINGS = 12;
// Widens the wounds until they open `target` of the face. None ever shrinks.
function widen(list, target, fresh) {
  const from = list.map((w) => w.to),
    set = (by) =>
      list.forEach((w, i) => (w.to = from[i] + by * (w === fresh ? 1 : OLDER)));
  let low = 0,
    high = 2;
  for (let i = 0; i < HALVINGS; i++) {
    const by = (low + high) / 2;
    set(by);
    if (covered(list) < target) low = by;
    else high = by;
  }
  set(high);
}

// How long each thing lasts (ms): the wound opening, what is left closing
// with the last hit, the edge cooling down and the last flash.
export const TIME = { open: 460, close: 640, cool: 950, flash: 880 };
// Starts fast and brakes softly.
// The last thousandths, which nobody sees, do not count.
const POWER = 3,
  THERE = 0.985;
export const ease = (t, power = POWER) =>
  Math.min(1, (1 - (1 - Math.min(1, Math.max(0, t))) ** power) / THERE);
// The flash comes up as the crack sweeps what is left, and lingers.
const RISE = 0.3;
export const flashAt = (t) =>
  t <= 0 || t >= 1
    ? 0
    : t < RISE
      ? t / RISE
      : (1 - (t - RISE) / (1 - RISE)) ** 2;

// The curse of one piece: `wounds`, `heat` and `flash` are what is drawn;
// `stamp` changes whenever any of them does.
export const createCurse = (id) => ({
  ...{ id, progress: 0, list: [], started: 0, resting: true, whole: false },
  ...{ count: 0, wounds: new Float32Array(WOUNDS * STRIDE), heat: 0, flash: 0 },
  stamp: 0,
});
const STRIDE = 4,
  // Golden angle: no two wounds of a piece show the same cracks.
  TURN = 2.399963;
// A new hit at that point: → true when this one completes it.
export function wound(s, [x, y], impulse, now) {
  if (s.progress === 1) return false;
  s.progress = advance(s.progress, impulse);
  // From what is on screen, even halfway through the previous hit.
  for (const w of s.list) w.from = w.shown;
  const fresh = {
    x,
    y,
    from: 0,
    to: 0,
    shown: 0,
    turn: s.list.length * TURN + x,
  };
  s.list.push(fresh);
  if (s.progress === 1) for (const w of s.list) w.to = reach(w);
  else widen(s.list, s.progress, fresh);
  s.started = now;
  s.resting = false;
  return s.progress === 1;
}
// Moves it to `now`. → whether there is more to come. reduce: straight there.
export function grow(s, now, reduce) {
  if (s.resting) return false;
  const last = s.progress === 1,
    age = reduce ? Infinity : Math.max(0, now - s.started),
    open = ease(age / (last ? TIME.close : TIME.open));
  s.list.forEach((w, i) => {
    w.shown = w.from + (w.to - w.from) * open;
    s.wounds.set([w.x, w.y, w.shown, w.turn], i * STRIDE);
  });
  s.count = s.list.length;
  s.heat = Math.max(0, 1 - age / TIME.cool) ** 2;
  s.flash = last ? flashAt(age / TIME.flash) : 0;
  s.whole = last && open === 1;
  s.resting = age >= Math.max(TIME.cool, last ? TIME.flash : 0);
  s.stamp++;
  return !s.resting;
}
