// El agarre manda. El cambio de velocidad sólo afina los extremos.
// Positivo: martillazo. Negativo: barrido. Cero: tiro de precisión.
const GRIP = {
  upper: 0.43,
  lower: 0.66,
  up: 0.18,
  down: 0.11,
  trim: 0.12,
  neutral: 0.88,
};
const unit = (v) => Math.max(0, Math.min(1, v));
export function stroke(tilt, samples = []) {
  const top = unit((GRIP.upper - tilt) / GRIP.up),
    bottom = unit((tilt - GRIP.lower) / GRIP.down);
  const start = samples.find((s) => s.v > 0),
    end = samples.at(-1);
  const delta = start ? (end.v - start.v) / (end.v + start.v) : 0;
  return (
    (top - bottom) * GRIP.neutral +
    GRIP.trim * (top * delta - bottom * Math.min(0, delta))
  );
}
const FLIGHT = {
  extra: 0.16,
  low: 0.18,
  vertical: 0.18,
  flat: 0.26,
  lift: 2,
  drop: 8,
};
export function trajectory(s) {
  const high = Math.max(0, s),
    low = Math.max(0, -s);
  return {
    duration: 1 + high * FLIGHT.extra - low * FLIGHT.low,
    height: high * FLIGHT.lift - low * FLIGHT.drop,
    tilt: high * FLIGHT.vertical + low * FLIGHT.flat,
  };
}
export function pitch(a, s) {
  return a + (trajectory(s).tilt - a) * Math.abs(s);
}
const SLAM = {
  soft: 0.48,
  range: 0.27,
  core: 0.28,
  fade: 0.48,
  decay: 0.87,
  min: 3,
};
const SKIM = {
  soft: 0.48,
  range: 0.29,
  loss: 0.78,
  decay: 0.32,
  speed: 26,
  hop: 1.6,
  limit: 3,
  minimum: 0.52,
  margin: 0.85,
  sweet: 0.55,
  spread: 0.42,
};
export function response(s, p, lever, count, classic, depth, chain) {
  const h = Math.max(0, s),
    b = Math.max(0, -s);
  const slam =
    count >= SLAM.min
      ? unit((p - SLAM.soft) / SLAM.range) *
        unit(1 - (lever - SLAM.core) / SLAM.fade)
      : 0;
  const skim =
    count === 1
      ? unit((p - SKIM.soft) / SKIM.range) *
        (chain
          ? unit(1 - Math.max(0, lever - 1) / SKIM.margin)
          : unit(1 - Math.abs(lever - SKIM.sweet) / SKIM.spread)) *
        SKIM.loss ** chain
      : 0;
  return {
    score: classic * (1 - h - b) + slam * h + skim * b,
    fall: depth * (1 - h - b) + SLAM.decay * h + SKIM.decay * b,
  };
}
// Se necesita otro contacto físico, con otra pieza. Cada choque consume impulso.
export function glide(b, s, p, chain, heading) {
  const energy = -s * p * SKIM.loss ** chain;
  if (chain >= SKIM.limit - 1 || energy < SKIM.minimum) return false;
  const speed = SKIM.speed * energy;
  b.setLinvel(
    { x: heading.x * speed, y: SKIM.hop, z: heading.z * speed },
    true,
  );
  b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  return true;
}

// La mano rival conserva su error, fuerza y número de sorteos.
const CPU = {
  power: 0.76,
  min: 5,
  flat: 0.17,
  edge: 1,
  lip: 0.86,
  lane: 0.55,
  level: 0.3,
};
export function streetShot(pts, shot) {
  if (shot.p < CPU.power) return shot;
  const top = pts.reduce((a, b) => (a.y > b.y ? a : b));
  if (
    pts.filter((q) => Math.hypot(q.x - top.x, q.z - top.z) < top.r).length >=
    CPU.min
  ) {
    shot.z += CPU.lip * top.r;
    shot.tilt = CPU.flat;
  } else if (
    top.y < CPU.level &&
    pts.some((q) => q.z > top.z && Math.abs(q.x - top.x) < CPU.lane)
  ) {
    shot.tilt = CPU.edge;
  } else return shot;
  shot.stroke = stroke(shot.tilt);
  return shot;
}
