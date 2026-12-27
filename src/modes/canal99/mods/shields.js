// Capitán Mandíbula's shields (ADR 0005 §3.4, fases M8a, M8f): the launcher's
// first direct contact in a shot breaks a shield there, and that tazo does
// not score on this shot; it lies face up again, cracked. setup (M8c)
// marks the pile, a fresh one and every refill (canal.js dress), with
// shows.<rule>.shields: Mandíbula's and his manga of Tito's.
//
// State in m.mods.shields: `hit` (the launcher's first contact of this
// shot already happened) and `broke` (the shield it broke). Only on
// Mandíbula's show and Tito's (canal.js struck/spare).
import { shows, struck, spare, draw } from "../canal.js";

export const shields = {
  id: "shields",
  init(m) {
    m.mods.shields = { hit: false, broke: null };
  },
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
