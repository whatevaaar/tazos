// Profesor Desastre's copies (ADR 0005 §3.4, fases M8c, M8f): the
// duplicator marks a tazo (the top of the pile first); if it is still on
// the table when the round closes, a copy that also counts finds its room
// on the table, three at most. Only on his show (canal.js plan leaves him
// out of Tito's mangas).
//
// The round is the show's clock (m.mods.canal99.turns), which match.js
// counts before this runs: every second change of turn. State in
// m.mods.copies: `copies` (landed) and `spawn` (the copy looking for room).
import { shows, round, room, placed } from "../canal.js";

export const copies = {
  id: "copies",
  init(m) {
    m.mods.copies = { copies: 0, spawn: null };
  },
  // Profesor's first target is the top of the tower: in sight and in reach
  // (fase 65: a random one was often buried in the pile).
  setup(table, { rule }) {
    if (shows[rule]?.copies) table[table.length - 1].mark = true;
  },
  // A change of turn (the clock already moved): a round may close.
  counted(m, { who, uncovered }) {
    if (m.enc === "profesor" && m.turn !== who) round(m, uncovered?.());
  },
  // Every copy still to come.
  reach: (m) => ({
    add: Math.max(0, shows.profesor.copies - m.mods.copies.copies),
  }),
  // Once the format said what comes next: the copy finds its room on the
  // table that plays on.
  onNext(m, next, { at, snap, radius, ring }, emit) {
    const { spawn } = m.mods.copies;
    if (next !== "go" || !spawn) return null;
    const p = room(m, at(), radius(spawn.k), ring);
    m.positions = snap();
    if (p)
      m.positions.push({
        p: { x: p.x, y: 0.091, z: p.z },
        q: { x: 0, y: 0, z: 0, w: 1 },
      });
    placed(m, !!p);
    emit("spawn", { placed: !!p });
    return "rebuild";
  },
  emits: ["spawn"],
};
