// Relative aim leaves the target visible above the thumb.
export function aim(dx, dy, ms, W, H) {
  if (dy < Math.max(22, H * 0.045)) return null;
  const travel = Math.hypot(dx, dy) / H;
  const speed = (travel * 1000) / Math.max(65, ms);
  return {
    x: Math.min(0.98 * W, Math.max(0.02 * W, W / 2 + dx * 1.25)),
    y: Math.max(0.13 * H, Math.min(0.645 * H, H * 0.69 - dy * 1.5)),
    power: Math.min(1, 0.16 + travel * 1.55 + speed * 0.24),
    angle: Math.atan2(dx, dy),
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A thumb resting on the tazo throws it nearly flat; edge has to be reached
// for, lower on the tazo, so a swipe that never thinks does not bite.
export const REST_Y = 0.742;
export function grip(x, y, W, H) {
  return {
    origin: clamp(x, W * 0.17, W * 0.83),
    tilt: clamp(0.42 + (y / H - 0.735) * 6, 0.14, 1.24),
  };
}
export function release(t, hand, v, W, H) {
  const angle = Math.atan2(t.x - hand.origin, H * 0.742 - t.y);
  return { ...t, ...hand, angle, power: clamp(0.24 + v * 0.47, 0.24, 1) };
}
export function flick(samples, e, H) {
  samples.push({ y: e.clientY, t: e.timeStamp });
  while (samples.length > 2 && samples[1].t <= e.timeStamp - 80)
    samples.shift();
  const first = samples[0];
  return Math.max(
    0,
    ((first.y - e.clientY) * 1000) / (H * Math.max(16, e.timeStamp - first.t)),
  );
}
