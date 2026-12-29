// Format (ADR 0005 §3.3, fase M7): how a match counts its shots and when it
// closes. Three kinds, the ones that exist, with one interface:
//
//   street  play until the table is empty (rules.js: take, DRY, stranded)
//   budget  `side` turns a side; a flip earns a free shot, at most `run` in
//           a row; the side that can no longer be caught wins early
//           (`early`); a tie goes to `tiebreak` (Canal 99's shows)
//   mangas  best of `mangas`, `side` shots a side each, one and one, a pile
//           that refills (Tito)
//
// makeFormat(f, { mods, pile }) binds a config (encounter.format) to the
// match's mods, which add what only a mode knows (hooks below). Every
// method reads and writes `m` only; draws come from the match's box.
//
// Config (encounter.format):
//   { kind: "street" }
//   { kind: "budget", side, run, tiebreak, early, leftover? }
//   { kind: "mangas", mangas, side, tiebreak, early }
// tiebreak: "duel"  one shot a side on a fresh identical pile (the mods'
//                   refill) until someone flips more; the player opens
//           "sudden" the same, on the table as it stands; an empty table
//                   with the score still tied is a draw
// leftover: who owns what is still on the table when the shots run out,
//           in result().hands: "owner" (back to its owner), "winner" or
//           null (nobody). Pieces say whose they are with `owner` (0 | 1).
//
// Hooks the formats call, all optional. The mods run in order (see
// src/match/modifiers.js); how their answers combine depends on the hook,
// so a rule can move out of one mod into its own without changing what
// the others say (M8a):
//   shot(m, { who, n })            → n     what the shot is worth (Tito);
//                                          chained, each gets the last n
//   house(m, { who, free, emit })  → bool  this turn spends nothing; all
//                                          run, any true wins
//   counted(m, { who, n, uncovered, emit })  the mode's own book-keeping
//                                          once the shot is counted; all run
//   points(m, i)                   → score (default: tazos won); the first
//                                          answer that is not null wins
//   reach(m, i)                    → { add, mult }: copies to come, ×2;
//                                          adds summed, mults multiplied
//   holdsOpen(m)                   → bool  nothing closes early meanwhile;
//                                          any one
// Inside after(), always shot → house → counted (M7).
//
// State (M8f, ADR 0005 §3.10): the counters live in m.fmt (box, shots,
// free, run, runner, capped, duel, tied, tb, early, winner, and the mangas'
// series), which init() creates; the match's box (the volado already
// drawn) goes in it.
//
// Events (ctx.emit): "opening" (street and budget: the first shot flipped
// and passed the turn, { who }), "round-end" (budget: one turn of each side, or a
// tiebreak pair; mangas: a manga closes, { manga, winner }) and "early"
// ({ lead }: closed before its last shot).
import { stranded } from "./rules.js";
import { draw } from "../rng.js";

/** @import { AfterContext, BudgetConfig, Counters, Format, FormatConfig, Hands, MangasConfig, Match, Modifier, Next, Result, Side, Tally, Tazo } from "../contratos.d.ts" */
/** @typedef {NonNullable<AfterContext["emit"]>} FormatEmit */
/** @typedef {{ mods?: Modifier[], pile?: number }} Options */
/** @typedef {(m: Match, winner: Side, emit?: FormatEmit) => Next} Decide */

export const KINDS = ["street", "budget", "mangas"];
export const TIEBREAKS = ["duel", "sudden"];
export const LEFTOVERS = ["owner", "winner", null];

// The first shot of a match never repeats (ADR 0009): whoever opens throws
// once and the turn passes, flip or not. `m.opening` says that shot is still
// to come; whoever starts a match that knows repeating sets it (rules.js
// round, init below), and a match saved before the rule has none and plays
// on as it began. A shot taken back (Vicky, Rebobín) brings it back with the
// rest of the match; a charge is not a shot and leaves it there.
// True for that first shot; "opening" is emitted when the turn it had earned
// was passed.
/** @type {(m: Match, shot: { who: Side, emit?: FormatEmit }) => boolean} */
export function opened(m, { who, emit }) {
  if (!m.opening) return false;
  delete m.opening;
  if (m.turn !== who) return true;
  m.turn = 1 - who;
  emit?.("opening", { who });
  return true;
}
// The same words wherever a mode explains how it is played, and when it
// happens.
export const REPEAT =
  "Si volteas, repites, menos en el primer tiro de la partida.";
export const NO_REPEAT = "El primer tiro no repite";

// Where the format keeps its counters (see State above).
/** @type {(m: Match) => Counters} */
export const slot = (m) => m.fmt;
/** @type {FormatEmit} */
const none = () => {};

// name: a hook's; what it answers depends on the hook.
/** @param {any[]} mods */
function hooks(mods) {
  const first = (name, ...args) => {
    for (const x of mods) {
      const v = x[name]?.(...args);
      if (v != null) return v;
    }
    return null;
  };
  return {
    first,
    each: (name, ...args) => mods.forEach((x) => x[name]?.(...args)),
    some: (name, ...args) => mods.some((x) => x[name]?.(...args)),
    // Every mod runs (house has effects: Relámpago spends itself); any true.
    any(name, ...args) {
      let out = false;
      for (const x of mods) out = x[name]?.(...args) === true || out;
      return out;
    },
    // Each mod gets what the last one made of n.
    chain: (name, m, ctx) =>
      mods.reduce((n, x) => x[name]?.(m, { ...ctx, n }) ?? n, ctx.n),
    // What every mod adds to a side's reach, and by how much it multiplies.
    gather(name, m, i) {
      let add = 0,
        mult = 1;
      for (const x of mods) {
        const r = x[name]?.(m, i);
        add += r?.add ?? 0;
        mult *= r?.mult ?? 1;
      }
      return { add, mult };
    },
  };
}

// Who owns what at the end, from the player's side: what she keeps, what
// she takes from the rival and what she lost to it. Only pieces with an
// `owner` count (a borrowed pile has none).
/** @type {(m: Match, leftover: string | null, winner: Side | null) => Hands} */
function hands(m, leftover, winner) {
  const mine = (/** @type {Tazo} */ d) => d.owner === 0,
    theirs = (/** @type {Tazo} */ d) => d.owner === 1,
    to = (/** @type {Tazo} */ d) =>
      leftover === "owner" ? d.owner : leftover === "winner" ? winner : null;
  return {
    kept: [
      ...m.won[0].filter(mine),
      ...m.table.filter((d) => to(d) === 0 && mine(d)),
    ],
    gained: [
      ...m.won[0].filter(theirs),
      ...m.table.filter((d) => to(d) === 0 && theirs(d)),
    ],
    lost: [
      ...m.won[1].filter(mine),
      ...m.table.filter((d) => mine(d) && to(d) !== 0),
    ],
  };
}

// The tiebreak both counted formats share: one shot a side, the player
// first, until a pair is not even. `tb` keeps its tally apart (budget).
/** @typedef {{ decide: Decide, tb: boolean, emit: FormatEmit }} DuelOptions */
/** @type {(m: Match, c: Counters, who: Side, n: number, f: { tiebreak: string }, options: DuelOptions) => Next} */
function duel(m, c, who, n, f, { decide, tb, emit }) {
  c.duel.got[who] = n;
  if (tb) (c.tb ??= [0, 0])[who] += n;
  m.turn = 1 - who;
  const [a, b] = c.duel.got;
  if (a == null || b == null)
    return f.tiebreak === "sudden" ? again(m, c) : "refill";
  emit("round-end", { tiebreak: true, got: [a, b] });
  if (a !== b) {
    c.duel = null;
    return decide(m, a > b ? 0 : 1, emit);
  }
  // Still tied: another pair, you first.
  c.duel.got = [null, null];
  m.turn = 0;
  return f.tiebreak === "sudden" ? again(m, c) : "refill";
}
/** @type {(c: Counters, i: Side) => { left: number, of: number }} */
const single = (c, i) => ({ left: c.duel.got[i] == null ? 1 : 0, of: 1 });
// Sudden death plays on the table as it stands; with nothing left on it,
// nobody can break the tie.
/** @type {(m: Match, c: Counters) => Next} */
function again(m, c) {
  if (m.table.length) return "go";
  c.duel = null;
  c.draw = true;
  return "end";
}

/** @returns {Format} */
function street() {
  /** @type {Format["points"]} */
  const points = (m, i) => m.won[i].length;
  /** @type {Format["tally"]} */
  const tally = (m) => ({
    score: [points(m, 0), points(m, 1)],
    tb: null,
    mangas: false,
  });
  return {
    kind: "street",
    init(m) {
      m.opening = true;
    },
    // The table empties, or its last tazo nobody can flip goes home.
    after(m, who, n, ctx = {}) {
      opened(m, { who, emit: ctx.emit });
      return !m.table.length || stranded(m) ? "end" : "go";
    },
    throws: () => Infinity,
    reach: (m) => m.table.length,
    points,
    settled: () => null,
    over: (m) => !m.table.length,
    tally,
    result(m) {
      const [a, b] = tally(m).score;
      return { winner: a === b ? null : a > b ? 0 : 1, ...tally(m) };
    },
    hud: (m) => ({
      count: "EN LA MESA " + m.table.length,
      score: tally(m).score,
      over: !m.table.length,
      duel: false,
    }),
  };
}

/** @type {(f: BudgetConfig, options?: Options) => Format} */
function budget(f, { mods = [] } = {}) {
  const { first, each, some, any, chain, gather } = hooks(mods),
    SIDE = f.side,
    RUN = f.run ?? 1;
  // Turns spent by each side. Saves from before fase 62 kept one shared
  // count.
  /** @param {Match} m */
  function spent(m) {
    const c = slot(m);
    if (!Array.isArray(c.shots)) {
      const n = c.shots ?? 0,
        a = m.first ?? 0;
      c.shots = [0, 0];
      c.shots[a] = Math.min(SIDE, Math.ceil(n / 2));
      c.shots[1 - a] = Math.min(SIDE, Math.floor(n / 2));
    }
    return c.shots;
  }
  // Turns a side still has, not counting a free shot it is on.
  /** @type {Format["throws"]} */
  const left = (m, i) => SIDE - spent(m)[i];
  // Which turn of SIDE the side to throw is on, whether this shot is a
  // free one earned by a flip, and which of the RUN - 1 free ones it is.
  /** @param {Match} m */
  function turnOf(m) {
    const c = slot(m),
      free = !!c.free;
    return {
      // Fase 67: a flip on a turn on the house spent nothing, so its free
      // shot read «TIRO 0/6»; it is still your first turn.
      n: Math.max(1, Math.min(SIDE, spent(m)[m.turn] + (free ? 0 : 1))),
      free,
      extra: free ? Math.min(RUN - 1, c.run ?? 1) : 0,
    };
  }
  // Who throws next once a turn may have ended: the side on a free shot,
  // or whose turn it is while it has turns left, or the other side if only
  // it has. False when both are out.
  /** @param {Match} m */
  function pass(m) {
    if (slot(m).free) return true;
    if (left(m, m.turn) > 0) return true;
    if (left(m, 1 - m.turn) > 0) return ((m.turn = 1 - m.turn), true);
    return false;
  }
  // Can side i still throw at all? (fase 67: a match closed because a side
  // ran out of shots says so.)
  /** @type {Format["throws"]} */
  const throws = (m, i) => (m.turn === i && slot(m).free ? 1 : 0) + left(m, i);
  /** @type {Format["points"]} */
  const points = (m, i) => first("points", m, i) ?? m.won[i].length;
  // The most side i can still add, counted generously so that a doubt
  // never closes a match: every tazo on the table, plus what the mods add.
  /** @type {Format["reach"]} */
  function reach(m, i) {
    if (throws(m, i) <= 0) return 0;
    const { add, mult } = gather("reach", m, i);
    return (m.table.length + add) * mult;
  }
  // The side that has already won: the other one cannot even tie any more.
  /** @type {Format["settled"]} */
  function settled(m) {
    if (slot(m).duel || some("holdsOpen", m)) return null;
    for (const lead of [0, 1])
      if (points(m, 1 - lead) + reach(m, 1 - lead) < points(m, lead))
        return lead;
    return null;
  }
  // The score the tiebreak broke is kept apart: the results show «3–3,
  // and 3–0 in the tiebreak», never «6–3».
  /** @type {(m: Match) => Next} */
  function tie(m) {
    const c = slot(m);
    c.tied ??= [points(m, 0), points(m, 1)];
    c.duel = { got: [null, null] };
    m.turn = 0;
    return f.tiebreak === "sudden" ? again(m, c) : "refill";
  }
  /** @type {Decide} */
  function decide(m, w) {
    slot(m).winner = w;
    return "end";
  }
  /** @type {Format["tally"]} */
  function tally(m) {
    const c = slot(m);
    return {
      score: c.tied ? [...c.tied] : [points(m, 0), points(m, 1)],
      tb: c.tied ? [...(c.tb ?? [0, 0])] : null,
      mangas: false,
    };
  }
  /** @type {Format["over"]} */
  const over = (m) => slot(m).winner != null || !!slot(m).draw;
  return {
    kind: "budget",
    f,
    spent,
    left,
    turnOf,
    pass,
    throws,
    points,
    reach,
    settled,
    over,
    tally,
    init(m, box) {
      if (!slot(m)) m.fmt = { box };
      const c = slot(m);
      c.shots ??= [0, 0];
      if (!("duel" in c)) c.duel = null;
      m.opening = true;
    },
    // What the shot leaves: "go" (same table), "refill" (a fresh pile for
    // the tiebreak) or "end" (winner set). Was canal.js resolve().
    after(m, who, n, ctx = {}) {
      const c = slot(m),
        emit = ctx.emit ?? none;
      // The side this shot hands the match to before its last shot.
      c.early = null;
      n = chain("shot", m, { who, n });
      if (c.duel) return duel(m, c, who, n, f, { decide, tb: true, emit });
      opened(m, { who, emit });
      const shots = spent(m);
      // Only the first shot of a turn spends it: the ones a flip earns are
      // free. A turn on the house spends nothing either.
      const house = any("house", m, { who, free: !!c.free, emit });
      if (!house && !c.free) shots[who]++;
      c.run = c.free && c.runner === who ? (c.run ?? 0) + 1 : 1;
      c.runner = who;
      c.capped = m.turn === who && c.run >= RUN;
      if (c.capped) m.turn = 1 - who;
      c.free = m.turn === who;
      each("counted", m, { who, n, uncovered: ctx.uncovered, emit });
      if (!c.free && who !== (m.first ?? 0))
        emit("round-end", { round: shots[who] });
      if (m.table.length && pass(m)) {
        const lead = f.early ? settled(m) : null;
        if (lead == null) return "go";
        c.early = lead;
        emit("early", { lead });
        return decide(m, lead);
      }
      const a = points(m, 0),
        b = points(m, 1);
      return a === b ? tie(m) : decide(m, a > b ? 0 : 1);
    },
    result(m) {
      const c = slot(m),
        res = /** @type {Result} */ ({ winner: c.winner ?? null, ...tally(m) });
      if (f.leftover !== undefined)
        res.hands = hands(m, f.leftover, res.winner);
      return res;
    },
    hud(m) {
      const c = slot(m),
        next = turnOf(m),
        done = over(m);
      return {
        count: c.duel
          ? (c.tied ? "EMPATE " + c.tied.join("–") : "MANGA EMPATADA") +
            " · UNO Y UNO"
          : c.tied
            ? "DESEMPATE " + tally(m).tb.join("–")
            : done
              ? "FINAL"
              : "TIRO " +
                next.n +
                "/" +
                SIDE +
                (next.free ? " · EXTRA " + next.extra + "/" + (RUN - 1) : ""),
        score: [0, 1].map((i) =>
          c.duel ? (c.duel.got[i] ?? "–") : tally(m).score[i],
        ),
        // The shots each side has left, of how many; a tiebreak, one each.
        shots: [0, 1].map((i) =>
          c.duel ? single(c, i) : { left: left(m, i), of: SIDE },
        ),
        free: !done && next.free,
        over: done,
        duel: !!c.duel,
      };
    },
  };
}

/** @type {(f: MangasConfig, options?: Options) => Format} */
function mangas(f, { mods = [], pile = 0 } = {}) {
  const { some, chain, gather } = hooks(mods),
    MANGAS = f.mangas,
    PER = f.side;
  // The series: the manga on and each side's shots, points and mangas.
  const T = (/** @type {Match} */ m) => slot(m).series;
  /** @type {Format["throws"]} */
  const throws = (m, i) => PER - T(m).shots[i];
  /** @type {Format["points"]} */
  const points = (m, i) => T(m).pts[i];
  // Piles refill, so each shot left may flip a whole pile.
  /** @type {Format["reach"]} */
  function reach(m, i) {
    const shots = throws(m, i);
    if (shots <= 0) return 0;
    const { mult } = gather("reach", m, i);
    return shots * Math.max(m.table.length, pile) * mult;
  }
  /** @type {Format["settled"]} */
  function settled(m) {
    if (slot(m).duel || some("holdsOpen", m)) return null;
    for (const lead of [0, 1])
      if (points(m, 1 - lead) + reach(m, 1 - lead) < points(m, lead))
        return lead;
    return null;
  }
  /** @type {(m: Match) => Next} */
  function tie(m) {
    const c = slot(m);
    c.duel = { got: [null, null] };
    m.turn = 0;
    return f.tiebreak === "sudden" ? again(m, c) : "refill";
  }
  /** @type {Decide} */
  function decide(m, w, emit = none) {
    const c = slot(m),
      t = T(m);
    emit("round-end", { manga: t.manga, winner: w });
    t.mangas[w]++;
    // Best of three: 2–0 ends it, and the last manga is played only at 1–1.
    if (t.mangas[w] > MANGAS / 2 || t.manga === MANGAS - 1) {
      c.winner = t.mangas[0] > t.mangas[1] ? 0 : 1;
      return "end";
    }
    t.manga++;
    t.shots = [0, 0];
    t.pts = [0, 0];
    // The second manga opens with you. The last one is only reached at a
    // tie, so a volado opens it (whoever is behind would, in a saved older
    // match).
    m.turn =
      t.manga < MANGAS - 1
        ? 0
        : t.mangas[0] === t.mangas[1]
          ? draw(c.box) < 0.5
            ? 0
            : 1
          : t.mangas[0] < t.mangas[1]
            ? 0
            : 1;
    return "refill";
  }
  /** @type {Format["tally"]} */
  const tally = (m) => ({ score: [...T(m).mangas], tb: null, mangas: true });
  /** @type {Format["over"]} */
  const over = (m) => slot(m).winner != null || !!slot(m).draw;
  // Which shot of the manga the side to throw is on.
  const shotOf = (/** @type {Match} */ m) =>
    Math.min(PER, T(m).shots[m.turn] + 1);
  return {
    kind: "mangas",
    f,
    throws,
    points,
    reach,
    settled,
    over,
    tally,
    shotOf,
    init(m, box) {
      if (!slot(m)) m.fmt = { box };
      const c = slot(m);
      c.shots ??= [0, 0];
      if (!("duel" in c)) c.duel = null;
      c.series ??= { manga: 0, shots: [0, 0], pts: [0, 0], mangas: [0, 0] };
    },
    after(m, who, n, ctx = {}) {
      const c = slot(m),
        t = T(m),
        emit = ctx.emit ?? none;
      c.early = null;
      n = chain("shot", m, { who, n });
      if (c.duel) return duel(m, c, who, n, f, { decide, tb: false, emit });
      t.shots[who]++;
      t.pts[who] += n;
      // No repeats: strictly one and one.
      m.turn = 1 - who;
      if (t.shots[0] < PER || t.shots[1] < PER) {
        // A manga nobody can turn around any more closes right there.
        const lead = f.early ? settled(m) : null;
        if (lead != null) {
          c.early = lead;
          emit("early", { lead });
          return decide(m, lead, emit);
        }
        return m.table.length ? "go" : "refill";
      }
      return t.pts[0] === t.pts[1]
        ? tie(m)
        : decide(m, t.pts[0] > t.pts[1] ? 0 : 1, emit);
    },
    result: (m) => ({ winner: slot(m).winner ?? null, ...tally(m) }),
    hud(m) {
      const c = slot(m),
        t = T(m),
        done = over(m);
      return {
        count: c.duel
          ? (c.tied ? "EMPATE " + c.tied.join("–") : "MANGA EMPATADA") +
            " · UNO Y UNO"
          : "MANGA " +
            (t.manga + 1) +
            "/" +
            MANGAS +
            " · " +
            t.mangas[0] +
            "–" +
            t.mangas[1] +
            (done ? "" : " · TIRO " + shotOf(m) + "/" + PER),
        score: [0, 1].map((i) => (c.duel ? (c.duel.got[i] ?? "–") : t.pts[i])),
        shots: [0, 1].map((i) =>
          c.duel ? single(c, i) : { left: throws(m, i), of: PER },
        ),
        free: false,
        over: done,
        duel: !!c.duel,
      };
    },
  };
}

/** @type {Record<string, (f: any, opts?: Options) => Format>} */
const kinds = { street, budget, mangas };
// The format of an encounter, bound to the match's mods. pile: the size of
// a fresh pile (what one shot of a refilling format can flip).
/** @type {(f: FormatConfig, opts?: Options) => Format} */
export function makeFormat(f, opts = {}) {
  const make = kinds[f?.kind];
  if (!make) throw new Error("format desconocido: " + f?.kind);
  return make(f, opts);
}
