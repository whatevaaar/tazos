// What the last shot did, in words, from the same numbers the physics uses.
import { LIP, TILT, FORCE, GLANCE, factors } from "./physics.js";
// Every word names a stretch of the physics: the middle word is exactly the
// part that bites in full, so a tip can never contradict the line above it.
export function zone(lever) {
  if (lever < LIP[0]) return "Centro";
  if (lever < LIP[1]) return "Casi borde";
  if (lever <= LIP[2]) return "Borde";
  if (lever <= LIP[3]) return "Pasado";
  // It did meet a piece (fase 65: this read "Fuera" after a real hit).
  if (lever < GLANCE) return "Muy pasado";
  return "De lado";
}
export const tilt = (t) =>
  t < TILT[1] ? "Plano" : t > TILT[2] ? "De canto" : "Medio canto";
export const force = (p) =>
  p < FORCE[1] ? "suave" : p <= 0.75 ? "medio" : "fuerte";
// The one thing to change next time: the weakest part of the hit.
export function tip(lever, t, p) {
  const f = factors(lever, t, p),
    worst = ["angle", "force"].reduce((a, b) => (f[b] < f[a] ? b : a), "edge");
  if (lever >= GLANCE) return "apunta al borde, no de lado";
  // A perfect hit that turned nothing landed on a covered piece.
  if (f[worst] === 1) return "pégale al de hasta arriba";
  if (worst === "edge")
    return lever < LIP[1] ? "pega más al borde" : "te pasaste del borde";
  if (worst === "angle") return t < TILT[1] ? "dale más canto" : "menos canto";
  return "más fuerza";
}
// Plain is for matches: what the shot was, never the tip on how to win it.
// Practice also gets the tip.
export function describe({
  who,
  lever,
  t,
  p,
  touched,
  flipped,
  rebound,
  bank,
  charge,
  plain,
}) {
  const parts = [];
  if (who) parts.push(who);
  // Rocco's bank shot is read off the wall: where it met the pile is moot.
  if (bank) parts.push("Rebote");
  else if (lever != null) parts.push(zone(lever));
  parts.push(tilt(t), force(p));
  let result;
  if (!touched) result = "no tocó la torre";
  else if (flipped)
    result =
      flipped +
      (flipped > 1 ? " volteados" : " volteado") +
      (bank ? " ¡valen doble!" : rebound ? " ¡de carambola!" : "");
  else
    result =
      "sin volteo" +
      (!plain && (who === "TÚ" || !who) ? ": " + tip(lever ?? 9, t, p) : "");
  // Ultra Gallo Z: the charge this shot carried, gone off or wasted.
  if (charge) result += " · carga ⚡ " + charge;
  return parts.join(" · ") + " · " + result;
}
