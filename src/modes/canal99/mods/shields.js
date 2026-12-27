// Capitán Mandíbula's shields (ADR 0005 §3.4, fase M8a): the launcher's
// first direct contact in a shot breaks a shield there, and that tazo does
// not score on this shot; it lies face up again, cracked. The pile is still
// marked by canal.js dress() (shows.<ep>.shields), on a fresh pile and on a
// refill: `setup` waits for the split of dress (towers and the Profesor's
// mark come with M8c).
//
// Until M8f it writes where canal.js always did: m.canal.hit and
// m.canal.broke (struck/spare). Those two are written on every show, not
// only where there are shields, and the golden hashes m whole: so every
// Canal 99 show carries this modifier until M8f moves its state to
// m.mods.shields and leaves it on Mandíbula and Tito.
import { struck, spare } from "../canal.js";

export const shields = {
  id: "shields",
  onContact(m, ev) {
    if (ev.event === "strike") struck(m, ev.i);
  },
  // After the shot: the shield broken on it keeps its tazo.
  onSettle(m, ids, who, emit) {
    const kept = spare(m, ids);
    if (kept.back == null) return { ids: kept.ids, back: [] };
    emit("shield", { i: kept.back });
    return { ids: kept.ids, back: [kept.back] };
  },
  emits: ["shield"],
};
