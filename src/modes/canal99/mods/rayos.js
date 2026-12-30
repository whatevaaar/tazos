// Lentes Rayos X (ADR 0005 §3.4, fase M8d), a commercial: it marks where to
// hit (marca.js), and a throw that goes near the mark lands on it, on its
// edge and with no shake. One that goes elsewhere is on its own. Spent on
// your next throw either way. An extraMod that waits for m.mods.canal99.ad to
// be its own (see dinamita.js).
//
// Nothing to save: the mark comes out of the table, and the throw is saved
// already corrected (m.pending). `fijo` lives from onAim to steady, in the
// same throw; the throw event carries it (`fijo`) for the table to show.
import { boost, thrown } from "../canal.js";
import { corrige, marca } from "../marca.js";

const on = (m, who) => who === 0 && boost(m) === "rayos";
const fijos = new WeakSet();

export const rayos = {
  id: "rayos",
  onAim(m, intent, who, pieces) {
    fijos.delete(m);
    if (!on(m, who)) return;
    const { yaw = 0 } = intent,
      bien = corrige(intent, marca(pieces(), m.table, yaw), yaw);
    if (!bien) return;
    Object.assign(intent, bien);
    fijos.add(m);
  },
  steady: (m, who) => on(m, who) && fijos.has(m),
  onThrow(m, who) {
    if (!on(m, who)) return;
    return { spent: thrown(m), fijo: fijos.has(m) };
  },
};
