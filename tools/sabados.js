// The Canal 99 gate in `npm run balance`: a seeded slice of Saturdays per
// profile (accounts × schedules each), the eight from those show odds, and
// the camera. Small enough for CI (four cores), wide enough not to flicker.
import { camera, collect, pool, PROFILES, shows } from "./campaign.js";
import * as tv from "../src/modes/canal99/canal.js";

// How many schedules the aprendiz should finish.
export const CAMPAIGN = [0.35, 0.6];
// first: the seed of the first account. enough: revanchas to trust their
// own odds. blind: the odds of a show nobody reached. runs: of collect().
const SLICE = { first: 500, enough: 4, blind: 0.5, runs: 400 };

// accounts: of the aprendiz, whom most of the gate is about; others: of the
// novato and of the experto. from: skips that many accounts and camera matches, for another sample.
export async function slice({
  accounts = 36,
  others = 6,
  each = 6,
  frames = 60,
  from = 0,
} = {}) {
  const jobs = PROFILES.flatMap((who) =>
      Array.from(
        { length: who === "aprendiz" ? accounts : others },
        (_, k) => ({
          kind: "saturdays",
          who,
          seed: SLICE.first + from + k,
          n: each,
        }),
      ),
    ),
    res = await pool(jobs),
    out = { prizes: 0, outside: 0 };
  for (const who of PROFILES) {
    const runs = res
      .filter((_, i) => jobs[i].who === who)
      .flatMap((a) => a.runs);
    out[who] = runs.filter((r) => r.done).length / runs.length;
    for (const r of runs.filter((r) => r.done)) {
      out.prizes++;
      if (!r.eps.some((ep) => tv.shows[ep].id === r.prize)) out.outside++;
    }
    if (who === "aprendiz") {
      const by = shows(runs),
        odds = (ep, again) => {
          const o = by[ep],
            k = again && o?.again[1] >= SLICE.enough ? o.again : o?.first;
          return k?.[1] ? k[0] / k[1] : SLICE.blind;
        };
      out.eight = collect(odds, SLICE.runs);
      // Fase 69: how often the aprendiz beats each show at the first try.
      out.first = Object.fromEntries(
        Object.entries(by).map(([ep, o]) => [ep, o.first[0] / o.first[1]]),
      );
    }
  }
  out.cam = await camera(frames, "aprendiz", from);
  return out;
}
