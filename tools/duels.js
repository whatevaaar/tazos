// Street matches between the hands of balance.js, and the gates that sit
// close to their limit: they need thousands of matches to tell a change from
// a bad draw, so they run on worker threads.
//
// Independent means independent: balance.js draws from one stream, and
// workers that start a few thousand draws apart play almost the same matches
// (that made a sample of 360 look like one of 60). Here every job starts JUMP
// draws after the one before, far more than a job uses, so no two share a
// draw; and the result does not depend on how many threads there are.
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { lab } from "../src/match/physics.js";
import { DRY } from "../src/match/rules.js";
import { players, kinds, fire, reseed, skill } from "./balance.js";

const PILE = 6,
  // Turns before a match is given up, and what counts as a streak.
  TURNS = 60,
  STREAK = 3;

// Nothing left on the table can change the answer any more. run: what the
// side to throw has flipped this turn, still out of `won`.
const settled = {
  win(won, turn, run, left) {
    const lead = won[0] - won[1] + (turn ? -run : run);
    return lead > left || lead + left <= 0;
  },
  streak: (won, turn, run, left) =>
    turn ? run >= STREAK || run + left < STREAK : left < STREAK,
};
// Full matches: turn passes on a miss, as in the game. regroup: after that
// many dry shots in a row the leftovers go back into a tower (0 = never).
// of: play each match only until this is known ("win": whether `a` wins;
// "streak": whether `b` has one). The long tail of misses adds nothing.
export function duel(a, b, games = 40, regroup = DRY, of = null) {
  // opened: matches won by whoever threw first.
  const res = { wins: [0, 0, 0], chain3: [0, 0], shots: 0, dead: 0, opened: 0 };
  for (let i = 0; i < games; i++) {
    let g = lab(PILE, Array(PILE).fill(0));
    const won = [0, 0],
      best = [0, 0];
    let turn = i % 2,
      opening = true,
      guard = 0,
      dry = 0,
      longest = 0,
      known = false;
    while (!known && g.pieces.length && guard++ < TURNS) {
      const who = turn ? b : a;
      let run = 0,
        k;
      do {
        k = fire(g, kinds[who], players[who](g, opening), opening).flips;
        // As in the game: whatever left the chalk circle comes back inside.
        g.corral();
        run += k;
        res.shots++;
        dry = k ? 0 : dry + 1;
        longest = Math.max(longest, dry);
        // The last tazo left alone goes home after a dry spell.
        if (regroup && g.pieces.length === 1 && dry >= regroup + 1) {
          g.w.removeRigidBody(g.pieces.pop());
          break;
        }
        if (regroup && dry >= regroup && g.pieces.length > 1) {
          const left = g.pieces.map((d) => d.kind);
          g.w.free();
          g = lab(left.length, left);
          dry = 0;
        }
        // The first shot of the match never repeats (format.js opened).
        if (opening) k = 0;
        opening = false;
        known = of && settled[of](won, turn, run, g.pieces.length);
      } while (!known && k && g.pieces.length);
      won[turn] += run;
      best[turn] = Math.max(best[turn], run);
      turn = 1 - turn;
    }
    g.w.free();
    if (won[i % 2] > won[1 - (i % 2)]) res.opened++;
    res.wins[won[0] > won[1] ? 0 : won[0] < won[1] ? 1 : 2]++;
    res.dead += longest;
    for (const t of [0, 1]) if (best[t] >= STREAK) res.chain3[t]++;
  }
  return res;
}

// The gates: who plays whom, what is counted (`of`), its limit and how many
// matches. looks: a first sample, and the size it grows to when that one
// lands over the limit; by chance alone, each ends red less than one time in
// a hundred at what the game gives now (`now`, thousands of matches).
// Lola's two limits are what main gave before ADR 0009, measured with
// independent streams (27.7% and 39.4%), plus the error of 600 matches.
// slot: its stretch of the stream, whichever other gates run beside it.
export const GATES = {
  streak: {
    slot: 0,
    ...{ a: "novato", b: "lola", of: "streak" },
    ...{ limit: 0.31, now: 0.3, looks: [4000, 12000] },
  },
  blind: {
    slot: 1,
    ...{ a: "recto", b: "lola", of: "win" },
    ...{ limit: 0.43, now: 0.422, looks: [4000, 21000] },
  },
  // Above it Lola is a formality for the aprendiz, or Chuy for the experto.
  lola: {
    slot: 2,
    ...{ a: "aprendiz", b: "lola", of: "win" },
    ...{ limit: 0.6, now: 0.55, looks: [600, 3000] },
  },
  chuy: {
    slot: 3,
    ...{ a: "experto", b: "chuy", of: "win" },
    ...{ limit: 0.6, now: 0.55, looks: [600, 6000] },
  },
  // Shots a match lasts at the bottom of the ladder, where it used to stall.
  long: {
    slot: 4,
    ...{ a: "novato", b: "memo", of: "shots" },
    ...{ limit: 26, now: 25.3, looks: [600, 3000] },
    // No es una proporción: su error está medido, con las 3000.
    error: 0.22,
  },
  // Throws of a hand that taps anywhere that flip something.
  tap: {
    slot: 5,
    a: "novato",
    of: "hit",
    limit: 0.2,
    now: 0.196,
    looks: [600, 6000],
  },
};

// The stream of balance.js (Park–Miller), JUMP draws ahead per job.
const LCG = { start: 20261223n, by: 16807n, mod: 2147483647n },
  // Draws between two jobs.
  JUMP = 100000n,
  // Matches per job: some tens of thousands of draws.
  EACH = 50,
  // Jobs set aside for each gate.
  SHARE = 1000;
// by ** steps, by squaring.
function ahead(steps) {
  const { start, by, mod } = LCG;
  let r = start,
    b = by;
  for (const bit of [...steps.toString(2)].reverse()) {
    if (bit === "1") r = (r * b) % mod;
    b = (b * b) % mod;
  }
  return Number(r);
}
// Where job k starts.
export const stream = (k) => ahead(BigInt(k + 1) * JUMP);
// → [what is counted, out of how many].
function job({ a, b, of, k, each }) {
  reseed(stream(k));
  if (of === "hit") {
    const { hits, shots } = skill(a, each);
    return [hits, shots];
  }
  const r = duel(a, b, each, DRY, settled[of] ? of : null);
  return [
    of === "shots" ? r.shots : of === "streak" ? r.chain3[1] : r.wins[0],
    each,
  ];
}
if (!isMainThread && workerData?.duels)
  parentPort.postMessage(workerData.duels.map((j) => [j.i, ...job(j)]));

// Plays gates on worker threads → [{ hits, n }], in order: each one's
// matches `from` … `games`. Each worker takes its whole share at the start,
// so they go on while the caller is busy with matches of its own.
export async function sample(
  gates,
  size = Math.max(1, availableParallelism() - 1),
  each = EACH,
) {
  const jobs = gates.flatMap((g, i) =>
      Array.from({ length: (g.games - (g.from ?? 0)) / each }, (_, k) => ({
        ...{ a: g.a, b: g.b, of: g.of, i, each },
        k: (g.slot ?? i) * SHARE + (g.from ?? 0) / each + k,
      })),
    ),
    file = fileURLToPath(import.meta.url),
    done = await Promise.all(
      Array.from(
        { length: Math.min(size, jobs.length) },
        (_, w) =>
          new Promise((ok, ko) => {
            const duels = jobs.filter((_, k) => k % size === w);
            new Worker(file, { workerData: { duels } })
              .once("message", ok)
              .once("error", ko);
          }),
      ),
    );
  return gates.map((_, i) => {
    const mine = done.flat().filter((d) => d[0] === i);
    return {
      hits: mine.reduce((a, d) => a + d[1], 0),
      n: mine.reduce((a, d) => a + d[2], 0),
    };
  });
}
// The verdict on each gate → [{ ok, rate, n, text }].
// size, each: as in sample().
export async function judge(gates, size, each) {
  const first = await sample(
    gates.map((g) => ({ ...g, games: g.looks[0] })),
    size,
    each,
  );
  return Promise.all(
    gates.map(async (g, i) => {
      let { hits, n } = first[i];
      if (hits > g.limit * n) {
        const [from, games] = g.looks,
          [more] = await sample([{ slot: i, ...g, from, games }], size, each);
        hits += more.hits;
        n += more.n;
      }
      const rate = hits / n;
      return {
        ...{ ok: rate <= g.limit, rate, n },
        text:
          g.of === "shots"
            ? rate.toFixed(1) + " tiros por partida"
            : `${(100 * rate).toFixed(1)}% de ${n}`,
      };
    }),
  );
}
