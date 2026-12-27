// Nina's magnet (ADR 0005 §3.4, fase M8b): while she rules the Chicas'
// show (or her round of their manga on Tito's), every moving piece is
// pulled gently toward the middle. Writes nothing.
import { girl } from "../canal.js";

// Nina's pull on a moving piece at (x, z), or null when she is off.
export const pull = (m, x, z) =>
  girl(m) === 2 ? { x: -x * 0.012, y: 0, z: -z * 0.012 } : null;

export const magnet = { id: "magnet", pull };
