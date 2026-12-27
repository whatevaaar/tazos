// Canal 99's encounters (ADR 0005 §3.2, fase M7): each show of `shows` as
// an Encounter, and episode(), the show on now as a match. Most rules of a
// show still run in one piece (match.js, by the hooks of canal.js) and
// write in m.canal; the ones already split are modifiers (mods/, M8a),
// named here by id.
import { createMatch } from "../../match/encounter.js";
import {
  shows,
  opponent,
  hooks,
  plan,
  seedOf,
  fits,
  PLAY,
  BOSS,
} from "./canal.js";
import { themes } from "./themes.js";
import { modifiers, COMMERCIALS } from "./mods/index.js";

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
  // Every show, not only Mandíbula's: see mods/shields.js (until M8f).
  modifiers: ["shields"],
  // Its theme (themes.js): floor, cortinilla and cut. Tito's is only his
  // floor; his cortinilla is the live show.
  theme: Object.hasOwn(themes, ep) ? ep : null,
});

export const encounters = Object.fromEntries(
  Object.keys(shows).map((ep) => [ep, encounter(ep)]),
);

// What the run injects into a show (extraMods, §3.6): every commercial
// that can go on the air in it. The slot (tour.ad) is used on any turn and
// a match saved after that no longer has it in the tour, so a show carries
// every commercial that fits it; each one waits for m.canal.ad to be its
// own. Same list at createMatch and when the match is reopened (play(m)).
export const commercials = (ep) => COMMERCIALS.filter((ad) => fits(ad, ep));

// The episode on now, as a match. A revancha has its own pile and its own
// host draws (fase 73), and you open it; Tito reviews the Saturday (plan;
// a revancha draws a new review, fase 71).
export function episode(t) {
  const ep = t.eps[t.at];
  return createMatch(encounters[ep], {
    seed: seedOf(t),
    first: t.again === t.at ? 0 : null,
    mods: [hooks],
    registry: modifiers,
    extraMods: commercials(ep),
    tour: t.id,
    review: ep === "tito" ? plan(t) : null,
  });
}
