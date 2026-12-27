// Ultra Gallo Z's charge (ADR 0005 §3.4, fase M8c): instead of throwing, a
// side stores power, twice at most, and its next shot lets it go: the
// first touch of the pile blows the pieces near it away. On his manga of
// Tito's show every shot goes out charged, with no button.
//
// Every write of m.canal.armed is here (canal.js arm, the blast, and the
// shot that spends it). On Tito's show `armed` is in m.canal from the first
// throw (arm), so the format's shot only rewrites it; the encounter names
// this mod before Rocco's (bank), so on a hit and on a shot it runs first,
// as it always did. Until M8f it writes where canal.js always did:
// m.canal.charge and armed (built by canal.js start on Gallo's show).
import * as tv from "../canal.js";

export const charge = {
  id: "charge",
  // The next shot takes all of it, hit or miss (after the commercials:
  // match.js onThrow; neither reads what the other writes).
  onThrow(m) {
    tv.arm(m);
  },
  // A hit lets the charge go: the engine pushes the pieces.
  onContact(m, ev, emit) {
    if (ev.event !== "hit") return;
    const blast = tv.blast(m);
    if (blast) {
      m.canal.armed = 0;
      emit("charge-blast", blast);
    }
    return blast;
  },
  // Spent with the shot, hit or miss.
  shot(m, { n }) {
    if (m.canal.tito) m.canal.armed = 0;
    return n;
  },
  counted(m) {
    if (m.canal.ep === "gallo") m.canal.armed = 0;
  },
  // The host charges now and then instead of throwing (false: the turn
  // went on it); else the host throws (mods/host.js, after this).
  cpu(m, pts, { count }, emit) {
    if (!tv.wantsCharge(m, count)) return null;
    tv.charge(m);
    emit("act", { name: "charge", who: 1 });
    return false;
  },
  actions: {
    charge: {
      block: (m) => tv.chargeBlock(m),
      apply: (m) => tv.charge(m),
    },
  },
  emits: ["act", "charge-blast"],
};
