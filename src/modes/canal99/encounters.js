// Canal 99's encounters (ADR 0005 §3.2, fase M7): each show of `shows` as
// an Encounter, and episode(), the show on now as a match. The rules of a
// show still run in one piece (match.js, by the hooks of canal.js) and
// write in m.canal: M8 splits them into the modifiers listed here.
import { createMatch } from "../../match/encounter.js";
import { shows, opponent, hooks, plan, seedOf, PLAY, BOSS } from "./canal.js";
import { tema } from "./cortinillas.js";

const encounter = (ep) => ({
  id: ep,
  opponent: opponent(ep),
  // A borrowed pile, seeded (pile, dress): nothing on it is anyone's.
  table: {
    pile: { from: "borrowed", n: shows[ep].discs },
    layout: ep === "mugre" ? "towers" : "tower",
  },
  stake: null,
  format: ep === "tito" ? BOSS : PLAY,
  // Tito always lets you open; the rest is a volado.
  first: ep === "tito" ? "player" : "toss",
  modifiers: [],
  // Its cortinilla (cortinillas.js temas); Tito has his own show.
  theme: tema(ep) ? ep : null,
});

export const encounters = Object.fromEntries(
  Object.keys(shows).map((ep) => [ep, encounter(ep)]),
);

// The episode on now, as a match. A revancha has its own pile and its own
// host draws (fase 73), and you open it; Tito reviews the Saturday (plan;
// a revancha draws a new review, fase 71).
export function episode(t) {
  const ep = t.eps[t.at];
  return createMatch(encounters[ep], {
    seed: seedOf(t),
    first: t.again === t.at ? 0 : null,
    mods: [hooks],
    tour: t.id,
    review: ep === "tito" ? plan(t) : null,
  });
}
