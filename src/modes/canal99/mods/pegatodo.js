// Chicles Pegatodo (ADR 0005 §3.4, fase M8a), a commercial: while it is on
// the air (m.mods.canal99.ad, put there by the `ad` action), the rival's first
// flip stays glued to the table, face up, and the commercial is spent.
// The run injects it as an extraMod (encounters.js commercials()); it
// reads and writes m.mods.canal99.ad, as canal.js glue() always did.
import { glue } from "../canal.js";

export const pegatodo = {
  id: "pegatodo",
  // Runs after the shields (§3.4: encounter.modifiers, then extraMods), as
  // spare() and glue() always ran.
  onSettle(m, ids, who, emit) {
    const stuck = glue(m, who, ids);
    if (stuck.back == null) return null;
    emit("glue", { i: stuck.back });
    return { ids: stuck.ids, back: [stuck.back] };
  },
  emits: ["glue"],
};
