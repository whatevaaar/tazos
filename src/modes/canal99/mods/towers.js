// Mugre's two towers (ADR 0005 §3.4, fase M8c): the pile stands in two
// towers, one for each host, and Mugre and Pelusa take turns after each of
// their throws, repeats included. Where the rule is on comes from canal.js
// rule(m): Mugre's show and his manga of Tito's (where nobody takes turns:
// Tito is one host). Each host aims at its own tower: that is the host's
// throw (canal.js hostThrow, mods/host.js), which reads m.canal.mp.
//
// Until M8f it writes where canal.js always did: d.tower on the pile and
// m.canal.mp (built by canal.js start).
import { shows, spots } from "../canal.js";

export const towers = {
  id: "towers",
  // The first half of the pile is Mugre's tower, the rest Pelusa's.
  setup(table, { ep, rule }) {
    if (rule !== "mugre") return;
    table.forEach((d, i) => (d.tower = i < shows[ep].discs / 2 ? 0 : 1));
  },
  world: (m) => ({ spots: spots(m) }),
  counted(m, { who }) {
    const c = m.canal;
    if (c.mp != null && who === 1) c.mp = 1 - c.mp;
  },
};
