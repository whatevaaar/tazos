// Rocco's bank shot (ADR 0005 §3.4, fases M8b, M8f): a wall at the back,
// and the launcher off it before any tazo makes the shot count double. On
// his show the doubles go apart (bonus, which points and the tally add); on
// his manga of Tito's show the shot itself is worth double (shot). Where
// the rule is on comes from canal.js rule(m), so the encounter names it on
// Rocco's show and on Tito's (whose manga may draw it).
//
// State in m.mods.bank: `bank` (the launcher came off a wall), `touched`
// (it touched the pile first) and `bonus` (his show: the doubles apart).
import { rule, walled, worth, score } from "../canal.js";

const doubles = (m) =>
  !!m.mods.bank.bonus || (m.enc === "tito" && rule(m) === "rocco");

export const bank = {
  id: "bank",
  init(m) {
    m.mods.bank = {
      bank: false,
      touched: false,
      bonus: m.enc === "rocco" ? [0, 0] : null,
    };
  },
  world: (m) => ({ walls: walled(m) }),
  // The pile was touched: a wall after that is not a bank shot.
  onContact(m, ev) {
    if (ev.event === "hit" && rule(m) === "rocco") m.mods.bank.touched = true;
  },
  // The launcher off a wall, before any tazo: once per shot.
  onWall(m) {
    const st = m.mods.bank;
    if (st.bank) return false;
    if (!st.touched) st.bank = true;
    return st.bank;
  },
  // Tito's manga: the shot is worth double, then the wall is fresh again.
  shot(m, { n }) {
    if (m.enc !== "tito") return n;
    n = worth(m, n);
    m.mods.bank.bank = m.mods.bank.touched = false;
    return n;
  },
  // His show: a bank shot doubles what it flipped, apart.
  counted(m, { who, n }) {
    const st = m.mods.bank;
    if (st.bonus && st.bank) st.bonus[who] += n;
    if (m.enc === "rocco") st.bank = st.touched = false;
  },
  points: (m, i) => score(m, i),
  // Counted as if every flip to come were a bank shot.
  reach: (m) => ({ mult: doubles(m) ? 2 : 1 }),
};
