// Refresco Relámpago (ADR 0005 §3.4, fase M8d), a commercial: your next
// turn is on the house, its first shot spends nothing, hit or miss. On a
// free shot it waits for the next turn of yours, where it can make a
// difference. An extraMod that waits for the one on the air to be it (see
// dinamita.js); never on Tito's show (canal.js fits), whose mangas do not
// ask house.
//
// State in m.mods.refresco: `gift` (this shot was on the house). It
// spends the one on the air (m.mods.canal99.ad).
import { boost, own } from "../canal.js";

export const refresco = {
  id: "refresco",
  init(m) {
    m.mods.refresco = { gift: false };
  },
  house(m, { who, emit }) {
    const st = m.mods.refresco;
    st.gift = !m.fmt.free && who === 0 && boost(m) === "refresco";
    if (st.gift) {
      own(m).ad = null;
      emit?.("gift", { who });
    }
    return st.gift;
  },
  emits: ["gift"],
};
