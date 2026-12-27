// Mugre's two towers (ADR 0005 §3.4, fases M8c, M8f): the pile stands in
// two towers, one for each host, and Mugre and Pelusa take turns after each
// of their throws, repeats included. Where the rule is on comes from
// canal.js rule(m): Mugre's show and his manga of Tito's (where nobody takes
// turns: Tito is one host). Each host aims at its own tower: that is the
// host's throw (canal.js hostThrow, mods/host.js), which reads mp.
//
// State in m.mods.towers: `mp`, the host on now (0 Mugre, 1 Pelusa; null
// on Tito's show). The towers themselves are d.tower on the pile.
import { shows, spots } from "../canal.js";

export const towers = {
  id: "towers",
  init(m) {
    m.mods.towers = { mp: m.enc === "mugre" ? 0 : null };
  },
  // The first half of the pile is Mugre's tower, the rest Pelusa's.
  setup(table, { ep, rule }) {
    if (rule !== "mugre") return;
    table.forEach((d, i) => (d.tower = i < shows[ep].discs / 2 ? 0 : 1));
  },
  world: (m) => ({ spots: spots(m) }),
  counted(m, { who }) {
    const st = m.mods.towers;
    if (st.mp != null && who === 1) st.mp = 1 - st.mp;
  },
};
