// Profesor Desastre's copies (ADR 0005 §3.4, fase M8c): the duplicator
// marks a tazo (the top of the pile first); if it is still on the table
// when the round closes, a copy that also counts finds its room on the
// table, three at most. Only on his show (canal.js plan leaves him out of
// Tito's mangas).
//
// The round is the show's clock (m.canal.turns), which match.js counts
// before this runs: every second change of turn. Until M8f it writes where
// canal.js always did: d.mark and the copies on the pile, m.canal.copies
// and spawn (turns and copies built by canal.js start).
import { shows, round, room, placed } from "../canal.js";

export const copies = {
  id: "copies",
  // Profesor's first target is the top of the tower: in sight and in reach
  // (fase 65: a random one was often buried in the pile).
  setup(table, { rule }) {
    if (shows[rule]?.copies) table[table.length - 1].mark = true;
  },
  // A change of turn (the clock already moved): a round may close.
  counted(m, { who, uncovered }) {
    if (m.canal.ep === "profesor" && m.turn !== who) round(m, uncovered?.());
  },
  // Every copy still to come.
  reach(m) {
    const c = m.canal;
    return {
      add: c.copies != null ? Math.max(0, shows.profesor.copies - c.copies) : 0,
    };
  },
  // Once the format said what comes next: the copy finds its room on the
  // table that plays on.
  onNext(m, next, { at, snap, radius, ring }, emit) {
    if (next !== "go" || !m.canal.spawn) return null;
    const p = room(m, at(), radius(m.canal.spawn.k), ring);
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
