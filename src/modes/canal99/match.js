// Canal 99 on the headless engine (src/match/engine.js, fase M4): the rules
// of canal.js not yet split into modifiers, as the engine's hooks, in one
// object and in the order the copy in tools/campaign.js called them. It
// runs before the modifiers (src/match/modifiers.js stack): its init
// builds m.canal. M8a took the shields and Pegatodo out (mods/), M8b
// Rocco's bank shot, Itzel's gravity, Nina's magnet and Vicky, M8c Mugre's
// towers, Profesor's copies, Gallo's charge and the host's throw; M8d–e
// take out the commercials and Tito. Until M8f they all read and write
// m.canal, as today. The format (src/match/format.js, M7) counts the shots
// and closes the show; what it asks of the show is in the mods, and here
// Relámpago (house) and the show's clock (counted).
// No physics here: the registry imports this file (M7).
import * as tv from "./canal.js";

export const canal99 = {
  id: "canal99",
  // The show's pile and m.canal (createMatch): canal.js start, which
  // dresses the pile with the mods' setup.
  init: tv.start,
  // Refresco Relámpago (fase 64): your next turn is on the house, its first
  // shot spends nothing, hit or miss. On a free shot it waits for the next
  // turn of yours, where it can make a difference.
  house(m, { who, emit }) {
    const c = m.canal;
    c.gift = !c.free && who === 0 && tv.boost(m) === "refresco";
    if (c.gift) {
      c.ad = null;
      emit?.("gift", { who });
    }
    return c.gift;
  },
  // The show's clock: every change of turn, on the shows that keep one
  // (m.canal.turns: the Chicas' and Profesor's). It runs before every mod
  // (the rules go first), so the girl on now (mods/gravity, magnet, vicky)
  // and Profesor's round (mods/copies) read it already moved.
  counted(m, { who }) {
    const c = m.canal;
    if (c.turns != null && m.turn !== who) c.turns++;
  },
  // Rebobín tapes your table; Tito hears what you meant.
  onAim(m, intent, who) {
    tv.tape(m);
    if (who === 0)
      tv.remember(
        m,
        intent.x,
        intent.z,
        intent.p,
        intent.angle ?? 0,
        intent.tilt,
        intent.yaw ?? 0,
        intent.side ?? 0,
      );
  },
  // Rayos X takes the shake out of your hand.
  steady: (m, who) => who === 0 && tv.boost(m) === "rayos",
  // Dinamita and Rayos X are spent on your throw (Gallo's charge goes into
  // it after this: mods/charge.js).
  onThrow(m, who) {
    const sponsor = who === 0 ? tv.boost(m) : null;
    const spent = who === 0 ? tv.thrown(m) : null;
    return { blast: sponsor === "dinamita", sponsor, spent };
  },
  // The host's own launcher (Tito's is metal); yours is the plain one.
  launcher: (m, who) => (who ? tv.host(m).launcher.k : 0),
  // After take(), before the format counts the shot: Rebobín takes a miss
  // of yours back. "rebuild": the table was rewritten.
  onResolve(m, { who, n }, emit) {
    if (!tv.canRewindAd(m, who, n)) return null;
    tv.rewindAd(m);
    emit("rewind", { by: "rebobin", who });
    return "rebuild";
  },
  refill: (m) => tv.refill(m),
  actions: {
    // The commercial in the schedule's slot (t: the tour).
    ad: {
      block: (m, t) => (t?.ad ? tv.adBlock(m, t) : "Sin comercial"),
      apply: (m, t) => tv.useAd(m, t),
    },
  },
  // What the presentation can listen to, beyond the engine's events.
  emits: ["act", "rewind", "gift"],
};
