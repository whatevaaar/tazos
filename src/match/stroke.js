// El agarre manda. El cambio de velocidad sólo afina los extremos.
// Positivo: martillazo. Negativo: barrido. Cero: tiro de precisión.
//
// En inclinación (gesture.js grip): el martillazo entra al subir de upper y es
// entero `up` más arriba; el barrido entra debajo de lower, bajo la chapa, y es
// entero `down` más abajo. En medio está toda la zona que muerde de la
// precisión (physics.js TILT). El pulgar en reposo cae en medio: sin técnica.
export const GRIP = {
  upper: 0.46,
  lower: 0.92,
  up: 0.16,
  down: 0.12,
  trim: 0.12,
  neutral: 0.88,
};
// Donde cada técnica muerde, para quien la dibuja: inclinación del agarre y
// fuerza (donde rinde completa sin que el temblor se la coma).
export const MUERDE = {
  martillo: { tilt: [0.14, 0.32], fuerza: [0.7, 0.86] },
  barrido: { tilt: [1.02, 1.24], fuerza: [0.72, 0.9] },
};
// Desde aquí el tiro ya es de esa técnica más que de precisión.
const MITAD = 0.5;
/** @returns {"martillo" | "barrido" | "precision"} */
export const tecnica = (s) =>
  s >= MITAD ? "martillo" : s <= -MITAD ? "barrido" : "precision";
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
// El martillazo pide fuerza (de soft a soft + range) y el centro exacto (entero
// hasta core, nada en core + fade; radios). decay: lo que baja a cada chapa de
// la torre: alcanza para tres. tight: en la torre recién armada, apretada, para
// dos. Esa es la apuesta: fuerte y al centro, o nada.
const SLAM = {
  soft: 0.62,
  range: 0.1,
  core: 0.2,
  fade: 0.11,
  decay: 0.79,
  min: 3,
  tight: 0.6,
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
// first: el primer tiro de la partida, contra la torre recién armada.
export function response(s, p, lever, count, classic, depth, chain, first) {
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
    fall:
      depth * (1 - h - b) +
      (first ? SLAM.tight : SLAM.decay) * h +
      SKIM.decay * b,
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
