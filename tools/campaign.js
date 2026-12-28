// Canal 99 campaigns on the real physics (fase 66): whole Saturdays, show by
// show with each show's own rule from canal.js, the revancha, the
// commercials and the prize. `npm run campaign` prints the full report;
// balance.js runs a small, seeded slice of it as a gate.
//
// The match is src/match/engine.js with each show's encounter and Canal
// 99's rules, from the registry (M7): the same engine game.js plays on.
// What is real: the physics (lab, the same impulses and reads), every rule
// (the format's count, Mandíbula's shields, Pegatodo, Rebobín, Vicky,
// Nina's pull, Itzel's gravity, Gallo's charge and blast, Rocco's walls and
// bank, Profesor's marks and copies, Tito's mangas with the rules of the
// Saturday and his metal launcher) and the host throws (tv.hostThrow on the
// schedule's own seed). What is modelled: the player's hand (the same
// novato / aprendiz / experto as balance.js) and the player's choices
// (below). The camera is fixed (yaw 0): the player throws from +z, the
// hosts from -z, as in balance.js.
import { ready, WALL, RING, BLAST } from "../src/match/physics.js";
import * as tv from "../src/modes/canal99/canal.js";
import { open } from "../src/match/engine.js";
import { modes, play as setup } from "../src/modes/index.js";
import { seeded as rng } from "../src/rng.js";

await ready;

// The player's hands, as in balance.js (players.*), but returning what the
// player meant before the shake: Lentes Rayos X takes only the shake out.
// off/power/tilt for Rocco's bank are balance.js's banker.
const mix = ([a, b], r) => a + (b - a) * r();
export const hands = {
  novato: {
    aim(t, r) {
      const ang = r() * 2 * Math.PI,
        d = Math.sqrt(r()) * 1.25 * t.r;
      return [t.x + Math.cos(ang) * d, t.z + Math.sin(ang) * d];
    },
    power: [0.3, 1],
    tilt: [0.14, 1.24],
    bank: { off: [1, 0.8], power: [0.3, 1], tilt: [0.14, 1.24] },
  },
  aprendiz: {
    aim: (t, r) => [
      t.x + (r() - 0.5) * 0.7,
      t.z + 0.86 * t.r + (r() - 0.5) * 0.7,
    ],
    power: [0.4, 0.9],
    tilt: [0.3, 1.1],
    bank: { off: [0.5, 0.5], power: [0.4, 0.9], tilt: [0.3, 1.1] },
  },
  experto: {
    aim: (t, r) => [
      t.x + (r() - 0.5) * 0.2,
      t.z + 0.86 * t.r + (r() - 0.5) * 0.2,
    ],
    power: [0.58, 0.72],
    tilt: [0.6, 0.9],
    bank: { off: [0.25, 0.25], power: [0.58, 0.72], tilt: [0.6, 0.9] },
  },
};
export const PROFILES = Object.keys(hands);

// Commercials, best first for the pick at a break. The order comes out of
// the measured impact (`npm run campaign`, «impacto de cada comercial»).
export const RANK = ["dinamita", "pegatodo", "rayos", "rebobin", "refresco"];
// What a reasonable player does with the choices the game gives:
// - Commercial: at a break, the best ranked of the two on offer (or keeps
//   the one held if it ranks higher); used on the first turn it can be.
// - Rocco: the bank shot when the hand is good enough for it to pay (the
//   balance harness: aprendiz and experto), straight at the tower if not.
// - Profesor: the marked tazo when it has nothing on top, else the top one.
// - Gallo: charge once while the tower stands tall and nothing is held.
// - Vicky: take back a miss of yours.
export const choices = {
  novato: { bank: false, mark: false, charge: false },
  aprendiz: { bank: true, mark: true, charge: false },
  experto: { bank: true, mark: true, charge: false },
};

const top = (pts) => pts.reduce((a, b) => (b.y > a.y ? b : a));
// One show, played to its end on the engine. opts: { who, r (player's
// random), tour (its slot holds the commercial, used on the first turn it
// can be), policy, camera (reframing data), stop (true: half played) }.
export function play(t, opts) {
  const { who, r, policy = choices[who], camera } = opts,
    hand = hands[who],
    m = modes.canal99.episode(t),
    stats = {
      shots: [0, 0],
      ad: null,
      fired: false,
      charged: 0,
      adFlips: null,
      flips: [0, 0],
      // Tito's mangas as they closed: the rule and whether you took it.
      mangas: [],
    };
  // The commercial shaping the shot in flight (the throw event says).
  let sponsor;
  const e = open(m, {
    ...setup(m),
    on(type, d) {
      if (type === "throw") {
        stats.shots[d.who]++;
        sponsor = d.sponsor;
        if (d.spent) stats.fired = true;
      } else if (type === "glue" || type === "gift") stats.fired = true;
      else if (type === "rewind" && d.by === "rebobin") stats.fired = true;
      // A manga of Tito's closes: its rule and whether you took it.
      else if (type === "round-end" && d.manga != null)
        stats.mangas.push({ rule: tv.rule(m), won: d.winner === 0 });
    },
  });
  for (let guard = 0; guard < 400; guard++) {
    e.ready();
    if (m.turn === 0) {
      // A commercial on the first turn it can go (and before charging).
      if (opts.tour?.ad && !e.block("ad", opts.tour)) {
        stats.ad = opts.tour.ad;
        e.act("ad", opts.tour);
      }
      if (
        policy.charge &&
        m.enc === "gallo" &&
        !e.block("charge") &&
        !m.mods.charge.charge[0] &&
        m.mods.canal99.ad !== "dinamita" &&
        e.world.pieces.length >= 5
      ) {
        e.act("charge");
        stats.charged++;
        continue;
      }
    }
    let intent;
    if (m.turn === 1) {
      intent = e.cpu();
      if (!intent) continue;
    } else {
      const pts = e.pieces();
      let target = top(pts);
      if (policy.mark && tv.rule(m) === "profesor") {
        const i = m.table.findIndex((d) => d.mark);
        if (i >= 0 && e.uncovered().includes(i)) target = pts[i];
      }
      const bank = policy.bank && tv.rule(m) === "rocco" && !m.fmt.duel,
        st = bank ? hand.bank : hand,
        p = mix(st.power, r),
        [x, z] = bank
          ? [
              target.x + (r() - 0.5) * 2 * st.off[0],
              -WALL + (r() - 0.5) * 2 * st.off[1],
            ]
          : hand.aim(target, r),
        tilt = mix(st.tilt, r);
      intent = { x, z, p, tilt };
      if (camera) camera(e.world, target);
    }
    const res = e.run(e.throw(intent, m.turn === 0 ? r : null)),
      thrower = res.who;
    stats.flips[thrower] += res.n;
    if (sponsor === "dinamita" || sponsor === "rayos") stats.adFlips = res.n;
    // Vicky: the rival always takes her; you take her on a miss.
    if (res.offers.includes("vicky") && (thrower === 1 || res.n === 0))
      e.act("vicky", thrower);
    if (res.next === "refill") e.refill();
    if (res.next === "end" || opts.stop?.(m, stats)) break;
  }
  e.close();
  m.stats = stats;
  return m;
}

// A whole Saturday: tune in, a break before each show after the first (the
// pick by RANK), each show with its revancha, the prize at the end. s is the
// account (canal state and bag), kept across schedules.
// It runs on the channel's RunDefinition (src/modes/canal99/run.js, M11).
export function saturday(s, who, seed, opts = {}) {
  const run = modes.canal99.run,
    r = rng(seed ^ 0x51ed27),
    p = tv.canalOf(s),
    t = run.start(p, { s, seed }),
    log = [];
  const rank = opts.rank ?? RANK;
  for (;;) {
    const cut = run.between(t);
    if (cut) {
      const best = opts.noAds
        ? null
        : [...cut.offer].sort((a, b) => rank.indexOf(a) - rank.indexOf(b))[0];
      run.choose(
        t,
        best && (!t.ad || rank.indexOf(best) < rank.indexOf(t.ad))
          ? best
          : null,
      );
    }
    const ep = t.eps[t.at],
      again = t.again === t.at,
      m = play(t, { who, r, tour: opts.noAds ? null : t });
    tv.unspent(s, m);
    const won = m.fmt.winner === 0;
    log.push({
      ep,
      again,
      won,
      ad: m.stats.ad,
      fired: m.stats.fired,
      mangas: m.stats.mangas,
    });
    const outcome = run.commit(p, t, { won }, { s, now: 0, r });
    if (outcome === "fail") return { done: false, log, eps: t.eps };
    if (outcome !== "complete") continue;
    return {
      done: true,
      log,
      eps: t.eps,
      prize: s.bag.find((d) => d.uid === p.prize.uid).id,
    };
  }
}
export const account = () => ({ bag: [], next: 1 });

// The pure layer over measured show odds: how many schedules until the eight
// designs, with lineup() and award() as they are. odds(ep, again) is the
// chance to win that show; the revancha follows lose(). Returns the mean
// schedules (tuned, lost ones included) to discover all eight, and the share
// of runs that got there within `cap`.
export function collect(odds, runs = 2000, cap = 400, seed = 7) {
  const r = rng(seed);
  let total = 0,
    got = 0;
  const tally = [];
  for (let k = 0; k < runs; k++) {
    const s = account();
    let n = 0;
    while (n < cap && tv.canalOf(s).found.length < 8) {
      n++;
      const t = tv.tune(s, Math.floor(r() * 2 ** 31));
      let alive = true;
      while (alive && t.at < t.eps.length) {
        if (r() < odds(t.eps[t.at], t.again === t.at)) {
          if (!tv.advance(s)) tv.award(s, 0, r);
        } else alive = tv.lose(s) === "rematch";
      }
    }
    if (tv.canalOf(s).found.length === 8) {
      got++;
      total += n;
      tally.push(n);
    }
  }
  tally.sort((a, b) => a - b);
  return {
    mean: total / Math.max(1, got),
    median: tally[Math.floor(tally.length / 2)] ?? Infinity,
    p90: tally[Math.floor(tally.length * 0.9)] ?? Infinity,
    reached: got / runs,
  };
}
// Chance to finish a schedule from per-show odds, averaged over the
// schedules lineup() can draw (after the first): each show is won outright
// or on its revancha.
export function finish(odds, runs = 4000, seed = 11) {
  const r = rng(seed);
  let sum = 0;
  for (let k = 0; k < runs; k++) {
    const c = { tours: 1 + (k % 5), last: null };
    const eps = tv.lineup(c, Math.floor(r() * 2 ** 31));
    sum += eps.reduce((a, ep) => {
      const p = odds(ep, false),
        q = odds(ep, true);
      return a * (p + (1 - p) * q);
    }, 1);
  }
  return sum / runs;
}

// The camera between shots (game.js fit()): centred on the pieces and zoomed
// to fit them, at 390×844. Returns the frame and where the lip the player
// aims at sits on screen. hold: the frame before, kept while every piece
// still fits in it and a refit would not zoom in by more than a quarter (the
// alternative the report weighs against refitting before every shot).
const W = 390,
  H = 844,
  CY = 0.45,
  S0 = Math.min(W * 0.16, H * 0.075);
export function frame(g, t, hold) {
  const q = g.pieces.map((b) => b.translation()),
    xs = q.map((v) => v.x),
    zs = q.map((v) => v.z),
    X = (Math.min(...xs) + Math.max(...xs)) / 2,
    Z = (Math.min(...zs) + Math.max(...zs)) / 2,
    S = Math.min(
      S0,
      (W * 0.94) / (Math.max(...xs) - Math.min(...xs) + 2.9),
      (H * 0.44) / (Math.max(...zs) - Math.min(...zs) + 2.9),
    );
  let f = { X, Z, S };
  // A camera that never moves: the whole chalk circle always in view.
  if (hold === "fixed")
    f = {
      X: 0,
      Z: 0,
      S: Math.min((W * 0.94) / (2 * RING + 2.9), (H * 0.44) / (2 * RING + 2.9)),
    };
  else if (
    hold &&
    S <= hold.S * 1.25 &&
    q.every(
      (v) =>
        Math.abs(v.x - hold.X) + 1.45 <= (W * 0.47) / hold.S &&
        Math.abs(v.z - hold.Z) + 1.45 <= (H * 0.22) / hold.S,
    )
  )
    f = hold;
  const z = t.z + 0.86 * t.r;
  return {
    ...f,
    sx: W / 2 + (t.x - f.X) * f.S,
    sy: H * CY + ((z - f.Z) * 0.8 - t.y * 0.6) * f.S,
  };
}

// ——— The report (`npm run campaign`), spread over worker threads ———
// Jobs: an account playing Saturdays until it has the eight designs (or
// `cap` schedules), or one show with a given commercial forced on.
// j.styles: host styles to try instead of canal.js's (tuning only).
const STYLES = Object.fromEntries(
  Object.entries(tv.shows).map(([ep, s]) => [ep, { ...s.style }]),
);
const BOOM = { ...BLAST };
export function job(j) {
  Object.assign(BLAST, BOOM, j.blast);
  for (const ep in STYLES)
    tv.shows[ep].style = { ...STYLES[ep], ...j.styles?.[ep] };
  if (j.kind === "camera") {
    const fit = [],
      held = [],
      fixed = [];
    let hold = null;
    play(
      { id: 1, seed: j.seed, eps: [j.ep], at: 0 },
      {
        who: j.who,
        r: rng(j.seed ^ 0xca3),
        tour: null,
        camera: (g, t) => {
          fit.push(frame(g, t));
          hold = frame(g, t, hold);
          held.push(hold);
          fixed.push(frame(g, t, "fixed"));
        },
      },
    );
    return { fit, held, fixed };
  }
  if (j.kind === "saturdays") {
    const s = account(),
      runs = [];
    for (let k = 0; k < j.n; k++) {
      const res = saturday(s, j.who, (j.seed * 7919 + k) | 0, j);
      runs.push({
        done: res.done,
        log: res.log,
        eps: res.eps,
        prize: res.prize,
      });
    }
    return { runs };
  }
  if (j.kind === "account") {
    const s = account(),
      runs = [];
    while (runs.length < j.cap && tv.canalOf(s).found.length < 8) {
      const res = saturday(s, j.who, (j.seed * 7919 + runs.length) | 0, j);
      runs.push({
        done: res.done,
        log: res.log,
        eps: res.eps,
        prize: res.prize,
      });
    }
    return {
      runs,
      all: tv.canalOf(s).found.length === 8,
      memento: !!tv.canalOf(s).memento,
    };
  }
  const t = { id: 1, seed: j.seed, eps: [j.ep], at: 0 },
    tour = { ad: j.ad ?? null },
    r = rng(j.seed ^ 0x2f00d),
    m = play(t, {
      who: j.who,
      r,
      tour,
      policy: { ...choices[j.who], ...j.policy },
    });
  return {
    won: m.fmt.winner === 0,
    score: tv.tally(m).score,
    ad: m.stats.ad,
    fired: m.stats.fired,
    adFlips: m.stats.adFlips,
    flips: m.stats.flips,
    shots: m.stats.shots,
  };
}

import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

if (!isMainThread && workerData?.campaign) {
  parentPort.on("message", (j) => parentPort.postMessage(job(j)));
}
// Runs every job on a pool of workers; results in job order.
export async function pool(
  jobs,
  size = Math.max(1, availableParallelism() - 1),
) {
  const out = new Array(jobs.length);
  let next = 0;
  const file = fileURLToPath(import.meta.url);
  await Promise.all(
    Array.from({ length: Math.min(size, jobs.length) }, async () => {
      const w = new Worker(file, { workerData: { campaign: true } });
      let done, fail;
      w.on("message", (v) => done(v));
      w.on("error", (e) => fail(e));
      for (;;) {
        const i = next++;
        if (i >= jobs.length) break;
        out[i] = await new Promise((ok, ko) => {
          done = ok;
          fail = ko;
          w.postMessage(jobs[i]);
        });
      }
      await w.terminate();
    }),
  );
  return out;
}

// How much the frame moves the lip you aim at between two shots of yours,
// refitting before every shot (today) or holding the frame while it fits.
export async function camera(per = 40, who = "aprendiz") {
  const jobs = Object.keys(tv.shows)
      .filter((ep) => ep !== "tito")
      .flatMap((ep) =>
        Array.from({ length: per }, (_, k) => ({
          kind: "camera",
          who,
          ep,
          seed: 4000 + 17 * k,
        })),
      ),
    res = await pool(jobs),
    sum = (way) => {
      const d = [],
        u = [],
        moved = [];
      let zoom = 0,
        n = 0;
      for (const r of res)
        for (let i = 1; i < r[way].length; i++) {
          const a = r[way][i - 1],
            b = r[way][i];
          d.push(Math.hypot(b.sx - a.sx, b.sy - a.sy));
          u.push(Math.hypot(b.sx - a.sx, b.sy - a.sy) / b.S);
          moved.push(
            Math.abs(b.S / a.S - 1) > 0.03 ||
              Math.hypot(b.X - a.X, b.Z - a.Z) > 0.3,
          );
          zoom += b.S;
          n++;
        }
      d.sort((x, y) => x - y);
      u.sort((x, y) => x - y);
      return {
        median: d[d.length >> 1],
        p75: d[Math.floor(d.length * 0.75)],
        tazos: u[u.length >> 1],
        moved: moved.filter(Boolean).length / n,
        S: zoom / n,
      };
    },
    a = sum("fit"),
    b = sum("held"),
    c = sum("fixed");
  const text =
    "Cámara entre tiros (" +
    who +
    ", 390×844, tiros seguidos tuyos): el borde al que apuntas se mueve en pantalla\n\n| encuadre | se reencuadra | desplazamiento del blanco (mediana · p75) | en radios de tazo (mediana) | escala media |\n|---|---|---|---|---|\n" +
    `| reencuadrar antes de cada tiro (hoy) | ${pct(a.moved)} | ${a.median.toFixed(0)} px · ${a.p75.toFixed(0)} px | ${a.tazos.toFixed(2)} | ${a.S.toFixed(1)} px/u |\n` +
    `| sostener mientras quepa | ${pct(b.moved)} | ${b.median.toFixed(0)} px · ${b.p75.toFixed(0)} px | ${b.tazos.toFixed(2)} | ${b.S.toFixed(1)} px/u |\n` +
    `| cámara fija (todo el círculo) | 0% | ${c.median.toFixed(0)} px · ${c.p75.toFixed(0)} px | ${c.tazos.toFixed(2)} | ${c.S.toFixed(1)} px/u |`;
  return { fit: a, held: b, fixed: c, text };
}
const pct = (v) => (100 * v).toFixed(0) + "%";
// Per-show odds out of Saturday logs: first try, revancha, and cleared.
export function shows(runs) {
  const by = {};
  for (const run of runs)
    for (const e of run.log) {
      const o = (by[e.ep] ??= { first: [0, 0], again: [0, 0] });
      const k = e.again ? o.again : o.first;
      k[0] += e.won ? 1 : 0;
      k[1]++;
    }
  return by;
}
async function report(argv) {
  const arg = (k, d) => {
      const i = argv.indexOf("--" + k);
      return i >= 0 ? Number(argv[i + 1]) : d;
    },
    accounts = arg("accounts", 48),
    cap = arg("cap", 60),
    per = arg("matches", 60),
    only = argv.includes("--ads-only"),
    skipAds = argv.includes("--no-ads-table"),
    t0 = Date.now();
  console.log(
    `# Canal 99 · campañas en la física real\n\n${accounts} cuentas por perfil, cada una juega sábados hasta tener los 8 diseños (tope ${cap}); ${per} partidas por celda en la tabla de comerciales.\n`,
  );
  if (!only) {
    const jobs = PROFILES.flatMap((who) =>
        Array.from({ length: accounts }, (_, k) => ({
          kind: "account",
          who,
          seed: 1 + k,
          cap,
        })),
      ),
      res = await pool(jobs);
    console.log(
      "| perfil | programaciones completas | 1ª programación | programaciones hasta los 8 (media · mediana · p90) | cuentas con los 8 | despedida |\n|---|---|---|---|---|---|",
    );
    const odds = {};
    for (const who of PROFILES) {
      const mine = res.filter((_, i) => jobs[i].who === who),
        runs = mine.flatMap((a) => a.runs),
        done = runs.filter((r) => r.done).length,
        first = mine.filter((a) => a.runs[0].done).length,
        full = mine
          .filter((a) => a.all)
          .map((a) => a.runs.length)
          .sort((a, b) => a - b),
        mean = full.reduce((a, b) => a + b, 0) / Math.max(1, full.length);
      odds[who] = shows(runs);
      console.log(
        `| ${who} | ${pct(done / runs.length)} (${done}/${runs.length}) | ${pct(first / mine.length)} | ${full.length ? mean.toFixed(1) + " · " + full[full.length >> 1] + " · " + full[Math.floor(full.length * 0.9)] : "—"} | ${full.length}/${mine.length} | ${mine.filter((a) => a.memento).length}/${mine.length} |`,
      );
    }
    console.log(
      "\nPor programa (gana a la primera · gana la revancha · lo pasa):\n\n| programa | " +
        PROFILES.join(" | ") +
        " |\n|---|" +
        PROFILES.map(() => "---|").join(""),
    );
    for (const ep of Object.keys(tv.shows))
      console.log(
        `| ${ep} | ` +
          PROFILES.map((who) => {
            const o = odds[who][ep];
            if (!o) return "—";
            const p = o.first[0] / o.first[1],
              q = o.again[1] ? o.again[0] / o.again[1] : 0;
            return `${pct(p)} · ${o.again[1] ? pct(q) : "—"} · ${pct(p + (1 - p) * q)} (n=${o.first[1]})`;
          }).join(" | ") +
          " |",
      );
    // Fase 69: Tito's review of the Saturday, manga by manga.
    const rules = Object.keys(tv.repaso);
    console.log(
      "\nTito, repaso del sábado (mangas ganadas por regla):\n\n| regla | " +
        PROFILES.join(" | ") +
        " |\n|---|" +
        PROFILES.map(() => "---|").join(""),
    );
    for (const rule of rules)
      console.log(
        `| ${rule} | ` +
          PROFILES.map((who) => {
            const list = res
              .filter((_, i) => jobs[i].who === who)
              .flatMap((a) => a.runs)
              .flatMap((r) => r.log)
              .flatMap((e) => e.mangas ?? [])
              .filter((x) => x.rule === rule);
            return list.length
              ? `${pct(list.filter((x) => x.won).length / list.length)} (n=${list.length})`
              : "—";
          }).join(" | ") +
          " |",
      );
    // Prizes: from the shows played, all eight reachable.
    const prizes = res.flatMap((a) => a.runs.filter((r) => r.done));
    const outside = prizes.filter(
      (r) => !r.eps.some((ep) => tv.shows[ep].id === r.prize),
    ).length;
    console.log(
      `\nPremios: ${prizes.length}; fuera de los programas jugados: ${outside}.`,
    );
  }
  if (!skipAds) {
    const conds = [null, ...Object.keys(tv.ads)],
      eps = Object.keys(tv.shows),
      jobs = PROFILES.flatMap((who) =>
        eps.flatMap((ep) =>
          conds.flatMap((ad) =>
            Array.from({ length: per }, (_, k) => ({
              kind: "match",
              who,
              ep,
              ad,
              seed: 9000 + 131 * k,
            })),
          ),
        ),
      ),
      res = await pool(jobs);
    const cell = (who, ep, ad) =>
      res.filter(
        (_, i) => jobs[i].who === who && jobs[i].ep === ep && jobs[i].ad === ad,
      );
    for (const who of PROFILES) {
      console.log(
        `\nComerciales, ${who}: victoria por programa sin comercial y con cada uno (mismas semillas; usado en el primer turno que se pueda)\n\n| programa | sin | ` +
          Object.keys(tv.ads).join(" | ") +
          " |\n|---|---|" +
          Object.keys(tv.ads)
            .map(() => "---|")
            .join(""),
      );
      const avg = Object.fromEntries(conds.map((a) => [a, []]));
      for (const ep of eps) {
        const base = cell(who, ep, null),
          b = base.filter((x) => x.won).length / base.length;
        avg[null].push(b);
        console.log(
          `| ${ep} | ${pct(b)} | ` +
            Object.keys(tv.ads)
              .map((ad) => {
                if (!tv.fits(ad, ep) || (ad === "refresco" && ep === "tito"))
                  return "—";
                const c = cell(who, ep, ad),
                  w = c.filter((x) => x.won).length / c.length;
                avg[ad].push(w - b);
                return `${pct(w)} (${w >= b ? "+" : ""}${Math.round(100 * (w - b))})`;
              })
              .join(" | ") +
            " |",
        );
      }
      const flips = (ad) => {
        const c = res.filter(
          (x, i) =>
            jobs[i].who === who && jobs[i].ad === ad && x.adFlips != null,
        );
        return c.reduce((a, x) => a + x.adFlips, 0) / Math.max(1, c.length);
      };
      const plain = res.filter(
          (_, i) => jobs[i].who === who && jobs[i].ad === null,
        ),
        perShot =
          plain.reduce((a, x) => a + x.flips[0], 0) /
          plain.reduce((a, x) => a + x.shots[0], 0);
      console.log(
        `| **promedio** | ${pct(avg[null].reduce((a, b) => a + b, 0) / avg[null].length)} | ` +
          Object.keys(tv.ads)
            .map((ad) => {
              const v = avg[ad].reduce((a, b) => a + b, 0) / avg[ad].length;
              return `${v >= 0 ? "+" : ""}${Math.round(100 * v)}`;
            })
            .join(" | ") +
          " |",
      );
      console.log(
        `\nVolteos en el tiro del comercial, ${who}: Dinamita ${flips("dinamita").toFixed(2)} · Rayos X ${flips("rayos").toFixed(2)} · tiro normal ${perShot.toFixed(2)}`,
      );
    }
  }
  if (argv.includes("--camera")) console.log("\n" + (await camera(per)).text);
  console.log(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
if (
  isMainThread &&
  import.meta.url.endsWith(
    (process.argv[1] ?? "").replaceAll("\\", "/").split("/").pop(),
  )
)
  await report(process.argv.slice(2));

// The gate in `npm run balance`: a seeded slice of Saturdays per profile
// (accounts × schedules each), the eight from those show odds, and the
// camera. Small enough for CI (four cores), wide enough not to flicker.
export const CAMPAIGN = [0.35, 0.6];
export async function slice({ accounts = 12, each = 6, frames = 60 } = {}) {
  const jobs = PROFILES.flatMap((who) =>
      Array.from(
        { length: who === "aprendiz" ? accounts : accounts / 2 },
        (_, k) => ({
          kind: "saturdays",
          who,
          seed: 500 + k,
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
            k = again && o?.again[1] >= 4 ? o.again : o?.first;
          return k?.[1] ? k[0] / k[1] : 0.5;
        };
      out.eight = collect(odds, 400);
      // Fase 69: how often the aprendiz beats each show at the first try.
      out.first = Object.fromEntries(
        Object.entries(by).map(([ep, o]) => [ep, o.first[0] / o.first[1]]),
      );
    }
  }
  out.cam = await camera(frames);
  return out;
}
