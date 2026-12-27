// Vicky (ADR 0005 §3.4, fase M8b): on the Chicas' show, a side can take
// back its last shot thrown under her, table, score and all, once per
// window of hers. Not on Tito's manga (canal.js plan: she stays home).
// Until M8f her state lives where canal.js kept it: m.canal.undo and used
// (built by canal.js start), and the clock is the turns match.js counts.
import { girl, girlAt, voice, WINDOW } from "../canal.js";

// The table just before a side's shot, to bring back once per window.
// Only a shot thrown under her: any other shot clears that side's copy.
export function keep(m) {
  const c = m.canal;
  if (c.ep !== "chicas") return;
  const { undo, ...rest } = c;
  undo[m.turn] =
    girl(m) === 1 ? JSON.parse(JSON.stringify({ ...m, canal: rest })) : null;
}
// The side's last shot was thrown under Vicky and it has not used her in
// that window. The window is the shot's, not the clock's: the second side's
// miss hands the turn to Nina, and it may still be taken back.
export function canRewind(m, who) {
  const c = m.canal,
    turns = c.undo?.[who]?.canal.turns;
  return (
    c.ep === "chicas" &&
    turns != null &&
    girlAt(turns) === 1 &&
    c.used[who] !== Math.floor(turns / WINDOW)
  );
}
// Undo a side's last shot entirely: table, score, turn and shot count.
export function rewind(m, who) {
  const c = m.canal,
    snap = c.undo[who],
    win = Math.floor(snap.canal.turns / WINDOW),
    used = [...c.used];
  for (const k of Object.keys(m)) delete m[k];
  Object.assign(m, snap);
  used[who] = win;
  m.canal.used = used;
  m.canal.undo = [null, null];
}

const can = (m, who) => m.turn !== who && canRewind(m, who);

export const vicky = {
  id: "vicky",
  onTurn: (m) => keep(m),
  // When the side that just threw can take its shot back.
  offers: (m, who) => (can(m, who) ? ["vicky"] : []),
  // While she rules nothing is settled early; a shot thrown under her can
  // still be taken back after she hands over.
  holdsOpen(m) {
    const c = m.canal;
    return girl(m) === 1 || (c.runner != null && canRewind(m, c.runner));
  },
  actions: {
    // The side `who` takes its last shot back, table and all.
    vicky: {
      block: (m, who) => (can(m, who) ? null : "Vicky no está"),
      apply(m, who, emit) {
        rewind(m, who);
        emit("rewind", { by: "vicky", who });
        return "rebuild";
      },
    },
  },
  // Vicky speaks in her own voice while she rules (M8e).
  lines: (m, event, r) => voice(m, 1, event, r),
  emits: ["rewind"],
};
