// What the last shot did, in words, from the same numbers the physics uses.
import { LIP, TILT, FORCE, factors } from "./physics.js";
const mid = (a, b) => (a + b) / 2;
// Where a hit stops flipping on its own: halfway down each ramp.
const inner = mid(LIP[0], LIP[1]),
  outer = mid(LIP[2], LIP[3]);
export function zone(lever) {
  if (lever < LIP[0]) return "Centro";
  if (lever < inner) return "Casi borde";
  if (lever <= outer) return "Borde";
  return "Fuera";
}
export const tilt = (t) =>
  t < mid(TILT[0], TILT[1])
    ? "Plano"
    : t > mid(TILT[2], TILT[3])
      ? "De canto"
      : "Medio canto";
export const force = (p) =>
  p < mid(FORCE[0], FORCE[1]) ? "suave" : p < 0.75 ? "medio" : "fuerte";
// The one thing to change next time: the weakest part of the hit.
export function tip(lever, t, p) {
  const f = factors(lever, t, p),
    worst = ["angle", "force"].reduce((a, b) => (f[b] < f[a] ? b : a), "edge");
  if (worst === "edge")
    return lever < inner ? "pega más al borde" : "te pasaste del borde";
  if (worst === "angle") return t < TILT[1] ? "dale más canto" : "menos canto";
  return "más fuerza";
}
export function describe({ who, lever, t, p, touched, flipped, rebound }) {
  const parts = [];
  if (who) parts.push(who);
  if (lever != null) parts.push(zone(lever));
  parts.push(tilt(t), force(p));
  let result;
  if (!touched) result = "no tocó la torre";
  else if (flipped)
    result =
      flipped +
      (flipped > 1 ? " volteados" : " volteado") +
      (rebound ? " ¡de rebote!" : "");
  else
    result =
      "sin volteo" + (who === "TÚ" || !who ? ": " + tip(lever ?? 9, t, p) : "");
  return parts.join(" · ") + " · " + result;
}
