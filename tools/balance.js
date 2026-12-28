// Balance harness: plays thousands of shots on the real physics and fails
// when the game stops rewarding skill. `npm run balance`.
import { lab, normal, ready, types, AIR, WALL } from "../src/match/physics.js";
import { still } from "../src/match/flight.js";
import { cpu, scatter, DRY } from "../src/match/rules.js";
import { rivals } from "../src/modes/calle/rivals.js";
import { grip, REST_Y } from "../src/match/gesture.js";
import { shows, SIDE, RUN } from "../src/modes/canal99/canal.js";
import { slice, PROFILES, CAMPAIGN } from "./campaign.js";
import { weight, against, PULSE } from "./pulse.js";

await ready;
const LOLA = { streak: 0.31, blind: 0.42 }; // main's rates + LONG's error
const [WIDE, LONG] = [200, 600]; // games, for gates near their limit
let seed = 20261223;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mix = ([a, b]) => a + (b - a) * rand();
// The tilt of a thumb resting on its own tazo, from the game's own gesture.
const REST = grip(195, REST_Y * 844, 390, 844).tilt;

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
};
for (const who in rivals)
  players[who] = (g) => cpu([top(g)], rand, rivals[who].style);
const kinds = {
  novato: 0,
  aprendiz: 0,
  experto: 0,
  recto: 0,
  lola: 1,
  tono: 2,
  memo: 0,
  chuy: 0,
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
  return { rate: hits / shots, flips: flips / shots };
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
        const k = fire(g, kinds[who], players[who](g)).flips;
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
// Full matches: turn passes on a miss, as in the game. regroup: after that
// many dry shots in a row the leftovers go back into a tower (0 = never).
export function duel(a, b, games = 40, regroup = DRY) {
  const res = { wins: [0, 0, 0], chain3: [0, 0], shots: 0, dead: 0 };
  for (let i = 0; i < games; i++) {
    let g = lab(6, Array(6).fill(0));
    const won = [0, 0],
      best = [0, 0];
    let turn = i % 2,
      opening = true,
      guard = 0,
      dry = 0,
      longest = 0;
    while (g.pieces.length && guard++ < 60) {
      const who = turn ? b : a;
      let run = 0,
        k;
      do {
        k = fire(g, kinds[who], players[who](g)).flips;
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
      } while (k && g.pieces.length);
      won[turn] += run;
      best[turn] = Math.max(best[turn], run);
      turn = 1 - turn;
    }
    g.w.free();
    res.wins[won[0] > won[1] ? 0 : won[0] < won[1] ? 1 : 2]++;
    res.dead += longest;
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
      const b = g.shoot(0, ...players.experto(g));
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
      const b = g.shoot(kinds[who], ...players[who](g));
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
      const b = g.shoot(0, ...players[who](g));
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
const banker = {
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
      b = g.shoot(0, ...aim);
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
if (
  import.meta.url.endsWith(
    (process.argv[1] ?? "").replaceAll("\\", "/").split("/").pop(),
  )
) {
  let failed = 0;
  const check = (name, ok, detail = "") => {
    console.log(`${ok ? "✔" : "✖"} ${name}${detail ? " · " + detail : ""}`);
    if (!ok) failed++;
  };
  for (const [name, fn] of gates) check(name, fn());
  const tidy = tidiness(WIDE);
  check(
    "los tazos en el aire casi nunca se atraviesan",
    tidy.clip < 0.05,
    (100 * tidy.clip).toFixed(1) + "% de tiros",
  );
  check(
    "los capturados casi nunca caen encimados",
    tidy.stacked < 0.01,
    (100 * tidy.stacked).toFixed(1) + "% de capturas",
  );
  const fair = fairness();
  check(
    "un golpe limpio voltea siempre, también en mesa dispersa",
    fair >= 0.98,
    (100 * fair).toFixed(0) + "%",
  );
  const s = {};
  // Canal 99 hosts have their own gate at the end, off this seed.
  for (const who of Object.keys(players))
    if (!who.startsWith("tv:"))
      s[who] = skill(who, who === "novato" ? LONG : 40);
  const pct = (v) => (100 * v).toFixed(0) + "%";
  check("el novato acierta poco", s.novato.rate <= 0.2, pct(s.novato.rate));
  check("el experto acierta mucho", s.experto.rate >= 0.6, pct(s.experto.rate));
  // Rivals: each beatable by the player it is meant for, none a wall.
  const share = (d) => d.wins[0] / (d.wins[0] + d.wins[1] + d.wins[2]);
  const memo = duel("novato", "memo", WIDE),
    lola = duel("aprendiz", "lola"),
    tono = duel("aprendiz", "tono"),
    rookie = duel("novato", "lola", LONG),
    pro = duel("experto", "lola"),
    champ = duel("experto", "chuy", 200),
    blind = duel("recto", "lola", LONG);
  check(
    "el novato le gana a Memo",
    memo.wins[0] > memo.wins[1],
    pct(share(memo)),
  );
  // "Pelea": neither side walks it. Above 60% Lola is a formality.
  check(
    "el aprendiz pelea con Lola",
    share(lola) >= 0.3 && share(lola) <= 0.6,
    pct(share(lola)),
  );
  check("el aprendiz pelea con Toño", share(tono) >= 0.3, pct(share(tono)));
  check(
    "Lola no arrasa al novato con rachas",
    rookie.chain3[1] <= LOLA.streak * LONG,
    rookie.chain3[1] + "/" + LONG + " partidas con racha ≥3",
  );
  check(
    "deslizar recto sin mirar pierde con Lola",
    share(blind) <= LOLA.blind,
    pct(share(blind)) + " · inclinación en reposo " + REST.toFixed(2),
  );
  check("el experto domina a Lola", share(pro) >= 0.7, pct(share(pro)));
  // The bottom pairing is where matches used to stall for half a minute.
  check(
    "las partidas no se atoran",
    memo.dead / WIDE <= 5 && memo.shots / WIDE <= 26,
    (memo.dead / WIDE).toFixed(1) +
      " secos seguidos como máximo · " +
      (memo.shots / WIDE).toFixed(1) +
      " tiros por partida",
  );
  check(
    "Chuy le pelea parejo al experto",
    share(champ) >= 0.45 && share(champ) <= 0.6,
    pct(share(champ)),
  );
  // ADR 0009, through the real gesture (pulse.js, its own seeds): one shake
  // that leaves medium force to the hand, and the first shot never repeats.
  const luck = ["casual", "bueno", "experto"].map((w) => [w, weight(w)]),
    good = against("bueno", PULSE.games),
    best = against("experto", PULSE.games);
  check(
    "a fuerza media manda la mano: el temblor explica menos del 40%",
    luck.every(([, v]) => v < PULSE.luck),
    luck.map(([w, v]) => w + " " + pct(v)).join(" · "),
  );
  check(
    "el experto queda por encima del bueno, por tiro y contra Chuy",
    best.hit > good.hit && best.wins > good.wins,
    `por tiro ${pct(good.hit)} < ${pct(best.hit)} · ganan ${pct(good.wins)} < ${pct(best.wins)}`,
  );
  check(
    "quien va segundo siempre tira",
    good.unthrown + best.unthrown === 0,
    good.unthrown + best.unthrown + " partidas sin tirar",
  );
  // Last, so its shots do not shift the seed the gates above were tuned on.
  const sink = launcherClip();
  check(
    "el lanzador rebota, no se mete en la torre",
    sink < 0.05,
    (100 * sink).toFixed(1) + "% de tiros",
  );
  // Canal 99: five episodes in a row, one revancha each. Every host was a
  // wall for the aprendiz (Tito won 94%); now each one is a fight.
  // Fase 62: six turns a side, a streak's shots free. Whoever opens must
  // not take the match with the volado.
  const tv = Object.keys(shows).map((ep) => [
      ep,
      onAir("aprendiz", "tv:" + ep, 60),
    ]),
    mean = (f) => tv.reduce((a, [, v]) => a + f(v), 0) / tv.length,
    avg = mean((v) => v.rate);
  check(
    "Canal 99: el aprendiz le pelea a cada programa",
    tv.every(([, v]) => v.rate >= 0.33) && avg >= 0.45,
    tv.map(([ep, v]) => ep + " " + pct(v.rate)).join(" · ") +
      " · promedio " +
      pct(avg),
  );
  check(
    "Canal 99: el volado no decide el programa",
    mean((v) => v.opener) <= 0.6,
    "quien abre gana " +
      pct(mean((v) => v.opener)) +
      " · se cierra antes del último tiro en " +
      pct(mean((v) => v.early)),
  );
  // Fase 65: Rocco's bank shot could not be made (0 flips: the read looked
  // for a tazo under the aim point, on the wall). It must be within a
  // player's reach, pay off with skill and not be the blind default.
  const banks = Object.fromEntries(
      Object.keys(banker).map((who) => [who, bank(who)]),
    ),
    straight = bank("novato", 80, true);
  check(
    "Canal 99: el rebote de Rocco se logra desde la cámara por defecto",
    banks.aprendiz.hit >= 0.15 &&
      banks.experto.hit >= 0.5 &&
      banks.novato.pts <= straight.pts * 1.3 + 0.05,
    Object.entries(banks)
      .map(
        ([who, v]) =>
          who +
          " rebota " +
          pct(v.bank) +
          ", voltea " +
          pct(v.hit) +
          " (" +
          v.pts.toFixed(2) +
          " pts/tiro)",
      )
      .join(" · ") +
      " · novato directo " +
      straight.pts.toFixed(2) +
      " pts/tiro",
  );
  // Fase 66: whole Saturdays on the real physics, each show with its rule,
  // the revancha, the commercials and the prize (campaign.js; the full
  // report is `npm run campaign`). A small seeded slice, on worker threads.
  const sat = await slice();
  check(
    "Canal 99: el aprendiz termina cerca de la mitad de las programaciones",
    sat.aprendiz >= CAMPAIGN[0] && sat.aprendiz <= CAMPAIGN[1],
    PROFILES.map((who) => who + " " + pct(sat[who])).join(" · ") +
      " · meta " +
      CAMPAIGN.map(pct).join("–"),
  );
  // Fase 69: Tito is the final boss. The aprendiz beat him ~69% at the first
  // try, as much as any other show; now about half, and less than any other.
  const others = Object.entries(sat.first).filter(([ep]) => ep !== "tito"),
    easiest = Math.min(...others.map(([, v]) => v));
  check(
    "Canal 99: Tito es el jefe final",
    sat.first.tito <= 0.6 && sat.first.tito < easiest,
    "el aprendiz le gana a la primera " +
      pct(sat.first.tito) +
      " · al más difícil de los demás " +
      pct(easiest),
  );
  check(
    "Canal 99: más puntería, más programaciones",
    sat.novato < sat.aprendiz && sat.aprendiz < sat.experto,
    "novato " + pct(sat.novato) + " < aprendiz < experto " + pct(sat.experto),
  );
  check(
    "Canal 99: el premio sale de lo que jugaste y los ocho se alcanzan",
    sat.outside === 0 && sat.eight.reached === 1 && sat.eight.mean <= 30,
    sat.prizes +
      " premios, " +
      sat.outside +
      " fuera de la programación · los 8 en " +
      sat.eight.mean.toFixed(1) +
      " programaciones (aprendiz, media)",
  );
  // The camera refits before every shot (fase 66 asked whether that breaks
  // the muscle memory). Measured: the lip you aim at moves between two shots
  // of yours as much as with a camera that never moves, counted in tazos on
  // screen; holding the frame moves it more. Refitting must stay that way.
  check(
    "Canal 99: reencuadrar entre tiros no mueve el blanco más que una cámara fija",
    sat.cam.fit.tazos <= sat.cam.fixed.tazos * 1.15,
    "el borde se mueve " +
      sat.cam.fit.tazos.toFixed(2) +
      " radios de tazo entre tus tiros (cámara fija " +
      sat.cam.fixed.tazos.toFixed(2) +
      ", sostener el encuadre " +
      sat.cam.held.tazos.toFixed(2) +
      ") · se reencuadra en " +
      pct(sat.cam.fit.moved) +
      " de los tiros",
  );
  for (const who in rivals)
    console.log(
      `  ${who}: ${pct(s[who].rate)} por tiro · ${s[who].flips.toFixed(2)} volteos`,
    );
  process.exitCode = failed ? 1 : 0;
}
