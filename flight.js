export function windup(t, from, to) {
  const f = Math.min(1, Math.max(0, t)) ** 1.6;
  return from.map((v, i) => v + (to[i] - v) * f);
}
export function still(d) {
  return (
    Math.hypot(...Object.values(d.linvel())) < 0.12 &&
    Math.hypot(...Object.values(d.angvel())) < 0.14
  );
}
