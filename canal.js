// Canal 99 · TeleTazos. A channel that showed up one Saturday in 1999: each
// show is a match with one twist, and beating the whole schedule wins one
// lenticular tazo that comes out of nothing else. Pure logic, no DOM.
import { PACKED, roster } from "./collection.js";
import { cpu } from "./rules.js";
import { turn } from "./camera.js";

// The eight prizes, IDs 48–55, one per show.
export const SERIES = roster[6];
// Every episode but Tito's ends here, counting both sides.
export const SHOTS = 12;
// Tito: three mangas of three shots a side.
export const MANGAS = 3;
export const PER_MANGA = 3;
// The short schedule of this first cut: the opener, then the host.
export const TOUR = ["pancho", "tito"];

export const shows = {
  pancho: {
    id: 48,
    hour: "07:00",
    name: "Súper Pancho",
    host: "Pancho",
    quote: "¡Yo me encargo!",
    rule: "Pancho siempre tira con todo. Piensa dónde van a quedar los sueltos.",
    discs: 9,
    // Full power, wild aim: the scatter comes from the throw, not from luck.
    style: { aim: 0.55, power: [0.94, 1], tilt: [0.35, 0.95], spread: 0.5 },
    lines: {
      start: ["¡Yo me encargo!", "¡Ningún cartero me detiene!"],
      throw: ["¡Ahí va el cañonazo!", "¡Con todo!", "¡Orejas arriba!"],
      capture: ["¡Justicia salchicha!", "¡Así se hace en Ciudad Pancho!"],
      miss: ["¡Fue culpa del cartero!", "Eso… era parte del plan."],
      yours: ["¡Un villano con suerte!", "¡No me hagas enojar!"],
      win: ["¡La ciudad está a salvo otra vez!"],
      lose: ["¡Volveré! …después de mi siesta."],
    },
  },
  tito: {
    id: 55,
    hour: "10:30",
    name: "El Show de Tito",
    host: "Tito",
    quote: "¡Qué bien tiras! ¿Me enseñas otra vez?",
    rule: "Tres mangas de tres tiros, sin repetir. En la primera, Tito copia tu último tiro.",
    discs: 7,
    style: { aim: 0.3, power: [0.6, 0.74], tilt: [0.55, 0.9] },
    lines: {
      start: ["¡Bienvenidos al show!", "¡Qué emoción, ya llegaste!"],
      throw: ["¡A ver si me sale como a ti!", "¡Mira, mira!"],
      capture: ["¡Me salió! ¡Gracias, maestro!", "¡Aplausos, público!"],
      miss: ["¡Ups! Corte a comerciales…", "Eso no salió en el ensayo."],
      yours: ["¡Qué bien tiras!", "¡Repítelo para la cámara!"],
      win: ["¡Gracias por sintonizar!"],
      lose: ["¡Qué bien tiras! ¡Hasta el próximo sábado!"],
    },
  },
};
// Tito's three mangas, in order.
export const mangas = [
  { name: "Repetición", note: "Tito copia tu tiro" },
  { name: "Zapping", note: "Tito tira como Pancho" },
  { name: "Fin de transmisión", note: "sin trucos" },
];

// Seeded randomness whose cursor lives in the saved match (mulberry32), so a
// reload or a revancha replays the same choices.
export function draw(box) {
  box.s = (box.s + 0x6d2b79f5) | 0;
  let t = box.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const stream = (box) => () => draw(box);

export const canalOf = (s) =>
  (s.canal ??= { tours: 0, wins: 0, found: [], tour: null, prize: null });

// A new schedule. The seed fixes every pile and every volado in it.
export function tune(s, seed) {
  const c = canalOf(s);
  c.tours++;
  c.tour = {
    id: c.tours,
    seed: seed | 0,
    eps: [...TOUR],
    at: 0,
    rematch: true,
  };
  return c.tour;
}
export const showing = (t) => shows[t.eps[t.at]];
// Borrowed tazos: nothing on this table belongs to anyone.
export function pile(seed, n) {
  const box = { s: seed };
  return Array.from({ length: n }, () => ({
    id: Math.floor(draw(box) * PACKED),
    k: draw(box) < 0.15 ? 1 : 0,
    play: true,
  }));
}
const seedOf = (t) => (t.seed + 7919 * (t.at + 1)) | 0;
// The episode on now, as a match. A revancha rebuilds exactly this.
export function episode(t) {
  const ep = t.eps[t.at],
    show = shows[ep],
    seed = seedOf(t),
    box = { s: seed ^ 0x5bd1e995 },
    // Tito always lets you open; the rest is a volado.
    first = ep === "tito" ? 0 : draw(box) < 0.5 ? 0 : 1;
  return {
    real: false,
    table: pile(seed, show.discs),
    won: [[], []],
    turn: first,
    first,
    canal: {
      ep,
      tour: t.id,
      seed,
      box,
      shots: 0,
      duel: null,
      sides: [],
      ...(ep === "tito"
        ? { tito: { manga: 0, shots: [0, 0], pts: [0, 0], mangas: [0, 0] } }
        : {}),
    },
  };
}
// A fresh pile identical to the one the episode started with.
export const refill = (m) => pile(m.canal.seed, shows[m.canal.ep].discs);

// Book-keeping once a shot has been resolved by take(): who threw and how
// many flipped. Returns what the table needs next: "go" (same table),
// "refill" (a fresh identical pile) or "end" (canal.winner is set).
export function resolve(m, who, n) {
  const c = m.canal;
  if (c.duel) {
    c.duel.got[who] = n;
    m.turn = 1 - who;
    const [a, b] = c.duel.got;
    if (a == null || b == null) return "refill";
    if (a !== b) {
      c.duel = null;
      return decide(m, a > b ? 0 : 1);
    }
    // Still tied: another pair, you first.
    c.duel.got = [null, null];
    m.turn = 0;
    return "refill";
  }
  if (c.tito) {
    const t = c.tito;
    t.shots[who]++;
    t.pts[who] += n;
    // No automatic repeats on Tito's show: strictly one and one.
    m.turn = 1 - who;
    if (t.shots[0] < PER_MANGA || t.shots[1] < PER_MANGA)
      return m.table.length ? "go" : "refill";
    return t.pts[0] === t.pts[1]
      ? tie(m)
      : decide(m, t.pts[0] > t.pts[1] ? 0 : 1);
  }
  c.shots++;
  if (m.table.length && c.shots < SHOTS) return "go";
  const [a, b] = m.won.map((w) => w.length);
  return a === b ? tie(m) : decide(m, a > b ? 0 : 1);
}
// One shot a side on identical piles until someone flips more.
function tie(m) {
  m.canal.duel = { got: [null, null] };
  m.turn = 0;
  return "refill";
}
function decide(m, w) {
  const c = m.canal;
  if (!c.tito) {
    c.winner = w;
    return "end";
  }
  const t = c.tito;
  t.mangas[w]++;
  // All three mangas are always played.
  if (t.manga === MANGAS - 1) {
    c.winner = t.mangas[0] > t.mangas[1] ? 0 : 1;
    return "end";
  }
  t.manga++;
  t.shots = [0, 0];
  t.pts = [0, 0];
  // The last manga opens with whoever is behind; a volado if level.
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

// The host as the rest of the game sees a rival.
export function host(m) {
  const show = shows[m.canal.ep],
    zapping = m.canal.tito?.manga === 1 && !m.canal.duel;
  return {
    name: show.host,
    launcher: { id: show.id, k: 0 },
    ...(zapping ? shows.pancho.style : show.style),
  };
}
// Your throw as you meant it, before your hand's error: the world point, the
// world angle, power and tilt. Tito copies this; the side feeds his remarks.
export function remember(m, x, z, p, a, tilt, yaw, side) {
  const c = m.canal,
    w = turn({ x, y: 0, z }, -yaw);
  c.gesture = { x: w.x, z: w.z, angle: a + yaw, p, tilt };
  c.sides = [...c.sides.slice(-2), side];
}
// The same throw from across the circle: mirrored through the centre, in the
// thrower's frame at the current camera yaw. It meets today's table.
export function mirror(g, yaw) {
  const l = turn({ x: -g.x, y: 0, z: -g.z }, yaw);
  return [l.x, l.z, g.p, g.angle + Math.PI - yaw, g.tilt];
}
// The host's throw: Tito's repetición copies you; anyone else throws like a
// rival, Pancho with a wild angle on top.
export function hostThrow(m, coords, yaw) {
  const c = m.canal,
    r = stream(c.box),
    style = host(m);
  if (c.tito?.manga === 0 && !c.duel && c.gesture) {
    const [x, z, p, a, tilt] = mirror(c.gesture, yaw);
    // He copies the gesture; his hand still shakes like anyone's.
    return [x + (r() - 0.5) * 0.3, z + (r() - 0.5) * 0.3, p, a, tilt];
  }
  const [x, z, p, a, tilt] = cpu(coords, r, style);
  return [x, z, p, a + (r() - 0.5) * (style.spread ?? 0), tilt];
}
// What the host says. Tito only remarks on what really happened.
export function say(m, event, r = Math.random) {
  const c = m.canal,
    s = c.sides;
  if (c.ep === "tito" && event === "yours" && s.length >= 2) {
    const [a, b] = s.slice(-2);
    if (a === b && a)
      return a < 0
        ? "¡Otra vez por la izquierda!"
        : "¡Otra vez por la derecha!";
  }
  if (c.ep === "tito" && event === "yours" && c.gesture?.p > 0.9)
    return "¡Uy, con todo! ¿Así se hace?";
  const list = shows[c.ep].lines[event] ?? shows[c.ep].lines.start;
  return list[Math.floor(r() * list.length)];
}

// After a won episode: the next show, or null once Tito is beaten.
export function advance(s) {
  const t = canalOf(s).tour;
  t.at++;
  return t.at < t.eps.length ? showing(t) : null;
}
// A loss spends the one revancha of the schedule; a second one ends it.
export function lose(s) {
  const c = canalOf(s),
    t = c.tour;
  if (t?.rematch) {
    t.rematch = false;
    return "rematch";
  }
  c.tour = null;
  return "off";
}
// Which design comes out of the bag: any of the eight, even shows you did not
// see. The first three wins prefer designs you have never had.
export function pick(c, r = Math.random) {
  const unseen = SERIES.filter((id) => !c.found.includes(id)),
    pool = c.wins < 3 && unseen.length ? unseen : SERIES;
  return pool[Math.floor(r() * pool.length)];
}
// Beating Tito: the prize is decided and stored in one write, tied to the
// schedule. Asking again for the same schedule returns the same tazo.
export function award(s, now, r = Math.random) {
  const c = canalOf(s),
    t = c.tour;
  if (!t) return c.prize;
  const id = pick(c, r),
    d = { id, k: 0, uid: s.next++, got: { how: "canal", at: now } };
  s.bag.push(d);
  if (!c.found.includes(id)) c.found.push(id);
  c.wins++;
  c.prize = { tour: t.id, uid: d.uid, opened: false };
  c.tour = null;
  return c.prize;
}
