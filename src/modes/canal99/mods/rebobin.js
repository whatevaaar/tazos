// Videoclub Rebobín (ADR 0005 §3.4, fase M8d), a commercial: a miss of
// yours is rewound, table and count, and you throw again. An extraMod that
// waits for the one on the air to be it (see dinamita.js); never on the
// Chicas' show (Vicky already rewinds: canal.js fits).
//
// The tape is the table before the shake (onAim), before Tito hears your
// throw (mods/tito.js onThrow), as it always was. State in
// m.mods.rebobin: `rec`, the tape (canal.js tape).
import { tape, canRewindAd, rewindAd } from "../canal.js";

export const rebobin = {
  id: "rebobin",
  init(m) {
    m.mods.rebobin = { rec: null };
  },
  onAim: (m) => tape(m),
  // After take(), before the format counts the shot. "rebuild": the table
  // was rewritten.
  onResolve(m, { who, n }, emit) {
    if (!canRewindAd(m, who, n)) return null;
    rewindAd(m);
    emit("rewind", { by: "rebobin", who });
    return "rebuild";
  },
  emits: ["rewind"],
};
