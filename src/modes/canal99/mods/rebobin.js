// Videoclub Rebobín (ADR 0005 §3.4, fase M8d), a commercial: a miss of
// yours is rewound, table and count, and you throw again. An extraMod that
// waits for m.canal.ad to be its own (see dinamita.js); never on the
// Chicas' show (Vicky already rewinds: canal.js fits).
//
// The tape is the table before the shake (onAim), before Tito hears your
// throw (match.js onThrow), as it always was. Until M8f it writes
// m.canal.rec and ad.
import { tape, canRewindAd, rewindAd } from "../canal.js";

export const rebobin = {
  id: "rebobin",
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
