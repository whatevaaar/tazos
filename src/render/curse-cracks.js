// The shape of a Maldito's fracture, worked out once and shared by every
// wound: where its veins run and when the opening gets to each point. Units of
// the wound's reach: from the impact (0, 0) to the farthest edge of the disc.
const tau = Math.PI * 2;
export const GOLDEN = 2.399963;

// Seven rays that fork, always the same ones. Each segment says when the crack
// gets to it (from, to: path length), so they grow from the tip.
const RAY = { rays: 7, steps: 15, fork: 4 },
  BEND = { jitter: 0.27, twist: 0.38, spread: 0.56 };
let segments;
export function veins() {
  if (segments) return segments;
  segments = [];
  const { rays, steps, fork } = RAY,
    { jitter, twist, spread } = BEND,
    d = 1 / steps,
    add = (x, y, dir, length, at) => {
      const u = x + length * Math.cos(dir),
        v = y + length * Math.sin(dir);
      segments.push({ x, y, u, v, from: at, to: at + length });
      return [u, v];
    };
  for (let i = 0; i < rays; i++) {
    const a = (i * tau) / rays + jitter * Math.cos(i * GOLDEN);
    let x = 0,
      y = 0;
    for (let j = 0; j < steps; j++) {
      const seed = GOLDEN * (i * steps + j),
        dir = a + twist * Math.sin(seed) + jitter * Math.cos(seed * GOLDEN);
      [x, y] = add(x, y, dir, d, j * d);
      if (j % fork !== i % fork || !j) continue;
      const side = dir + (i % 2 ? 1 : -1) * spread,
        [u, v] = add(x, y, side, 2 * d, (j + 1) * d);
      add(u, v, a, d, (j + 1 + 2) * d);
    }
  }
  return segments;
}
function toSegment({ x, y, u, v }, px, py) {
  const dx = u - x,
    dy = v - y,
    t = Math.min(
      1,
      Math.max(0, ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy)),
    );
  return [Math.hypot(px - x - t * dx, py - y - t * dy), t];
}

// Values that hold still per corner of a triangular net and run straight
// between corners: their level lines are straight cuts, like broken plastic.
const HASH = [12.9898, 78.233, 43758.5453],
  SLANT = Math.sin(Math.PI / 3);
// Worked out once: the finest net has fewer corners than this across.
const NET = 64;
const corners = Float32Array.from({ length: NET * NET }, (_, n) => {
  const i = (n % NET) - NET / 2,
    j = Math.floor(n / NET) - NET / 2,
    s = Math.sin(i * HASH[0] + j * HASH[1]) * HASH[2];
  return 2 * (s - Math.floor(s)) - 1;
});
const corner = (i, j) => corners[(j + NET / 2) * NET + i + NET / 2];
function shards(x, y, side) {
  const b = y / side / SLANT,
    a = x / side - b / 2,
    i = Math.floor(a),
    j = Math.floor(b),
    s = a - i,
    t = b - j;
  return s + t < 1
    ? (1 - s - t) * corner(i, j) + s * corner(i + 1, j) + t * corner(i, j + 1)
    : (s + t - 1) * corner(i + 1, j + 1) +
        (1 - s) * corner(i, j + 1) +
        (1 - t) * corner(i + 1, j);
}
// When the opening gets to a point: its distance, broken into shards, and
// sooner along the veins, which run ahead of it.
const EDGE = [
    [0.15, 0.05],
    [0.06, 0.018],
  ],
  PULL = { by: 0.07, wide: 0.05 };
// The veins run this far ahead of the opening (by * front + from).
export const LEAD = { by: 1.62, from: 0.06 };
// Farther than this from a vein, it does not matter how far.
export const NEAR = 0.08;
export function arrival(x, y, vein) {
  const r = Math.hypot(x, y);
  let at = r;
  for (const [side, by] of EDGE)
    // Quiet by the impact: the wound starts round, not as loose shards.
    at += by * shards(x, y, side) * Math.min(1, r / side);
  return Math.max(
    0,
    at - PULL.by * Math.min(1, r / EDGE[0][0]) * Math.exp(-vein / PULL.wide),
  );
}

// The same, as a picture of side × side over [-1, 1]²: how far the nearest
// vein is, when the crack gets there and when the opening does. Each vein only
// visits the texels around it, so it takes a few milliseconds.
export function field(side) {
  const near = new Float32Array(side * side).fill(NEAR),
    when = new Float32Array(side * side).fill(2),
    at = (n) => ((n + 1 / 2) * 2) / side - 1,
    texel = (v) => ((v + 1) * side) / 2 - 1 / 2,
    clip = (n) => Math.min(side - 1, Math.max(0, n));
  for (const s of veins()) {
    const [x0, x1] = [Math.min(s.x, s.u) - NEAR, Math.max(s.x, s.u) + NEAR],
      [y0, y1] = [Math.min(s.y, s.v) - NEAR, Math.max(s.y, s.v) + NEAR];
    for (let j = clip(Math.ceil(texel(y0))); j <= clip(texel(y1)); j++)
      for (let i = clip(Math.ceil(texel(x0))); i <= clip(texel(x1)); i++) {
        const [d, t] = toSegment(s, at(i), at(j)),
          n = j * side + i;
        if (d >= near[n]) continue;
        near[n] = d;
        when[n] = s.from + t * (s.to - s.from);
      }
  }
  return { near, when, at };
}
// When the opening gets to each step of each angle, worked out once.
const ANGLES = 96,
  STEPS = 90,
  OUT = 1.1;
let rays;
function along() {
  const nearest = (x, y) =>
    veins().reduce((d, s) => Math.min(d, toSegment(s, x, y)[0]), NEAR);
  return Array.from({ length: ANGLES }, (_, n) => {
    const c = Math.cos((n * tau) / ANGLES),
      s = Math.sin((n * tau) / ANGLES);
    let last = 0;
    const when = Array.from({ length: STEPS + 1 }, (_, i) => {
      const x = (c * i * OUT) / STEPS,
        y = (s * i * OUT) / STEPS;
      return (last = Math.max(last, arrival(x, y, nearest(x, y))));
    });
    return { c, s, when };
  });
}
// The edge of an opening that wide, seen from the impact: a point per angle.
export function outline(front) {
  rays ??= along();
  return rays.map(({ c, s, when }) => {
    const i = when.findIndex((t) => t >= front),
      r =
        i < 0
          ? OUT
          : i &&
            ((i - (when[i] - front) / (when[i] - when[i - 1])) * OUT) / STEPS;
    return [r * c, r * s];
  });
}
