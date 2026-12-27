// Vicky (ADR 0005 §3.4, fases M8b, M8f): on the Chicas' show, a side can take
// back its last shot thrown under her, table, score and all, once per
// window of hers. Not on Tito's manga (canal.js plan: she stays home).
// State in m.mods.vicky: `undo` (each side's last shot under her) and
// `used` (the window each side spent her in); the clock is the turns
// match.js counts (m.mods.canal99.turns).
import { girl, girlAt, voice, WINDOW } from "../canal.js";
import { snapshot, restore } from "../tape.js";

// The table just before a side's shot, to bring back once per window.
// Only a shot thrown under her: any other shot clears that side's copy.
export function keep(m) {
  if (m.enc !== "chicas") return;
  m.mods.vicky.undo[m.turn] = girl(m) === 1 ? snapshot(m) : null;
}
// The side's last shot was thrown under Vicky and it has not used her in
// that window. The window is the shot's, not the clock's: the second side's
// miss hands the turn to Nina, and it may still be taken back.
export function canRewind(m, who) {
  const c = m.mods.vicky,
    turns = c?.undo[who]?.mods.canal99.turns;
  return (
    m.enc === "chicas" &&
    turns != null &&
    girlAt(turns) === 1 &&
    c.used[who] !== Math.floor(turns / WINDOW)
  );
}
// Undo a side's last shot entirely: table, score, turn and shot count.
export function rewind(m, who) {
  const c = m.mods.vicky,
    snap = c.undo[who],
    win = Math.floor(snap.mods.canal99.turns / WINDOW),
    used = [...c.used];
  restore(m, snap);
  used[who] = win;
  m.mods.vicky = { used, undo: [null, null] };
}

const can = (m, who) => m.turn !== who && canRewind(m, who);

export const vicky = {
  id: "vicky",
  init(m) {
    m.mods.vicky = { used: [-1, -1], undo: [null, null] };
  },
  onTurn: (m) => keep(m),
  // When the side that just threw can take its shot back.
  offers: (m, who) => (can(m, who) ? ["vicky"] : []),
  // While she rules nothing is settled early; a shot thrown under her can
  // still be taken back after she hands over.
  holdsOpen(m) {
    const { runner } = m.fmt;
    return girl(m) === 1 || (runner != null && canRewind(m, runner));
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
