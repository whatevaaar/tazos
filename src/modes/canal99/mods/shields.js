// Capitán Mandíbula's shields (ADR 0005 §3.4, fase M8a): the launcher's
// first direct contact in a shot breaks a shield there, and that tazo does
// not score on this shot; it lies face up again, cracked. setup (M8c)
// marks the pile, a fresh one and every refill (canal.js dress), with
// shows.<rule>.shields: Mandíbula's and his manga of Tito's.
//
// Until M8f it writes where canal.js always did: m.canal.hit and
// m.canal.broke (struck/spare). Those two are written on every show, not
// only where there are shields, and the golden hashes m whole: so every
// Canal 99 show carries this modifier until M8f moves its state to
// m.mods.shields and leaves it on Mandíbula and Tito.
import { shows, struck, spare, draw } from "../canal.js";

export const shields = {
  id: "shields",
  // n tazos with steel, drawn from the pile's own box (seeded: a refill
  // gets the same ones).
  setup(table, { seed, rule }) {
    const box = { s: seed ^ 0x2545f491 },
      idx = [...table.keys()];
    for (let k = 0; k < (shows[rule]?.shields ?? 0); k++)
      table[idx.splice(Math.floor(draw(box) * idx.length), 1)[0]].shield = true;
  },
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
