// Itzel's low gravity (ADR 0005 §3.4, fase M8b): while she rules the
// Chicas' show (or her round of their manga on Tito's), the world falls at
// 75 %. Who rules comes from canal.js girl(m), the turns that match.js
// counts until the Chicas' clock is split. Writes nothing.
import { girl, voice } from "../canal.js";

export const GRAVITY = 0.75;

export const gravity = {
  id: "gravity",
  world: (m) => ({ gravity: girl(m) === 0 ? GRAVITY : 1 }),
  // Itzel speaks in her own voice while she rules (M8e).
  lines: (m, event, r) => voice(m, 0, event, r),
};
