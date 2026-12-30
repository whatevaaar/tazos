// How far up the screen a swipe of dy pixels reaches. The tower sits about
// 0.24 H above the resting thumb: up to its near lip the reach is direct,
// across the tower it slows down, so any natural swipe (0.15–0.33 H) lands
// on it and the lip can be picked finely; past it, far tazos stay reachable.
// GAIN: ring per finger, up; SIDE: the same, sideways; FROM: where the ring
// starts, as a share of the height.
const GAIN = 1.5,
  SIDE = 1.25,
  FROM = 0.69;
export const KNEE = 0.19,
  ACROSS = 0.11,
  SLOW = 0.35;
export function reach(dy, H) {
  const lin = dy * GAIN,
    a = KNEE * H,
    b = a + (ACROSS * H) / SLOW;
  if (lin <= a) return lin;
  if (lin <= b) return a + (lin - a) * SLOW;
  return a + ACROSS * H + (lin - b);
}
// The other way round: how far the finger goes to reach that far.
export function stretch(up, H) {
  const a = KNEE * H,
    across = ACROSS * H,
    lin =
      up <= a
        ? up
        : up <= a + across
          ? a + (up - a) / SLOW
          : a + across / SLOW + (up - a - across);
  return lin / GAIN;
}
// Relative aim leaves the target visible above the thumb.
export function aim(dx, dy, ms, W, H) {
  if (dy < Math.max(22, H * 0.045)) return null;
  const travel = Math.hypot(dx, dy) / H;
  const speed = (travel * 1000) / Math.max(65, ms);
  return {
    x: Math.min(0.98 * W, Math.max(0.02 * W, W / 2 + dx * SIDE)),
    y: Math.max(0.13 * H, Math.min(0.645 * H, H * FROM - reach(dy, H))),
    power: Math.min(1, 0.16 + travel * 1.55 + speed * 0.24),
    angle: Math.atan2(dx, dy),
  };
}
// Until the finger has gone up this much (px, about) it is still settling its
// grip, and moving sideways moves the tazo instead of the aim (game.js).
const SETTLE = 10;
// The straight swipe from the middle of the table that aims at (x, y).
export function toward([x, y], W, H) {
  const dy = stretch(H * FROM - y, H);
  return { dx: (x - W / 2) / SIDE / (1 - SETTLE / dy), dy };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A thumb resting on the tazo throws it nearly flat; edge has to be reached
// for, lower on the tazo, so a swipe that never thinks does not bite.
export const REST_Y = 0.742;
export function grip(x, y, W, H) {
  return {
    origin: clamp(x, W * 0.17, W * 0.83),
    tilt: clamp(0.44 + (y / H - 0.735) * 5.7, 0.14, 1.24),
  };
}
export function release(t, hand, v, W, H) {
  const angle = Math.atan2(t.x - hand.origin, H * 0.742 - t.y);
  return { ...t, ...hand, angle, power: clamp(0.24 + v * 0.47, 0.24, 1) };
}
export function flick(samples, e, H) {
  const y = e.clientY,
    t = e.timeStamp;
  // Keep a short history of smoothed velocities. A stationary pointerup can
  // arrive well after the last move. Pulling back cancels the stored peak.
  if (samples.length && y > samples.at(-1).y + 0.01 * H) samples.length = 0;
  while (samples.length && samples[0].t < t - 100) samples.shift();
  const first = samples.find((s) => s.t >= t - 80) ?? samples[0];
  const v = first
    ? Math.max(0, ((first.y - y) * 1000) / (H * Math.max(16, t - first.t)))
    : 0;
  let peak = v;
  for (const s of samples) peak = Math.max(peak, s.v);
  samples.push({ y, t, v });
  return 0.8 * peak + 0.2 * v;
}
// Below this force a hit has no bite at all (FORCE[0], physics.js): a finger
// that had stopped before letting go.
export const LIMP = 0.3;
// Pulled down this far (a share of the height): someone thinks it's a sling.
const SLING = 0.05;
// The finger is up: what went wrong, or null if it was a throw or a change of
// mind (it had aimed and came back to the start). t: the target at release;
// armed: there was one at some point; dy: how far up it ended.
export function slip(t, armed, dy, H) {
  if (t) return t.power > LIMP ? null : "frena";
  if (armed) return null;
  return dy < -SLING * H ? "abajo" : "quieta";
}
