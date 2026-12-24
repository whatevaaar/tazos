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
