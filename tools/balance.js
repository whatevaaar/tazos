// Balance harness: plays thousands of shots on the real physics and fails
// when the game stops rewarding skill. `npm run balance`.
import { lab, normal, ready, types, AIR, WALL } from "../src/match/physics.js";
import { still } from "../src/match/flight.js";
import { cpu, gauss, scatter } from "../src/match/rules.js";
import { stroke } from "../src/match/stroke.js";
import { elige, LABIO } from "../src/match/tecnica.js";
import { rivals } from "../src/modes/calle/rivals.js";
import { grip, REST_Y } from "../src/match/gesture.js";
import { shows, SIDE, RUN } from "../src/modes/canal99/canal.js";
import { isMainThread } from "node:worker_threads";

await ready;
// Where the stream starts (duels.js cuts it in stretches of its own).
export const START = 20261223;
let seed = START;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Its own stretch of the stream for a job of duels.js.
export const reseed = (s) => (seed = s);
const mix = ([a, b]) => a + (b - a) * rand();
// The tilt of a thumb resting on its own tazo, from the game's own gesture.
export const REST = grip(195, REST_Y * 844, 390, 844).tilt;
// The tilts a grip can give (gesture.js), and where a shot carries its own.
const GRIPS = [0.14, 1.24],
  TILT_AT = 4;

// each: looks at the table after every step.
function settle(g, b, each, limit = 14) {
  let el = 0,
    fl = 0;
  for (;;) {
    g.advance();
    each?.();
    el += 1 / 240;
    fl += 1 / 240;
    if (el > 0.42 && b.isEnabled() && still(b)) {
      b.setEnabled(false);
      el = 0;
      continue;
    }
    if ((!b.isEnabled() && el > 0.16 && g.pieces.every(still)) || fl > limit)
      return fl;
  }
}
// The throw as the game makes it (engine.js throw, fire): s, its technique
// (a player's comes from the grip, a rival's from its style). abre: the
// match's first shot.
const shoot = (g, kind, [x, z, p, a, t, s = 0], abre = false) =>
  g.shoot(kind, x, z, p, a, t, undefined, false, s, abre && !!s);
export function fire(g, kind, shot, abre) {
  const b = shoot(g, kind, shot, abre);
  const time = settle(g, b);
  g.w.removeRigidBody(b);
  const ids = g.pieces.flatMap((d, i) => (normal(d) < 0 ? [i] : []));
  for (const i of ids.reverse()) g.w.removeRigidBody(g.pieces.splice(i, 1)[0]);
  return { flips: ids.length, time };
}
const seen = (g) =>
  g.pieces.map((d) => ({ ...d.translation(), r: types[d.kind][0] }));
const top = (g) => seen(g).reduce((a, b) => (b.y > a.y ? b : a));
// Whoever reads the table: how they throw each technique. grip: the tilt they
// go for, with a thumb that lands about 8 px off (of 844) from where it aims.
const LECTOR = {
  spread: 0.2,
  thumb: 0.054,
  precision: { power: [0.58, 0.72], grip: 0.73 },
  martillo: { power: [0.76, 0.86], grip: 0.2 },
  barrido: { power: [0.78, 0.9], grip: 1.1 },
  // Never hammers to open: there it takes two at most, as precision does.
  sabe: { martillo: { desde: 5 }, barrido: {} },
};
const tecnica = (tiro, t) => {
  const { power, grip: goal } = LECTOR[tiro],
    p = mix(power),
    off = () => (rand() - 1 / 2) * LECTOR.spread;
  return [
    ...scatter(t.x + off(), t.z + LABIO[tiro] * t.r + off(), p, rand),
    p,
    0,
    Math.min(GRIPS[1], Math.max(GRIPS[0], goal + gauss(rand) * LECTOR.thumb)),
  ];
};
// Human models. Aim is perfect on screen; the hand adds the error. The grip
// says the technique, as in the game (hands, below).
const manos = {
  // Taps somewhere on the pile, any tilt, any force.
  novato: (g) => {
    const t = top(g),
      ang = rand() * 2 * Math.PI,
      d = Math.sqrt(rand()) * 1.25 * t.r,
      p = mix([0.3, 1]);
    return [
      ...scatter(t.x + Math.cos(ang) * d, t.z + Math.sin(ang) * d, p, rand),
      p,
      0,
      mix([0.14, 1.24]),
    ];
  },
  // Read the coach: aims at the lip, tilt and force still unsure.
  aprendiz: (g) => {
    const t = top(g),
      p = mix([0.4, 0.9]);
    return [
      ...scatter(
        t.x + (rand() - 0.5) * 0.7,
        t.z + 0.86 * t.r + (rand() - 0.5) * 0.7,
        p,
        rand,
      ),
      p,
      0,
      mix([0.3, 1.1]),
    ];
  },
  // Never looks: the same straight swipe from a resting thumb every time. On
  // screen that is a fixed spot below the middle of the pile, which the camera
  // keeps centred, so in the world it is the pile's middle plus a near lip.
  recto: (g) => {
    const q = g.pieces.map((d) => d.translation()),
      xs = q.map((v) => v.x),
      zs = q.map((v) => v.z),
      S0 = 62.4,
      S = Math.min(
        S0,
        366.6 / (Math.max(...xs) - Math.min(...xs) + 2.9),
        371.4 / (Math.max(...zs) - Math.min(...zs) + 2.9),
      ),
      p = mix([0.5, 0.75]);
    return [
      ...scatter(
        (Math.min(...xs) + Math.max(...xs)) / 2 +
          ((rand() - 0.5) * 0.32 * S0) / S,
        (Math.min(...zs) + Math.max(...zs)) / 2 +
          ((0.86 + (rand() - 0.5) * 0.42) * S0) / S,
        p,
        rand,
      ),
      p,
      0,
      REST,
    ];
  },
  // Has learned the lip, half edge and controlled force.
  experto: (g) => {
    const t = top(g),
      p = mix([0.58, 0.72]);
    return [
      ...scatter(
        t.x + (rand() - 0.5) * 0.2,
        t.z + 0.86 * t.r + (rand() - 0.5) * 0.2,
        p,
        rand,
      ),
      p,
      0,
      mix([0.6, 0.9]),
    ];
  },
  // The experto who also reads the table: the technique it asks for.
  lector: (g, abre) => {
    const { tiro, blanco } = elige(seen(g), LECTOR.sabe, { rumbo: -1, abre });
    return tecnica(tiro, blanco);
  },
  // And the ones who only know one.
  martillo: (g) => tecnica("martillo", top(g)),
  barrido: (g) =>
    tecnica("barrido", elige(seen(g), { barrido: {} }, { rumbo: -1 }).blanco),
};
export const players = Object.fromEntries(
  Object.entries(manos).map(([who, f]) => [
    who,
    (...a) => {
      const s = f(...a);
      return [...s, stroke(s[TILT_AT])];
    },
  ]),
);
for (const who in rivals)
  players[who] = (g, abre) => cpu(seen(g), rand, rivals[who].style, abre);
export const kinds = {
  novato: 0,
  aprendiz: 0,
  experto: 0,
  recto: 0,
  lector: 0,
  martillo: 0,
  barrido: 0,
  lola: 1,
  tono: 2,
  memo: 0,
  chuy: 0,
  rebe: 0,
};

// Per-shot capture rate across real match states (towers and spreads).
export function skill(who, games = 40) {
  let shots = 0,
    hits = 0,
    flips = 0;
  for (let i = 0; i < games; i++) {
    const g = lab(6, Array(6).fill(0));
    for (let n = 0; g.pieces.length && n < 14; n++) {
      const r = fire(g, kinds[who], players[who](g));
      shots++;
      flips += r.flips;
      if (r.flips) hits++;
    }
    g.w.free();
  }
  return { rate: hits / shots, flips: flips / shots, hits, shots };
}
// Canal 99 hosts, by their own throwing style (the show's twist aside).
for (const ep in shows) {
  const st = shows[ep].style;
  players["tv:" + ep] = (g) => {
    const s = cpu([top(g)], rand, st);
    s[3] += (rand() - 0.5) * (st.spread ?? 0);
    return s;
  };
  kinds["tv:" + ep] = shows[ep].launcher ?? 0;
}
// A Canal 99 episode in its plain form: a pile of nine, SIDE turns a side,
// alternated; a flip earns a free shot, up to RUN in a row; an empty table
// ends it, as in the game. Ties count half. Returns how often `a` wins, how
// often whoever opened won (the volado's weight), and how often the match
// was settled before its last shot (the game closes it there).
export function onAir(a, b, games = 40) {
  let wins = 0,
    opener = 0,
    early = 0;
  for (let i = 0; i < games; i++) {
    const g = lab(9, Array(9).fill(0)),
      won = [0, 0],
      turns = [0, 0],
      first = i % 2;
    let turn = first,
      opening = true,
      settled = false;
    while (g.pieces.length && turns[turn] < SIDE) {
      turns[turn]++;
      const who = turn ? b : a;
      for (let run = 0; run < RUN && g.pieces.length; run++) {
        const k = fire(g, kinds[who], players[who](g, opening), opening).flips;
        g.corral();
        won[turn] += k;
        // The first shot of the match never repeats (format.js opened).
        if (!k || opening) break;
      }
      opening = false;
      turn = 1 - turn;
      if (turns[turn] >= SIDE) turn = 1 - turn;
      // Unreachable: the trailing side could not even tie with every tazo
      // left, or has no turn left.
      const reach = (s) => (turns[s] < SIDE ? g.pieces.length : 0);
      if (
        !settled &&
        g.pieces.length &&
        turns[turn] < SIDE &&
        (won[0] + reach(0) < won[1] || won[1] + reach(1) < won[0])
      )
        settled = true;
    }
    g.w.free();
    early += settled ? 1 : 0;
    const share = won[0] > won[1] ? 1 : won[0] === won[1] ? 0.5 : 0;
    wins += share;
    opener += first ? 1 - share : share;
  }
  return { rate: wins / games, opener: opener / games, early: early / games };
}
function one(n, z, p, t, kind = 0) {
  const g = lab(n, Array(n).fill(kind));
  const r = fire(g, 0, [0, z * types[kind][0], p, 0, t, stroke(t)]).flips;
  g.w.free();
  return r;
}
// Of all clean lip hits in real match states, how many really flipped.
export function fairness(games = 30) {
  let good = 0,
    flipped = 0;
  for (let i = 0; i < games; i++) {
    let struck = [];
    const g = lab(6, Array(6).fill(0), (e, q, lever, d) => {
      if (e === "strike") struck.push({ q, d });
    });
    for (let n = 0; g.pieces.length && n < 14; n++) {
      struck = [];
      const b = shoot(g, 0, players.experto(g));
      settle(g, b);
      g.w.removeRigidBody(b);
      const s = struck[0];
      if (s && s.q >= 0.5) {
        good++;
        if (normal(s.d) < 0) flipped++;
      }
      const ids = g.pieces.flatMap((d, j) => (normal(d) < 0 ? [j] : []));
      for (const j of ids.reverse())
        g.w.removeRigidBody(g.pieces.splice(j, 1)[0]);
    }
    g.w.free();
  }
  return flipped / good;
}
// How often a flying piece visibly passes through another, and how often
// two captured pieces land on top of each other.
export function tidiness(games = 30) {
  let kicked = 0,
    clipped = 0,
    stacked = 0,
    caught = 0;
  for (let i = 0; i < games; i++) {
    const g = lab(6, Array(6).fill(0));
    for (let n = 0; g.pieces.length && n < 14; n++) {
      const who = ["experto", "aprendiz", "lola"][n % 3];
      const b = shoot(g, kinds[who], players[who](g));
      let flew = false,
        clip = false;
      settle(g, b, () => {
        const P = g.pieces,
          air = P.map((d) => d.collider(0).collisionGroups() === AIR);
        if (air.some(Boolean)) flew = true;
        for (let a = 0; a < P.length; a++)
          for (let c = a + 1; c < P.length; c++) {
            if (!air[a] && !air[c]) continue;
            const p = P[a].translation(),
              q = P[c].translation();
            if (
              Math.abs(p.y - q.y) < 0.12 &&
              Math.hypot(p.x - q.x, p.z - q.z) <
                (types[P[a].kind][0] + types[P[c].kind][0]) * 0.6
            )
              clip = true;
          }
      });
      g.w.removeRigidBody(b);
      if (flew) kicked++;
      if (clip) clipped++;
      const F = g.pieces.filter((d) => normal(d) < 0);
      caught += F.length;
      for (let a = 0; a < F.length; a++)
        for (let c = a + 1; c < F.length; c++) {
          const p = F[a].translation(),
            q = F[c].translation();
          if (Math.hypot(p.x - q.x, p.z - q.z) < 1.6) stacked++;
        }
      const ids = g.pieces.flatMap((d, j) => (normal(d) < 0 ? [j] : []));
      for (const j of ids.reverse())
        g.w.removeRigidBody(g.pieces.splice(j, 1)[0]);
    }
    g.w.free();
  }
  return { clip: clipped / kicked, stacked: stacked / caught };
}
// How often the launcher ends up inside another tazo after the hit (it used
// to sink through the pile on its way down).
export function launcherClip(games = 30) {
  let shots = 0,
    bad = 0;
  for (let i = 0; i < games; i++) {
    const g = lab(6, Array(6).fill(0));
    for (let n = 0; g.pieces.length && n < 8; n++) {
      const who = ["experto", "aprendiz", "novato"][n % 3];
      const b = shoot(g, 0, players[who](g));
      let worst = 0;
      settle(g, b, () => {
        const q = b.translation();
        for (const d of g.pieces) {
          const p = d.translation();
          if (Math.abs(p.y - q.y) < 0.1)
            worst = Math.max(worst, 1.75 - Math.hypot(p.x - q.x, p.z - q.z));
        }
      });
      g.w.removeRigidBody(b);
      shots++;
      if (worst > 0.3) bad++;
      const ids = g.pieces.flatMap((d, j) => (normal(d) < 0 ? [j] : []));
      for (const j of ids.reverse())
        g.w.removeRigidBody(g.pieces.splice(j, 1)[0]);
    }
    g.w.free();
  }
  return bad / shots;
}
// Rocco's bank shot (fase 65): aimed at the far wall's label behind the
// pile, as the default camera shows it, the finger off by `off` world units
// (one unit is ~62 px at 390×844). Returns how often it banks, how often a
// bank flips (each flip counts double) and the points per shot.
export const banker = {
  novato: { off: [1, 0.8], power: [0.3, 1], tilt: [0.14, 1.24] },
  aprendiz: { off: [0.5, 0.5], power: [0.4, 0.9], tilt: [0.3, 1.1] },
  experto: { off: [0.25, 0.25], power: [0.58, 0.72], tilt: [0.6, 0.9] },
};
export function bank(who, shots = 80, direct = false) {
  const st = banker[who];
  let banks = 0,
    hits = 0,
    pts = 0;
  for (let i = 0; i < shots; i++) {
    const g = lab(7, Array(7).fill(0), null, undefined, true),
      p = mix(st.power),
      aim = direct
        ? players[who](g)
        : [
            ...scatter(
              (rand() - 0.5) * 2 * st.off[0],
              -WALL + (rand() - 0.5) * 2 * st.off[1],
              p,
              rand,
            ),
            p,
            0,
            mix(st.tilt),
          ],
      b = shoot(g, 0, direct ? aim : [...aim, stroke(aim[TILT_AT])]);
    let banked = false,
      touched = false;
    settle(
      g,
      b,
      () => {
        for (const s of g.sides)
          g.w.contactPair(s, b.collider(0), (f) => {
            if (f.numSolverContacts() && !touched) banked = true;
          });
        for (const d of g.pieces)
          g.w.contactPair(d.collider(0), b.collider(0), (f) => {
            if (f.numSolverContacts()) touched = true;
          });
      },
      10,
    );
    const flips = g.pieces.filter((d) => normal(d) < 0).length;
    g.w.free();
    if (banked) banks++;
    if (flips && (banked || direct)) hits++;
    pts += flips * (banked ? 2 : 1);
  }
  return { bank: banks / shots, hit: hits / shots, pts: pts / shots };
}
// Gates. Each names the audit finding it guards.
export const gates = [
  [
    "el centro nunca voltea",
    () =>
      [0, 0.2, 0.35].every((z) => [0.6, 1].every((p) => !one(1, z, p, 0.75))),
  ],
  [
    "pegar en el borde con medio canto voltea siempre",
    () =>
      [0, 1, 2].every((k) =>
        [0.8, 0.95].every((z) =>
          [0.65, 0.9].every((p) => one(1, z, p, 0.75, k)),
        ),
      ),
  ],
  [
    "tiro plano o de canto extremo no voltea",
    () => [0.14, 1.24].every((t) => !one(1, 0.85, 0.8, t)),
  ],
  ["tiro suave solo empuja", () => !one(6, 0.85, 0.3, 0.75)],
  [
    "más fuerza voltea más de la torre",
    () => one(6, 0.85, 1, 0.75) > one(6, 0.85, 0.62, 0.75),
  ],
  [
    "el mismo tiro da lo mismo con ±0.02",
    () => {
      const r = [-0.02, 0, 0.02].map((d) => one(6, 0.85 + d, 0.8, 0.75));
      return r.every((v) => v === r[0]);
    },
  ],
];
// `npm run balance`: every block and its gates (balance-partes.js, which
// imports this file: not awaited, or the two would wait for each other).
if (
  isMainThread &&
  import.meta.url.endsWith(
    (process.argv[1] ?? "").replaceAll("\\", "/").split("/").pop(),
  )
)
  import("./balance-partes.js").then((m) => m.main(process.argv.slice(2)));
