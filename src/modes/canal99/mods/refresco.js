// Refresco Relámpago (ADR 0005 §3.4, fase M8d), a commercial: your next two
// turns are on the house: the first shot of each spends nothing, hit or
// miss. On a free shot it waits for the next turn of yours, where it can make
// a difference. An extraMod that waits for the one on the air to be it (see
// dinamita.js); never on Tito's show (canal.js fits), whose mangas do not
// ask house. The first shot of the match still never repeats (ADR 0009).
//
// State in m.mods.refresco: `gift` (this shot was on the house) and `left`,
// the turns still to come once the first one went. It spends the one on the
// air (m.mods.canal99.ad) with the first: from there it cannot be taken off,
// and what is left of it goes with the match. A match saved before the second
// turn has no `left`: one that was on gives both.
import { boost, own } from "../canal.js";

export const TURNS = 2;

export const refresco = {
  id: "refresco",
  init(m) {
    m.mods.refresco = { gift: false };
  },
  house(m, { who, emit }) {
    const st = m.mods.refresco,
      starts = boost(m) === "refresco";
    st.gift = !m.fmt.free && who === 0 && (starts || st.left > 0);
    if (st.gift) {
      if (starts) own(m).ad = null;
      st.left = (starts ? TURNS : st.left) - 1;
      emit?.("gift", { who, left: st.left });
    }
    return st.gift;
  },
  emits: ["gift"],
};
