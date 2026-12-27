// Refresco Relámpago (ADR 0005 §3.4, fase M8d), a commercial: your next
// turn is on the house, its first shot spends nothing, hit or miss. On a
// free shot it waits for the next turn of yours, where it can make a
// difference. An extraMod that waits for m.canal.ad to be its own (see
// dinamita.js); never on Tito's show (canal.js fits), whose mangas do not
// ask house.
//
// Until M8f it writes where canal.js always did: m.canal.gift on every
// counted shot of every show it goes on (so it goes on every show it fits,
// as every commercial does: encounters.js commercials) and m.canal.ad.
import { boost } from "../canal.js";

export const refresco = {
  id: "refresco",
  house(m, { who, emit }) {
    const c = m.canal;
    c.gift = !c.free && who === 0 && boost(m) === "refresco";
    if (c.gift) {
      c.ad = null;
      emit?.("gift", { who });
    }
    return c.gift;
  },
  emits: ["gift"],
};
