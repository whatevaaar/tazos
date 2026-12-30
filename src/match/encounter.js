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
//   modifiers: [],            references to the mode's modifiers, by id or
//                             { id, ...opts } (src/match/modifiers.js, M8a)
//   theme,                    the mode's theme id, or null
// }
import { draw } from "../rng.js";
import { makeFormat, KINDS, TIEBREAKS, LEFTOVERS } from "./format.js";
import { problems as opponentProblems } from "./opponent.js";
import { stack, parse } from "./modifiers.js";

/** @import { Encounter, Match, Modifier, ModifierEntry, ModifierRef, Side, Tazo } from "../contratos.d.ts" */
/**
 * Lo que no esté aquí (`ctx`) llega tal cual al init de los modificadores.
 * @typedef {{
 *   seed?: number,
 *   first?: Side | null,
 *   table?: Tazo[] | null,
 *   stake?: { player?: Tazo[], rival?: Tazo[] } | null,
 *   real?: boolean,
 *   mods?: Modifier[],
 *   registry?: Record<string, ModifierEntry>,
 *   extraMods?: ModifierRef[],
 *   [ctx: string]: any,
 * }} MatchOptions
 */

export const FIRST = ["toss", "player", "rival"];
export const PILES = ["borrowed", "stake"];

// A new match. The seed fixes the volado (one draw from the match's box,
// always taken, even when the encounter says who opens) and, through the
// mods' init(m, ctx), everything the mode draws.
//   first      who opens no matter what the encounter says (the revancha)
//   table      the pile, when the caller lays it out itself
//   stake      { player: [tazos], rival: [tazos] }, what each side puts in
//              (M8a). On a pile from "stake" with no table, the table is
//              the two one and one (as rules.js round), each piece a copy
//              that says whose it is (owner 0 | 1: the format's hands). The
//              mode picks the pieces and settles the result
//   mods       the mode's own adapter (its rules), run first
//   registry   the mode's modifiers by id (mode.modifiers)
//   extraMods  references the run injects, after encounter.modifiers
// Every init runs in that order (stack, src/match/modifiers.js); a mod may
// build the pile instead (Canal 99). Neither stake nor extraMods is written
// in m: the mode gives them again when the match is reopened (play(m) in
// src/modes/index.js). Returns plain JSON, the same shape a mode always
// saved.
/** @type {(encounter: Encounter, options?: MatchOptions) => Match} */
export function createMatch(
  encounter,
  {
    seed = 0,
    first = null,
    table = null,
    stake = null,
    real = false,
    mods = [],
    registry = {},
    extraMods = [],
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
  if (!table && stake && encounter.table?.pile?.from === "stake")
    table = staked(stake);
  const all = stack(encounter, { registry, rules: mods, extraMods }),
    m = { real, table, won: [[], []], turn, first: turn };
  for (const mod of all) mod.init?.(m, { encounter, seed, box, ...ctx });
  makeFormat(encounter.format, { mods: all }).init(m, box);
  return m;
}

// The table of a stake: yours and the rival's one and one, as the street
// lays them (rules.js round), each a copy that says whose it is.
function staked({ player = [], rival = [] }) {
  const sides = [player, rival].map((s, owner) =>
    s.map((d) => ({ ...d, owner })),
  );
  return Array.from(
    { length: Math.max(player.length, rival.length) },
    (_, i) => [sides[0][i], sides[1][i]],
  )
    .flat()
    .filter(Boolean);
}

// What an encounter is missing or gets wrong, in words; [] when it is
// whole. themes: the mode's theme ids; modifiers: the mode's registry
// (null: neither is checked).
export function problems(e, { themes = null, modifiers = null } = {}) {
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
  else if (modifiers)
    for (const r of e.modifiers) {
      const { id } = parse(r);
      if (!Object.hasOwn(modifiers, id ?? "")) out.push("modifiers." + id);
    }
  if (themes && e?.theme != null && !themes.includes(e.theme))
    out.push("theme");
  return out;
}
