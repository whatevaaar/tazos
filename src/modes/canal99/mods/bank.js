// Rocco's bank shot (ADR 0005 §3.4, fase M8b): a wall at the back, and the
// launcher off it before any tazo makes the shot count double. On his show
// the doubles go apart (m.canal.bonus, which points and the tally add); on
// his manga of Tito's show the shot itself is worth double (shot). Where
// the rule is on comes from canal.js rule(m), so the encounter names it on
// Rocco's show and on Tito's (whose manga may draw it).
//
// Until M8f it writes where canal.js always did: m.canal.bank, touched and
// bonus. On Tito's show the format's shot resets bank and touched on every
// manga, after match.js spends Gallo's charge (armed): `armed` is already
// in m.canal from the throw (canal.js arm), so the keys keep their order.
import { rule, walled, worth, score } from "../canal.js";

const doubles = (m) =>
  !!m.canal.bonus || (!!m.canal.tito && rule(m) === "rocco");

export const bank = {
  id: "bank",
  world: (m) => ({ walls: walled(m) }),
  // The pile was touched: a wall after that is not a bank shot.
  onContact(m, ev) {
    if (ev.event === "hit" && rule(m) === "rocco") m.canal.touched = true;
  },
  // The launcher off a wall, before any tazo: once per shot.
  onWall(m) {
    const c = m.canal;
    if (c.bank) return false;
    if (!c.touched) c.bank = true;
    return !!c.bank;
  },
  // Tito's manga: the shot is worth double, then the wall is fresh again.
  shot(m, { n }) {
    const c = m.canal;
    if (!c.tito) return n;
    n = worth(m, n);
    c.bank = c.touched = false;
    return n;
  },
  // His show: a bank shot doubles what it flipped, apart.
  counted(m, { who, n }) {
    const c = m.canal;
    if (c.bonus && c.bank) c.bonus[who] += n;
    if (c.ep === "rocco") c.bank = c.touched = false;
  },
  points: (m, i) => score(m, i),
  // Counted as if every flip to come were a bank shot.
  reach: (m) => ({ mult: doubles(m) ? 2 : 1 }),
};
