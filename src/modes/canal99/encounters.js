// Canal 99's encounters (ADR 0005 §3.2, fase M7): each show of `shows` as
// an Encounter, and episode(), the show on now as a match. Most rules of a
// show still run in one piece (match.js, on canal.js) and write in
// m.canal; the ones already split are modifiers (mods/, M8a–b), named here
// by id.
import { createMatch } from "../../match/encounter.js";
import { stack } from "../../match/modifiers.js";
import {
  shows,
  opponent,
  plan,
  seedOf,
  fits,
  install,
  PLAY,
  BOSS,
} from "./canal.js";
import { themes } from "./themes.js";
import { canal99 } from "./match.js";
import { modifiers, COMMERCIALS } from "./mods/index.js";

// The modifiers of a show, between the shields (first, on every show: see
// mods/shields.js) and the host's throw (last, on every show: mods/host.js):
// Mugre's towers, the Chicas' three, Rocco's bank shot, Profesor's copies,
// Gallo's charge, and on Tito's every rule his mangas may draw (plan). Each
// checks the rule on the table (canal.js rule), so on Tito's show it plays
// only on its manga. On Tito's, the charge goes before the bank shot: on a
// hit and on a shot they run in the order they always did.
const own = {
  mugre: ["towers"],
  chicas: ["gravity", "magnet", "vicky"],
  rocco: ["bank"],
  profesor: ["copies"],
  gallo: ["charge"],
  tito: ["towers", "charge", "bank", "gravity", "magnet", "tito"],
};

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
  modifiers: ["shields", ...(own[ep] ?? []), "host"],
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

// Every mod of a show's match, in the engine's order (§3.4): the rules
// (match.js), the encounter's modifiers and the commercials. The same as
// play(m) in src/modes/index.js; canal.js counts and dresses the pile with
// it (install).
export const mods = (ep) =>
  stack(encounters[ep], {
    registry: modifiers,
    rules: [canal99],
    extraMods: commercials(ep),
  });
install(mods);

// The episode on now, as a match. A revancha has its own pile and its own
// host draws (fase 73), and you open it; Tito reviews the Saturday (plan;
// a revancha draws a new review, fase 71).
export function episode(t) {
  const ep = t.eps[t.at];
  return createMatch(encounters[ep], {
    seed: seedOf(t),
    first: t.again === t.at ? 0 : null,
    mods: [canal99],
    registry: modifiers,
    extraMods: commercials(ep),
    tour: t.id,
    review: ep === "tito" ? plan(t) : null,
  });
}
