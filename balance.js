// Balance harness: plays thousands of shots on the real physics and fails
// when the game stops rewarding skill. `npm run balance`.
import { lab, normal, ready, types } from "./physics.js";
import { still } from "./flight.js";
import { cpu, scatter } from "./rules.js";
import { rivals } from "./rivals.js";

await ready;
let seed = 20261223;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mix = ([a, b]) => a + (b - a) * rand();

function settle(g, b) {
  let el = 0,
    fl = 0;
  for (;;) {
    g.advance();
    el += 1 / 240;
    fl += 1 / 240;
    if (el > 0.42 && b.isEnabled() && still(b)) {
      b.setEnabled(false);
      el = 0;
      continue;
    }
    if ((!b.isEnabled() && el > 0.16 && g.pieces.every(still)) || fl > 14)
      return fl;
  }
}
function fire(g, kind, [x, z, p, a, t]) {
  const b = g.shoot(kind, x, z, p, a, t);
  const time = settle(g, b);
  g.w.removeRigidBody(b);
  const ids = g.pieces.flatMap((d, i) => (normal(d) < 0 ? [i] : []));
  for (const i of ids.reverse()) g.w.removeRigidBody(g.pieces.splice(i, 1)[0]);
  return { flips: ids.length, time };
}
const top = (g) =>
  g.pieces
    .map((d) => ({ ...d.translation(), r: types[d.kind][0] }))
    .reduce((a, b) => (b.y > a.y ? b : a));
// Human models. Aim is perfect on screen; the hand adds the error.
export const players = {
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
};
for (const who in rivals)
  players[who] = (g) => cpu([top(g)], rand, rivals[who]);
const kinds = { novato: 0, experto: 0, lola: 1, tono: 2, memo: 0 };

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
  return { rate: hits / shots, flips: flips / shots };
}
// Full matches: turn passes on a miss, as in the game.
export function duel(a, b, games = 40) {
  const res = { wins: [0, 0, 0], chain3: [0, 0], shots: 0 };
  for (let i = 0; i < games; i++) {
    const g = lab(6, Array(6).fill(0)),
      won = [0, 0],
      best = [0, 0];
    let turn = i % 2,
      guard = 0;
    while (g.pieces.length && guard++ < 60) {
      const who = turn ? b : a;
      let run = 0,
        k;
      do {
        k = fire(g, kinds[who], players[who](g)).flips;
        run += k;
        res.shots++;
      } while (k && g.pieces.length);
      won[turn] += run;
      best[turn] = Math.max(best[turn], run);
      turn = 1 - turn;
    }
    g.w.free();
    res.wins[won[0] > won[1] ? 0 : won[0] < won[1] ? 1 : 2]++;
    for (const t of [0, 1]) if (best[t] >= 3) res.chain3[t]++;
  }
  return res;
}
function one(n, z, p, t, kind = 0) {
  const g = lab(n, Array(n).fill(kind));
  const r = fire(g, 0, [0, z * types[kind][0], p, 0, t]).flips;
  g.w.free();
  return r;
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
if (
  import.meta.url.endsWith(
    process.argv[1].replaceAll("\\", "/").split("/").pop(),
  )
) {
  let failed = 0;
  const check = (name, ok, detail = "") => {
    console.log(`${ok ? "✔" : "✖"} ${name}${detail ? " · " + detail : ""}`);
    if (!ok) failed++;
  };
  for (const [name, fn] of gates) check(name, fn());
  const s = {};
  for (const who of Object.keys(players)) s[who] = skill(who);
  const pct = (v) => (100 * v).toFixed(0) + "%";
  check("el novato acierta poco", s.novato.rate <= 0.2, pct(s.novato.rate));
  check("el experto acierta mucho", s.experto.rate >= 0.6, pct(s.experto.rate));
  for (const who in rivals)
    console.log(
      `  ${who}: ${pct(s[who].rate)} por tiro · ${s[who].flips.toFixed(2)} volteos`,
    );
  process.exitCode = failed ? 1 : 0;
}
