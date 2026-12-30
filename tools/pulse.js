// How much of a throw is the hand and how much is luck (ADR 0009), on the
// real gesture (src/match/gesture.js) and the real engine: balance.js aims in
// world units and never goes through the finger. Used by `npm run balance`
// and `balance:quick`; every number is seeded, so two runs agree.
//
// The hands are assumptions, not data from players: a fingertip lands a tap
// within 1.5–2 mm (~10–12 px), which is the casual one, and the rest scale
// down from there.
import { flick, aim, grip, release } from "../src/match/gesture.js";
import { CY } from "../src/match/camera.js";
import { createMatch } from "../src/match/encounter.js";
import { open } from "../src/match/engine.js";
import { normal, ready } from "../src/match/physics.js";
import { regroup } from "../src/match/rules.js";
import { stroke } from "../src/match/stroke.js";
import { encounters } from "../src/modes/calle/encounters.js";
import { seeded } from "../src/rng.js";

await ready;

// The screen of the campaign's camera (campaign.js frame), in CSS px.
const W = 390,
  H = 844,
  SCALE = { w: 0.16, h: 0.075 },
  ROOM = { w: 0.94, h: 0.44, rim: 2.9 },
  // Screen height of a unit of depth, and where the held tazo waits.
  TILTED = 0.8,
  HELD = { y: 12, down: 0.742, back: 7.2 };
// off: where the finger ends (px, sd); speed: how even its flick is (sd of
// its logarithm); start: where it lands to grip (px, sd). All three aim at
// the near lip at medium force, half on edge.
export const hands = {
  casual: { off: 11, speed: 0.22, start: 16 },
  bueno: { off: 7, speed: 0.14, start: 10 },
  experto: { off: 4, speed: 0.08, start: 6 },
};
const GOAL = { lip: 0.87, power: 0.62, y: 665 };
// gesture.js, the other way round: finger to ring and speed to force.
const REACH = { top: 0.69, knee: 0.19, slow: 0.35, across: 0.11, gain: 1.5 },
  SIDE = 1.25,
  FORCE = { rest: 0.24, gain: 0.47 };
const FLICK = { hz: 60, ramp: 0.04, floor: 6 },
  SECOND = 1000,
  // A finger that has not travelled this far (px) still settles its grip.
  STILL = 16;

const gauss = (r) =>
  Math.sqrt(2 * -Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const spread = (xs) => {
  const m = mean(xs);
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1);
};

// game.js view.fit() with the camera unturned.
function frame(pts) {
  const [xs, zs] = ["x", "z"].map((k) => pts.map((q) => q[k])),
    size = (v) => Math.max(...v) - Math.min(...v),
    mid = (v) => (Math.max(...v) + Math.min(...v)) / 2;
  return {
    X: mid(xs),
    Z: mid(zs),
    S: Math.min(
      W * SCALE.w,
      H * SCALE.h,
      (W * ROOM.w) / (size(xs) + ROOM.rim),
      (H * ROOM.h) / (size(zs) + ROOM.rim),
    ),
  };
}
// How far up a finger goes for the ring to reach height y on screen.
function travel(y) {
  const up = H * REACH.top - y,
    knee = H * REACH.knee,
    far = knee + H * REACH.across;
  if (up <= knee) return up / REACH.gain;
  if (up <= far) return (knee + (up - knee) / REACH.slow) / REACH.gain;
  return (knee + (H * REACH.across) / REACH.slow + up - far) / REACH.gain;
}
// The pointer events of a straight flick, and what game.js makes of them.
function flicked({ x, y, dx, dy, speed }, phase) {
  const { ramp, hz } = FLICK,
    lead = (speed * ramp) / 2,
    T =
      dy > lead
        ? ramp + (dy - lead) / speed
        : Math.sqrt((2 * dy * ramp) / speed),
    done = (t) =>
      (t < ramp ? (speed * t * t) / (2 * ramp) : lead + speed * (t - ramp)) /
      dy,
    at = (t) => ({
      clientX: x + dx * done(t),
      clientY: y - dy * done(t),
      timeStamp: SECOND * t,
    }),
    times = [];
  for (let t = phase / hz; t < T; t += 1 / hz) if (t > 0) times.push(t);
  const down = at(0),
    samples = [];
  let anchor = down,
    hand = grip(x, y, W, H),
    target = null;
  flick(samples, down, H);
  for (const e of [...times, T].map(at)) {
    const up = down.clientY - e.clientY;
    if (!target && Math.abs(up) < STILL) {
      anchor = e;
      hand = grip(e.clientX, y, W, H);
    }
    const t = aim(e.clientX - anchor.clientX, up, e.timeStamp, W, H),
      v = flick(samples, e, H);
    target = t && release(t, hand, v, W, H);
  }
  return target && { ...target, origin: hand.origin };
}
// What a hand means to throw at the table `pts`, as game.js hands it to the
// engine: the near lip of the top tazo, with the hand's own error. who: one
// of `hands`, or a hand like them.
export function meant(who, pts, r) {
  const h = hands[who] ?? who,
    { X, Z, S } = frame(pts),
    t = pts.reduce((a, b) => (b.y > a.y ? b : a)),
    ring = H * CY + (t.z + GOAL.lip * t.r - Z) * TILTED * S,
    pace = ((GOAL.power - FORCE.rest) / FORCE.gain) * H;
  for (;;) {
    const to = flicked(
      {
        x: W / 2 + gauss(r) * h.start,
        y: GOAL.y + gauss(r) * h.start,
        dx: ((t.x - X) * S) / SIDE + gauss(r) * h.off,
        dy: Math.max(FLICK.floor, travel(ring) + gauss(r) * h.off),
        speed: pace * Math.exp(gauss(r) * h.speed),
      },
      r(),
    );
    // Too short to be a throw: the game cancels it and the player tries again.
    if (!to) continue;
    return {
      x: X + (to.x - W / 2) / S,
      z: Z + (to.y - H * CY) / (TILTED * S),
      p: to.power,
      angle: to.angle,
      tilt: to.tilt,
      stroke: stroke(to.tilt),
      kind: 0,
      pos: {
        x: X + (to.origin - W / 2) / S,
        y: HELD.y,
        z: Z + (((HELD.down - CY) * H) / S + HELD.back) / TILTED,
      },
    };
  }
}

// The full run's gate (balance.js): matches per hand, and the most the shake
// may explain of what a medium throw flips.
export const PULSE = { games: 150, luck: 0.4 };

const SEED = 9100,
  STEP = 7919;
// A street match: a hand against Chuy, or against the same hand (mirror).
// each(m, intent): before every shot of the hand that opens on the near side.
export function match(who, k, { mirror = false, each } = {}) {
  const [a, b, shake] = [0, 1, 2].map((i) => seeded(SEED + STEP * k + i)),
    e0 = encounters.chuy,
    first = k % 2,
    m = createMatch(e0, {
      table: Array.from({ length: e0.table.pile.n }, () => ({ id: 0, k: 0 })),
      first,
    }),
    e = open(m, { encounter: e0 }),
    shots = [0, 0],
    hits = [0, 0];
  for (;;) {
    e.ready();
    const side = m.turn,
      own = !side || mirror,
      intent = own ? meant(who, e.pieces(), side ? b : a) : e.cpu({ rand: b });
    if (!side) each?.(m, intent);
    const res = e.run(e.throw(intent, own ? shake : null));
    shots[side]++;
    if (res.n) hits[side]++;
    if (res.next === "end") break;
    // A dry spell: the pile goes back up, as the game offers.
    if (!regroup(m)) continue;
    m.dry = 0;
    m.positions = null;
    e.rebuild();
  }
  e.close();
  return { first, shots, hits, won: m.won.map((w) => w.length) };
}

// Where the spread of what shots flip comes from, as shares of the whole:
// rows[table][stroke][shake] → { luck, hand, table }. A stroke's mean still
// carries some luck, and a table's some of both: it is taken off.
export function shares(rows) {
  const strokes = rows[0].length,
    shakes = rows[0][0].length,
    cells = rows.map((t) => t.map(mean)),
    luck = mean(rows.flat().map(spread)),
    inTable = mean(cells.map(spread)),
    hand = Math.max(0, inTable - luck / shakes),
    table = Math.max(0, spread(cells.map(mean)) - inTable / strokes),
    all = luck + hand + table || 1;
  return { luck: luck / all, hand: hand / all, table: table / all };
}
// The share of what a shot flips that comes from the shake, and not from the
// hand or the table: the same table, `strokes` tries of the hand and
// `shakes` of luck for each. Tables as they come up in real matches.
// from: the first match, for another sample.
export function weight(
  who,
  { tables = 24, strokes = 8, shakes = 6 } = {},
  from = 0,
) {
  const seen = [];
  for (let k = from; seen.length < tables; k++) {
    const mine = [];
    match(who, k, {
      each: (m) =>
        mine.push(structuredClone({ table: m.table, positions: m.positions })),
    });
    if (mine.length) seen.push(mine[k % mine.length]);
  }
  // A stream of its own: SEED is the hand's of the first match above.
  const r = seeded(SEED - 1 + STEP * from),
    rows = seen.map((t) => {
      const m = { ...t, won: [[], []], turn: 0 },
        e = open(m),
        pts = e.pieces(),
        tries = Array.from({ length: strokes }, () => {
          const intent = meant(who, pts, r);
          return Array.from({ length: shakes }, () => {
            e.fire(e.throw(intent, r));
            while (!e.step());
            return e.world.pieces.filter((b) => normal(b) < 0).length;
          });
        });
      e.close();
      return tries;
    });
  return shares(rows).luck;
}
// How a hand does against Chuy, and how often the side that throws second
// ends a match without a throw (the opener never repeats: it must be never).
export function against(who, games, from = 0) {
  const all = Array.from({ length: games }, (_, k) => match(who, from + k)),
    sum = (f) => all.reduce((a, g) => a + f(g), 0);
  return {
    hit: sum((g) => g.hits[0]) / sum((g) => g.shots[0]),
    wins: sum((g) => (g.won[0] > g.won[1] ? 1 : 0)) / games,
    unthrown: sum((g) => (g.shots[1 - g.first] ? 0 : 1)),
  };
}
// Between two equal hands, how often whoever opens wins (ties apart).
export function opener(who, games) {
  const all = Array.from({ length: games }, (_, k) =>
      match(who, k, { mirror: true }),
    ).filter((g) => g.won[0] !== g.won[1]),
    won = all.filter((g) => g.won[g.first] > g.won[1 - g.first]);
  return won.length / all.length;
}
