// Ultra Gallo Z's charge (ADR 0005 §3.4, fases M8c, M8f): instead of
// throwing, a side stores power, twice at most, and its next shot lets it
// go: the first touch of the pile blows the pieces near it away. On his
// manga of Tito's show every shot goes out charged, with no button.
//
// State in m.mods.charge: `charge` (what each side stores) and `armed` (the
// level going out with this shot). Every write of armed is here (canal.js
// arm, the blast, and the shot that spends it). On Tito's show it goes
// before Rocco's bank shot (encounters.js), as it always ran.
import * as tv from "../canal.js";

export const charge = {
  id: "charge",
  init(m) {
    m.mods.charge = { charge: [0, 0], armed: 0 };
  },
  // The next shot takes all of it, hit or miss (after the commercial on
  // the air: match.js onThrow; neither reads what the other writes).
  onThrow(m) {
    tv.arm(m);
  },
  // A hit lets the charge go: the engine pushes the pieces.
  onContact(m, ev, emit) {
    if (ev.event !== "hit") return;
    const blast = tv.blast(m);
    if (blast) {
      m.mods.charge.armed = 0;
      emit("charge-blast", blast);
    }
    return blast;
  },
  // Spent with the shot, hit or miss.
  shot(m, { n }) {
    if (m.enc === "tito") m.mods.charge.armed = 0;
    return n;
  },
  counted(m) {
    if (m.enc === "gallo") m.mods.charge.armed = 0;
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
