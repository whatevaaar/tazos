// Encounter (ADR 0005 §3.2, fase M7): one match of a mode, as data, and
// createMatch(), the one way to start it. Pure: no physics, no DOM, so the
// registry (src/modes/index.js) and the build can read every mode's
// encounters without Rapier.
//
// {
//   id,
//   opponent,                 an Opponent (src/match/opponent.js)
//   table: { pile: { from: "borrowed" | "stake", n }, layout },
//   stake,                    null (nothing changes hands) or what each
//                             side puts in; the mode settles it
//   format,                   src/match/format.js: { kind, … }
//   first,                    "toss" | "player" | "rival"
//   modifiers: [],            ids (M8); until then a mode brings its rules
//   theme,                    the mode's theme id, or null
// }
import { draw } from "../rng.js";
import { makeFormat, KINDS, TIEBREAKS, LEFTOVERS } from "./format.js";
import { problems as opponentProblems } from "./opponent.js";

export const FIRST = ["toss", "player", "rival"];
export const PILES = ["borrowed", "stake"];

// A new match. The seed fixes the volado (one draw from the match's box,
// always taken, even when the encounter says who opens) and, through the
// mods' init(m, ctx), everything the mode draws. first: who opens no matter
// what the encounter says (Canal 99's revancha); table: the pile, when the
// caller builds it (a stake). The mods may build it instead (init).
// Returns plain JSON, the same shape a mode always saved.
export function createMatch(
  encounter,
  {
    seed = 0,
    first = null,
    table = null,
    real = false,
    mods = [],
    ...ctx
  } = {},
) {
  const box = { s: seed ^ 0x5bd1e995 },
    coin = draw(box),
    turn =
      first ??
      (encounter.first === "player"
        ? 0
        : encounter.first === "rival"
          ? 1
          : coin < 0.5
            ? 0
            : 1);
  const m = { real, table, won: [[], []], turn, first: turn };
  for (const mod of mods) mod.init?.(m, { encounter, seed, box, ...ctx });
  makeFormat(encounter.format, { mods }).init(m, box);
  return m;
}

// What an encounter is missing or gets wrong, in words; [] when it is
// whole. themes: the mode's theme ids (null: not checked).
export function problems(e, { themes = null } = {}) {
  const out = [],
    f = e?.format;
  if (typeof e?.id !== "string" || !e.id) out.push("id");
  for (const p of opponentProblems(e?.opponent)) out.push("opponent." + p);
  if (!PILES.includes(e?.table?.pile?.from)) out.push("table.pile.from");
  if (!Number.isInteger(e?.table?.pile?.n) || e.table.pile.n < 1)
    out.push("table.pile.n");
  if (!("stake" in (e ?? {}))) out.push("stake");
  if (!KINDS.includes(f?.kind)) out.push("format.kind");
  else if (f.kind !== "street") {
    if (!Number.isInteger(f.side) || f.side < 1) out.push("format.side");
    if (!TIEBREAKS.includes(f.tiebreak)) out.push("format.tiebreak");
    if (typeof f.early !== "boolean") out.push("format.early");
    if (f.kind === "budget" && f.run != null && !(f.run >= 1))
      out.push("format.run");
    if (f.kind === "mangas" && !(f.mangas >= 1)) out.push("format.mangas");
    if (f.leftover !== undefined && !LEFTOVERS.includes(f.leftover))
      out.push("format.leftover");
  }
  if (!FIRST.includes(e?.first)) out.push("first");
  if (!Array.isArray(e?.modifiers)) out.push("modifiers");
  if (themes && e?.theme != null && !themes.includes(e.theme))
    out.push("theme");
  return out;
}
