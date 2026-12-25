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
// Two shows from each block, by the clock, then Tito. Shows not built yet are
// simply not drawn.
export const GROUPS = [
  ["pancho", "mugre", "chicas"],
  ["mandibula", "rocco", "profesor", "gallo"],
];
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
  mugre: {
    id: 49,
    hour: "07:30",
    name: "Mugre y Pelusa",
    host: "Mugre",
    // They share the score and take turns, even when the side repeats.
    hosts: ["Mugre", "Pelusa"],
    quote: "¡Era mi turno, animal!",
    rule: "Dos torres. Mugre y Pelusa se turnan y cada uno va por los de su torre: déjale al que sigue el tiro incómodo.",
    discs: 8,
    style: { aim: 0.4, power: [0.55, 0.8], tilt: [0.45, 1] },
    lines: {
      start: ["¡Era mi turno, animal!", "Pelusa, no estornudes."],
      throw: ["¡Me toca a mí!", "¡Quítate, cucaracha!"],
      capture: ["¡Pa' mi torre!", "¡Toma, mugroso!"],
      miss: ["¡Fue culpa de Pelusa!", "¡Me empujaste!"],
      yours: ["¡Oye, ese era de mi torre!", "¡Nos estás despeinando!"],
      win: ["¡Ganamos! Ahora sí, a bañarse… no."],
      lose: ["Esto pasa por compartir marcador."],
    },
  },
  mandibula: {
    id: 51,
    hour: "08:30",
    name: "Capitán Mandíbula",
    host: "Mandíbula",
    quote: "¡A morder el pavimento!",
    rule: "Tres tazos traen escudo. El primer golpe directo lo rompe y ese tazo no cuenta en ese tiro.",
    discs: 7,
    shields: 3,
    style: { aim: 0.35, power: [0.7, 0.9], tilt: [0.4, 0.9] },
    lines: {
      start: ["¡A morder el pavimento!", "¡Escudos arriba, marineros!"],
      throw: ["¡Mordida de acero!", "¡Al ataque!"],
      capture: ["¡Ñam!", "¡Eso es músculo!"],
      miss: ["¡El pececito me distrajo!", "¡Marea alta!"],
      yours: ["¡Mi blindaje!", "¡Imposible, era cromo!"],
      win: ["¡El mar es mío!"],
      lose: ["¡Me retiro a la base submarina!"],
    },
  },
  profesor: {
    id: 53,
    hour: "09:30",
    name: "Profesor Desastre",
    host: "Profesor",
    quote: "¡Estadísticamente insignificante!",
    rule: "Cada ronda marca un tazo. Si sigue en la mesa al cerrar la ronda, aparece una copia que también vale punto.",
    discs: 7,
    copies: 3,
    style: { aim: 0.3, power: [0.55, 0.75], tilt: [0.5, 0.95] },
    lines: {
      start: ["¡Estadísticamente insignificante!", "Casimiro, ¡calcula!"],
      throw: ["Ángulo de 37 grados…", "¡Según mis cálculos!"],
      capture: ["¡Como predijo la fórmula!", "¡Ciencia!"],
      miss: ["Casimiro, ¿sumaste mal otra vez?", "Margen de error."],
      yours: ["¡Una anomalía!", "Eso no estaba en el modelo."],
      win: ["¡La ciencia triunfa!"],
      lose: ["Repetiremos el experimento."],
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
  const c = canalOf(s),
    box = { s: seed | 0 },
    // The very first schedule opens with Pancho, the friendliest show.
    keep = c.tours === 0 ? "pancho" : null,
    two = (group) => {
      const pool = group.filter((ep) => shows[ep]),
        out = pool.includes(keep) ? [keep] : [];
      while (out.length < Math.min(2, pool.length)) {
        const rest = pool.filter((ep) => !out.includes(ep));
        out.push(rest[Math.floor(draw(box) * rest.length)]);
      }
      return out;
    },
    eps = GROUPS.flatMap(two).sort((a, b) =>
      shows[a].hour.localeCompare(shows[b].hour),
    );
  c.tours++;
  c.tour = {
    id: c.tours,
    seed: seed | 0,
    eps: [...eps, "tito"],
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
    table: dress(ep, seed),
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
      ...(ep === "mugre" ? { mp: 0 } : {}),
      ...(ep === "profesor" ? { turns: 0, copies: 0 } : {}),
      ...(ep === "tito"
        ? { tito: { manga: 0, shots: [0, 0], pts: [0, 0], mangas: [0, 0] } }
        : {}),
    },
  };
}
// The show's pile with its marks: two towers, shields or the first target.
// Seeded, so a refill or a tiebreak gets the identical pile.
export function dress(ep, seed) {
  const show = shows[ep],
    table = pile(seed, show.discs),
    box = { s: seed ^ 0x2545f491 },
    some = (n) => {
      const idx = [...table.keys()];
      return Array.from(
        { length: n },
        () => idx.splice(Math.floor(draw(box) * idx.length), 1)[0],
      );
    };
  if (ep === "mugre")
    table.forEach((d, i) => (d.tower = i < show.discs / 2 ? 0 : 1));
  for (const i of some(show.shields ?? 0)) table[i].shield = true;
  if (show.copies) table[some(1)[0]].mark = true;
  return table;
}
// A fresh pile identical to the one the episode started with.
export const refill = (m) => dress(m.canal.ep, m.canal.seed);
// Where a fresh pile stands: one tower in the middle, or Mugre's two.
export function spots(m) {
  if (m.canal?.ep !== "mugre") return undefined;
  const level = [0, 0];
  return m.table.map((d) => ({
    x: d.tower ? 1.5 : -1.5,
    z: 0,
    level: level[d.tower]++,
  }));
}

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
  // Mugre and Pelusa swap after each of their throws, repeats included.
  if (c.mp != null && who === 1) c.mp = 1 - c.mp;
  if (c.turns != null && m.turn !== who) round(m);
  if (m.table.length && c.shots < SHOTS) return "go";
  const [a, b] = m.won.map((w) => w.length);
  return a === b ? tie(m) : decide(m, a > b ? 0 : 1);
}
// Profesor Desastre: a round closes every second change of turn. A marked
// tazo still on the table asks for a copy (the game finds the room), and a
// new original is marked.
function round(m) {
  const c = m.canal;
  if (++c.turns % 2) return;
  const marked = m.table.findIndex((d) => d.mark);
  if (marked >= 0) {
    if (c.copies < shows.profesor.copies) {
      const { id, k } = m.table[marked];
      c.spawn = { id, k, play: true, copy: true };
    }
    m.table[marked].mark = false;
  }
  const originals = [...m.table.keys()].filter((i) => !m.table[i].copy);
  if (originals.length)
    m.table[originals[Math.floor(draw(c.box) * originals.length)]].mark = true;
}
// Room for the copy: the first free point inside the circle, from a seeded
// start. null when there is none: no copy this round.
export function room(m, at, r, ring) {
  const c = m.canal,
    start = draw(c.box) * 2 * Math.PI;
  for (const d of [0.6, 0.45, 0.75, 0.3, 0.9])
    for (let k = 0; k < 12; k++) {
      const a = start + (k * Math.PI) / 6,
        p = { x: Math.cos(a) * d * ring, z: Math.sin(a) * d * ring };
      if (at.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 2 * r + 0.1))
        return p;
    }
  return null;
}
// The copy found its place (or not): it counts against the three either way
// only when it lands.
export function placed(m, ok) {
  const c = m.canal;
  if (ok) {
    m.table.push(c.spawn);
    c.copies++;
  }
  c.spawn = null;
}
// Capitán Mandíbula: the launcher's first direct contact in a shot. A shield
// there breaks; that tazo cannot score on this shot.
export function struck(m, i) {
  const c = m.canal;
  if (c.hit) return;
  c.hit = true;
  if (m.table[i]?.shield) c.broke = i;
}
// The shot's flips minus the one under a shield just broken. Returns the
// indices that score and, if it had flipped, the one to turn face up again.
export function spare(m, ids) {
  const c = m.canal,
    b = c.broke;
  c.hit = false;
  c.broke = null;
  if (b == null) return { ids, back: null };
  m.table[b].shield = false;
  return { ids: ids.filter((i) => i !== b), back: ids.includes(b) ? b : null };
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
    name: show.hosts?.[m.canal.mp] ?? show.host,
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
  // Mugre and Pelusa each go for their own tower while it lasts.
  let aim = coords;
  if (c.mp != null) {
    const own = coords.filter((_, i) => m.table[i]?.tower === c.mp);
    if (own.length) aim = own;
  }
  const [x, z, p, a, tilt] = cpu(aim, r, style);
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
