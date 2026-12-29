// Canal 99 on the headless engine (src/match/engine.js, fase M4): the rules
// of canal.js not yet split into modifiers, as the engine's hooks, in one
// object and in the order the copy in tools/campaign.js called them. It
// runs before the modifiers (src/match/modifiers.js stack): its init marks
// the match (m.mode, m.enc) and builds the show's own state,
// m.mods.canal99. M8a took the shields and Pegatodo out (mods/), M8b
// Rocco's bank shot, Itzel's gravity, Nina's magnet and Vicky, M8c Mugre's
// towers, Profesor's copies, Gallo's charge and the host's throw, M8d
// the commercials (extraMods), M8e Tito; M8f gave each its own state
// (m.mods[id]) and the format its counters (m.fmt). The format
// (src/match/format.js, M7) counts the shots and closes the show; what it
// asks of the show is in the mods, and here the show's clock (counted).
// No physics here: the registry imports this file (M7).
import * as tv from "./canal.js";

export const canal99 = {
  id: "canal99",
  // The show's pile and its state (createMatch): canal.js start, which
  // dresses the pile with the mods' setup.
  init: tv.start,
  // The show's clock: every change of turn, on the shows that keep one
  // (m.mods.canal99.turns: the Chicas' and Profesor's). It runs before every mod
  // (the rules go first), so the girl on now (mods/gravity, magnet, vicky)
  // and Profesor's round (mods/copies) read it already moved.
  counted(m, { who }) {
    const c = tv.own(m);
    if (c.turns != null && m.turn !== who) c.turns++;
  },
  // The commercial on the air goes with your throw (Dinamita and Rayos X
  // are spent on it after this: mods/dinamita.js, rayos.js; Gallo's charge
  // goes into it: mods/charge.js; Tito hears what you meant: mods/tito.js).
  onThrow(m, who) {
    if (who !== 0) return { blast: false, sponsor: null, spent: null };
    return { blast: false, sponsor: tv.boost(m), spent: null };
  },
  // The host's own launcher (Tito's is metal); yours is the plain one.
  launcher: (m, who) => (who ? tv.host(m).launcher.k : 0),
  refill: (m) => tv.refill(m),
  actions: {
    // The commercial in the schedule's slot (t: the tour).
    ad: {
      block: (m, t) => (t?.ad ? tv.adBlock(m, t) : "Sin comercial"),
      apply: (m, t) => tv.useAd(m, t),
    },
    // Quitárselo antes de tirar: vuelve a su lugar, entero.
    quita: {
      block: (m, t) =>
        m.turn || !tv.own(m).ad || t?.ad ? "No hay qué quitar" : null,
      apply(m, t) {
        t.ad = tv.own(m).ad;
        tv.own(m).ad = null;
      },
    },
  },
  // What the presentation can listen to, beyond the engine's events.
  emits: ["act"],
};
