// Lentes Rayos X (ADR 0005 §3.4, fase M8d), a commercial: no shake, your
// next throw lands exactly where you aimed, and it is spent on it. An
// extraMod that waits for m.mods.canal99.ad to be its own (see dinamita.js).
import { boost, thrown } from "../canal.js";

const on = (m, who) => who === 0 && boost(m) === "rayos";

export const rayos = {
  id: "rayos",
  steady: on,
  onThrow(m, who) {
    if (!on(m, who)) return;
    return { spent: thrown(m) };
  },
};
