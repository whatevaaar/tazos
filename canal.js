// Canal 99 · TeleTazos. A channel that showed up one Saturday in 1999: each
// show is a match with one twist, and beating the whole schedule wins one
// lenticular tazo that comes out of nothing else. Pure logic, no DOM.
import { PACKED, roster } from "./collection.js";
import { cpu } from "./rules.js";
import { turn } from "./camera.js";

// The eight prizes, IDs 48–55, one per show. The family page also holds
// MEMENTO, the farewell piece, which is never drawn as a prize.
export const SERIES = roster[6].slice(0, 8);
export const MEMENTO = 56;
// Every episode but Tito's: SIDE turns a side, alternated. A turn is one
// shot; a flip earns another one free, without spending a turn of yours or
// eating one of the rival's, but never more than RUN shots in a row. Before
// (fase 62) twelve shots were shared, and whoever won the volado could take
// half the match with one streak before the other side threw.
export const SIDE = 6;
export const RUN = 3;
// Turns spent by each side. Saves from before fase 62 kept one shared count.
export function spent(m) {
  const c = m.canal;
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
export const left = (m, i) => SIDE - spent(m)[i];
// Which turn of SIDE the side to throw is on, whether this shot is a free
// one earned by a flip, and which of the RUN - 1 free ones it is.
export function turnOf(m) {
  const free = !!m.canal.free;
  return {
    // Fase 67: a flip on Relámpago's turn on the house spent nothing, so
    // its free shot read «TIRO 0/6»; it is still your first turn.
    n: Math.max(1, Math.min(SIDE, spent(m)[m.turn] + (free ? 0 : 1))),
    free,
    extra: free ? Math.min(RUN - 1, m.canal.run ?? 1) : 0,
  };
}
// Continuous fraction of take B. Fully visible at roughly 20 degrees.
const FLAT = 0.08,
  SHARP = 0.34;
export function lens({ x, y, z, w }) {
  // World up in the tazo's own frame: its sideways part is the tilt.
  const sin = Math.hypot(2 * (x * y + w * z), 2 * (y * z - w * x)),
    k = (Math.min(1, sin) - FLAT) / (SHARP - FLAT);
  return Math.max(0, Math.min(1, k));
}
// Tito: best of three mangas, three shots a side each.
export const MANGAS = 3;
export const PER_MANGA = 3;
// Two shows from each block, by the clock, then Tito. Shows not built yet are
// simply not drawn.
export const GROUPS = [
  ["pancho", "mugre", "chicas"],
  ["mandibula", "rocco", "profesor", "gallo"],
];
// Styles are tuned on the real physics. Fase 66: on whole Saturdays with
// every rule, the revancha and the commercials (`npm run campaign`), a
// player who aims at the lip but is unsure of force and tilt (the aprendiz)
// finishes about 45% of schedules, winning 65-75% of shows at the first try.
// Only the aim spread moved (fase 61's values x1.1-1.9: Profesor and Rocco
// were the walls, Chicas the softest); with fase 61's, 31% finished, and 18%
// once Dinamita stopped flipping two. Before fase 61 every host but Pancho
// out-threw Lola and the run was nearly unwinnable.

export const shows = {
  pancho: {
    id: 48,
    hour: "07:00",
    name: "Súper Pancho",
    host: "Pancho",
    quote: "¡Yo me encargo!",
    rule: "Pancho siempre tira con todo: la torre sale volando por toda la mesa.",
    discs: 9,
    // Full power, wild aim: the scatter comes from the throw, not from luck.
    style: { aim: 1.25, power: [0.94, 1], tilt: [0.35, 0.95], spread: 0.5 },
    lines: {
      start: ["¡Yo me encargo!", "¡Ningún cartero me detiene!"],
      throw: ["¡Ahí va el cañonazo!", "¡Con todo!", "¡Orejas arriba!"],
      capture: ["¡Justicia salchicha!", "¡Así se hace en Ciudad Pancho!"],
      miss: ["¡Fue culpa del cartero!", "Eso… era parte del plan."],
      yours: ["¡Un villano con suerte!", "¡No me hagas enojar!"],
      win: ["¡La ciudad está a salvo otra vez!"],
      lose: ["¡Volveré! …después de mi siesta."],
      bye: "¡Ciudad Pancho te saluda! ¡Orejas arriba!",
    },
  },
  mugre: {
    id: 49,
    hour: "07:30",
    name: "Mugre y Pelusa",
    host: "Mugre",
    team: "Mugre y Pelusa",
    // They share the score and take turns, even when the side repeats.
    hosts: ["Mugre", "Pelusa"],
    quote: "¡Era mi turno, animal!",
    rule: "Dos torres, una para cada quien. Mugre y Pelusa se turnan cada tiro… y se pelean por él.",
    discs: 8,
    style: { aim: 1.15, power: [0.55, 0.8], tilt: [0.45, 1] },
    lines: {
      start: ["¡Era mi turno, animal!", "Pelusa, no estornudes."],
      throw: ["¡Me toca a mí!", "¡Quítate, cucaracha!"],
      capture: ["¡Pa' mi torre!", "¡Toma, mugroso!"],
      miss: ["¡Fue culpa de Pelusa!", "¡Me empujaste!"],
      yours: ["¡Oye, ese era de mi torre!", "¡Nos estás despeinando!"],
      win: ["¡Ganamos! Ahora sí, a bañarse… no."],
      lose: ["Esto pasa por compartir marcador."],
      bye: "—¡No limpies nada! —Por favor, sí limpia.",
    },
  },
  chicas: {
    id: 50,
    hour: "08:00",
    name: "Chicas del Apocalipsis",
    host: "Itzel",
    team: "Las Chicas",
    quote: "¡Por el poder de faltar a matemáticas!",
    rule: "Cada ronda manda otra chica, con poder para los dos: Itzel baja la gravedad, Vicky deja repetir un tiro y Nina jala los tazos al centro.",
    discs: 7,
    style: { aim: 0.88, power: [0.5, 0.8], tilt: [0.45, 1] },
    lines: {
      start: ["¡Por el poder de faltar a matemáticas!", "¡Transformación!"],
      throw: ["¡Rayo de recreo!", "¡Polvo de gis lunar!"],
      capture: ["¡Victoria escolar!", "¡Eso fue de diez!"],
      miss: ["¡Ay, se me corrió el delineador!", "¡Fue la profe!"],
      yours: ["¡Qué tramposa!", "¡Eso no se vale en el recreo!"],
      win: ["¡El apocalipsis puede esperar!"],
      lose: ["Mañana hay examen… y revancha."],
      bye: "¡Las tres te decimos: hasta el próximo apocalipsis!",
      vicky: ["¡Vicky, otra vez!", "¡Eso no pasó!"],
    },
  },
  mandibula: {
    id: 51,
    hour: "08:30",
    name: "Capitán Mandíbula",
    host: "Mandíbula",
    quote: "¡A morder el pavimento!",
    rule: "Tres tazos traen escudo de acero: el primer golpe solo lo estrella. Ya estrellado, cuenta como cualquiera.",
    discs: 7,
    shields: 3,
    style: { aim: 1.2, power: [0.7, 0.9], tilt: [0.4, 0.9] },
    lines: {
      start: ["¡A morder el pavimento!", "¡Escudos arriba, marineros!"],
      throw: ["¡Mordida de acero!", "¡Al ataque!"],
      capture: ["¡Ñam!", "¡Eso es músculo!"],
      miss: ["¡El pececito me distrajo!", "¡Marea alta!"],
      yours: ["¡Mi blindaje!", "¡Imposible, era cromo!"],
      win: ["¡El mar es mío!"],
      lose: ["¡Me retiro a la base submarina!"],
      bye: "¡Blindaje fuera! Fue un honor, cadete.",
    },
  },
  rocco: {
    id: 52,
    hour: "09:00",
    name: "Rocco de Barrio Bestial",
    host: "Rocco",
    quote: "¡Aquí se rueda con estilo, carnal!",
    rule: "Hay una pared al fondo. Si tu lanzador rebota en ella antes de tocar un tazo, lo que voltees vale doble.",
    discs: 7,
    walls: true,
    style: { aim: 1.15, power: [0.6, 0.85], tilt: [0.4, 0.95] },
    lines: {
      start: ["¡Aquí se rueda con estilo, carnal!", "¡A rodar!"],
      throw: ["¡Kickflip!", "¡Ollie, carnal!"],
      capture: ["¡Rifado!", "¡Eso es estilo!"],
      miss: ["Se me fue la tabla.", "Le faltó flow."],
      yours: ["Nada mal, morro.", "¡Ese tiro tiene barrio!"],
      win: ["¡El barrio manda!"],
      lose: ["Me la rifo mañana."],
      bye: "Nos vemos en la banqueta, compa.",
    },
  },
  profesor: {
    id: 53,
    hour: "09:30",
    name: "Profesor Desastre",
    host: "Profesor",
    quote: "¡Estadísticamente insignificante!",
    rule: "Cada ronda, el duplicador marca un tazo con la diana. Si sigue en la mesa al cerrar la ronda, sale una copia que también cuenta.",
    discs: 7,
    copies: 3,
    style: { aim: 1.15, power: [0.55, 0.75], tilt: [0.5, 0.95] },
    lines: {
      start: ["¡Estadísticamente insignificante!", "Casimiro, ¡calcula!"],
      throw: ["Ángulo de 37 grados…", "¡Según mis cálculos!"],
      capture: ["¡Como predijo la fórmula!", "¡Ciencia!"],
      miss: ["Casimiro, ¿sumaste mal otra vez?", "Margen de error."],
      yours: ["¡Una anomalía!", "Eso no estaba en el modelo."],
      win: ["¡La ciencia triunfa!"],
      lose: ["Repetiremos el experimento."],
      bye: "Conclusión: eres un desastre… ¡magnífico!",
    },
  },
  gallo: {
    id: 54,
    hour: "10:00",
    name: "Ultra Gallo Z",
    host: "Gallo",
    quote: "¡Todavía me queda el 97 % de mi poder!",
    rule: "En vez de tirar puedes cargar, hasta dos veces. Tu siguiente tiro suelta la carga y los tazos cercanos salen volando.",
    discs: 7,
    style: { aim: 0.85, power: [0.6, 0.85], tilt: [0.45, 0.95] },
    lines: {
      start: ["¡Todavía me queda el 97 % de mi poder!", "¡Kikirikí-ZETA!"],
      throw: ["¡Ultra picotazo!", "¡Plumas de fuego!"],
      capture: ["¡Mi hermano estaría orgulloso!", "¡Poder máximo!"],
      miss: ["Era solo el 3 % de mi poder.", "¡Entrenaré más!"],
      yours: ["¡Tienes poder oculto!", "¡Un rival digno!"],
      win: ["¡Hermano, voy por ti!"],
      lose: ["¡Volveré más fuerte, al 100 %!"],
      bye: "¡Poder máximo para ti, rival!",
      charge: ["¡Cargando poder!", "¡Aaaaah!"],
    },
  },
  tito: {
    id: 55,
    hour: "10:30",
    name: "El Show de Tito",
    host: "Tito",
    quote: "¡Qué bien tiras! ¿Me enseñas otra vez?",
    rule: "Lo mejor del sábado, al mejor de tres mangas: las dos primeras traen la regla de un programa que jugaste.",
    discs: 7,
    // Fase 69: the final boss throws the heaviest launcher there is, metal
    // (types[2] in physics.js: the radius of a plastic one, 2.5 times its
    // mass, little bounce), with the steadiest hand on the channel.
    // Aim 0.7 -> 0.55 with it: the aprendiz beat him ~69% at the first try
    // (fase 66); now about half (`npm run campaign`).
    launcher: 2,
    style: { aim: 0.55, power: [0.55, 0.72], tilt: [0.45, 1] },
    lines: {
      start: ["¡Bienvenidos al show!", "¡Qué emoción, ya llegaste!"],
      throw: ["¡A ver si me sale como a ti!", "¡Mira, mira!"],
      capture: ["¡Me salió! ¡Gracias, maestro!", "¡Aplausos, público!"],
      miss: ["¡Ups! Corte a comerciales…", "Eso no salió en el ensayo."],
      yours: ["¡Qué bien tiras!", "¡Repítelo para la cámara!"],
      win: ["¡Gracias por sintonizar!"],
      lose: ["¡Qué bien tiras! ¡Hasta el próximo sábado!"],
      bye: "Y así termina nuestra programación…",
    },
  },
};
// Fase 69: Tito's show is the review of your Saturday. Manga 1 plays the rule
// of one morning show you played, manga 2 the rule of one show of the second
// block, and the last one is always Fin de transmisión. Each rule is fitted
// to Tito's manga (three shots a side, one and one, a pile that refills,
// best of three):
// - pancho: Tito throws with everything (Pancho's power and wild angle, his
//   own aim).
// - mugre: the two towers. Tito is one host, so nobody takes turns.
// - chicas: Itzel and Nina hand the power over every round (one shot each):
//   Itzel, Nina, Itzel. Vicky is left out: taking a shot back would undo the
//   one and one, and a manga could never close early under her.
// - mandibula: three tazos with a steel shield, on every fresh pile.
// - rocco: the wall at the back; a bank shot counts double.
// - gallo: no button to charge (with three shots, charging would eat a
//   third of the manga): every shot, yours and his, goes out charged1.
// - Profesor is left out: his copy needs a round of two changes of turn and
//   a table that lasts, while Tito's pile refills as soon as it is empty and
//   each manga has only three rounds (the copy would rarely land, and the
//   early close would have to count copies per pile). He is never the only
//   show of his block (two of four are drawn), so manga 2 always has a rule.
// Before (fases 59-68) the mangas were Repetición (Tito copied your own last
// throw, mirrored: a boss exactly as good as you), Zapping (now the Pancho
// manga) and Fin de transmisión, the same three every Saturday.
export const FIN = "fin";
export const repaso = {
  pancho: { name: "Súper Pancho", note: "Tito tira con todo" },
  mugre: { name: "Mugre y Pelusa", note: "dos torres" },
  chicas: { name: "Las Chicas", note: "Itzel y Nina se pasan el poder" },
  mandibula: { name: "Capitán Mandíbula", note: "tres tazos con escudo" },
  rocco: { name: "Rocco", note: "de rebote vale doble" },
  gallo: { name: "Ultra Gallo Z", note: "todos los tiros salen cargados" },
  [FIN]: { name: "Fin de transmisión", note: "la tele se va apagando" },
};
// The three rules, from the schedule's seed and the shows it put on the air.
// A schedule always airs two shows of each block, so there is always one;
// a Tito alone (a direct call, the tests) draws from the whole block.
// Fase 71: Tito's revancha is a new review. The same seed draws on and, in
// each block, skips the show of the first try when there is another to play
// (with Profesor on the air the second block has only one: it repeats). The
// last manga is still Fin de transmisión. Seeded, and the match keeps its
// plan, so a reload mid-revancha never draws again.
export function plan(t, rerun = t.at != null && t.again === t.at) {
  const box = { s: Math.imul(t.seed | 0, 0x2f6b) ^ 0x7177a5 },
    pools = GROUPS.map((group) => {
      const pool = group.filter((ep) => repaso[ep]),
        aired = pool.filter((ep) => t.eps?.includes(ep));
      return aired.length ? aired : pool;
    }),
    pick = (from) => from[Math.floor(draw(box) * from.length)],
    first = pools.map(pick);
  if (!rerun) return [...first, FIN];
  return [
    ...pools.map((from, i) => {
      const fresh = from.filter((ep) => ep !== first[i]);
      return pick(fresh.length ? fresh : from);
    }),
    FIN,
  ];
}
// The rule on the table now: the show's own, or the one of Tito's manga.
export function rule(m) {
  const c = m?.canal;
  if (!c) return null;
  return c.tito ? (c.tito.plan?.[c.tito.manga] ?? FIN) : c.ep;
}
// Rocco's walls stand on his show and on a Tito manga with his rule.
export const walled = (m) => !!shows[rule(m)]?.walls;
// What a shot of n flips is worth: double off Rocco's wall on his manga of
// Tito's show (his own show keeps the doubles apart, in canal.bonus).
export const worth = (m, n) =>
  m.canal.tito && rule(m) === "rocco" && m.canal.bank ? 2 * n : n;
// Saves from before fase 69: a Tito match in progress had no plan. It gets
// the one its schedule draws now; the manga on the table goes on, with the
// new rule from its next pile.
export function upgrade(s) {
  const t = s?.canal?.tour;
  let changed = false;
  for (const m of [s?.active, s?.canal?.parked]) {
    const tito = m?.canal?.tito;
    if (!tito || tito.plan) continue;
    tito.plan = plan(
      t && t.id === m.canal.tour ? t : { seed: m.canal.seed, eps: [] },
    );
    changed = true;
  }
  return changed;
}

// Seeded randomness whose cursor lives in the saved match (mulberry32), so a
// reload replays the same choices (a revancha has its own seed: seedOf).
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

// The five shows a seed puts on the air, without tuning in: the guide shows
// them before you press Sintonizar. Only 12 schedules can open an account
// (Pancho first) and 18 come after, so two in a row were often the same
// (fase 63): a draw that repeats the last schedule draws again.
export function lineup(c, seed) {
  const box = { s: seed | 0 },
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
    once = () =>
      [...GROUPS.flatMap(two), "tito"].sort((a, b) =>
        shows[a].hour.localeCompare(shows[b].hour),
      );
  let eps = once();
  for (let k = 0; k < 8 && eps.join() === c.last?.join(); k++) eps = once();
  return eps;
}
// The seed the guide is showing, drawn when you open the channel and kept
// until you tune in, so the guide and the schedule you get are the same.
export function preview(c, r = Math.random) {
  c.next ??= Math.floor(r() * 2 ** 31);
  return lineup(c, c.next);
}
// A new schedule. The seed fixes every pile and every volado in it.
// Without a guide draw (a direct call) the seed is drawn here.
export function tune(
  s,
  seed = canalOf(s).next ?? Math.floor(Math.random() * 2 ** 31),
) {
  const c = canalOf(s),
    eps = lineup(c, seed);
  c.tours++;
  c.last = eps;
  delete c.next;
  c.tour = {
    id: c.tours,
    seed: seed | 0,
    eps,
    at: 0,
  };
  return c.tour;
}
// A show's side in words: the team on team shows, otherwise the host.
export const team = (ep) => shows[ep].team ?? shows[ep].host;
// How every show is won: the format, not the twist. Fase 68: said on the
// account's first cortinilla only, and always in the pause.
export function format(ep) {
  if (ep === "tito")
    return (
      "Gana dos mangas y se acaba. Cada manga: " +
      PER_MANGA +
      " tiros por lado, uno y uno, sin repetir."
    );
  return (
    SIDE +
    " tiros por lado. Si volteas, repites, hasta " +
    RUN +
    " seguidos. Gana quien voltee más."
  );
}
// Tito's HUD: which shot of the manga the side to throw is on.
export const titoTurn = (m) =>
  Math.min(PER_MANGA, m.canal.tito.shots[m.turn] + 1);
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
// The seed of the show on now: it fixes the pile and every draw of the host
// (aim, shot choices, charges, volados). Fase 73: a revancha is a new match,
// not a rerun. It used to rebuild the same pile and replay the same draws
// that had already beaten you; now it has its own seed, mixed from the first
// try's and just as fixed: the same schedule always gets the same revancha,
// and the match keeps it (canal.seed, canal.box), so a reload or «Salir y
// seguir después» never draws again. The first try's seed never changed.
export function seedOf(t) {
  const seed = (t.seed + 7919 * (t.at + 1)) | 0;
  return t.again === t.at
    ? Math.imul(seed ^ 0x3c6ef372, 0x2c1b3c6d) ^ 0x5bf0
    : seed;
}
// The episode on now, as a match. A revancha has its own pile and its own
// host draws (fase 73), and you open it.
export function episode(t) {
  const ep = t.eps[t.at],
    show = shows[ep],
    seed = seedOf(t),
    box = { s: seed ^ 0x5bd1e995 },
    coin = draw(box),
    // Tito always lets you open; the rest is a volado.
    first = ep === "tito" || t.again === t.at ? 0 : coin < 0.5 ? 0 : 1,
    // Tito's review of the Saturday; a revancha draws a new one (fase 71).
    review = ep === "tito" ? plan(t) : null;
  return {
    real: false,
    table: dress(ep, seed, review?.[0] ?? ep),
    won: [[], []],
    turn: first,
    first,
    canal: {
      ep,
      tour: t.id,
      seed,
      box,
      shots: [0, 0],
      duel: null,
      sides: [],
      ...(ep === "mugre" ? { mp: 0 } : {}),
      ...(ep === "profesor" ? { turns: 0, copies: 0 } : {}),
      ...(ep === "chicas"
        ? { turns: 0, used: [-1, -1], undo: [null, null] }
        : {}),
      ...(ep === "rocco" ? { bonus: [0, 0] } : {}),
      ...(ep === "gallo" ? { charge: [0, 0], armed: 0 } : {}),
      ...(ep === "tito"
        ? {
            tito: {
              manga: 0,
              shots: [0, 0],
              pts: [0, 0],
              mangas: [0, 0],
              plan: review,
            },
          }
        : {}),
    },
  };
}
// The show's pile with its marks: two towers, shields or the first target.
// Seeded, so a refill or a tiebreak gets the identical pile. as: the rule
// that marks it, when it is not the show's own (a manga of Tito's).
export function dress(ep, seed, as = ep) {
  const show = shows[ep],
    twist = shows[as] ?? {},
    table = pile(seed, show.discs),
    box = { s: seed ^ 0x2545f491 },
    some = (n) => {
      const idx = [...table.keys()];
      return Array.from(
        { length: n },
        () => idx.splice(Math.floor(draw(box) * idx.length), 1)[0],
      );
    };
  if (as === "mugre")
    table.forEach((d, i) => (d.tower = i < show.discs / 2 ? 0 : 1));
  for (const i of some(twist.shields ?? 0)) table[i].shield = true;
  // Profesor's first target is the top of the tower: in sight and in reach
  // (fase 65: a random one was often buried in the pile).
  if (twist.copies) table[table.length - 1].mark = true;
  return table;
}
// A fresh pile identical to the one the episode started with (on Tito's
// show, marked by the rule of the manga it is for).
export const refill = (m) => dress(m.canal.ep, m.canal.seed, rule(m));
// Where a fresh pile stands: one tower in the middle, or Mugre's two.
export function spots(m) {
  if (rule(m) !== "mugre") return undefined;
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
// open: indices of the tazos with nothing on top, for Profesor's next mark.
export function resolve(m, who, n, open) {
  const c = m.canal;
  // The side this shot hands the match (or Tito's manga) to before its
  // last shot, if it does.
  c.early = null;
  if (c.tito) {
    // Fase 69: Rocco's manga doubles a bank shot; Gallo's charge is spent.
    n = worth(m, n);
    c.bank = c.touched = false;
    c.armed = 0;
  }
  if (c.duel) {
    c.duel.got[who] = n;
    // The tiebreak is shown apart from the score it broke.
    if (!c.tito) (c.tb ??= [0, 0])[who] += n;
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
    if (t.shots[0] < PER_MANGA || t.shots[1] < PER_MANGA) {
      // A manga nobody can turn around any more closes right there.
      const lead = settled(m);
      if (lead != null) return ((c.early = lead), decide(m, lead));
      return m.table.length ? "go" : "refill";
    }
    return t.pts[0] === t.pts[1]
      ? tie(m)
      : decide(m, t.pts[0] > t.pts[1] ? 0 : 1);
  }
  const shots = spent(m);
  // Only the first shot of a turn spends it: the ones a flip earns are free.
  // Refresco Relámpago (fase 64): your next turn is on the house, its first
  // shot spends nothing, hit or miss. On a free shot it waits for the next
  // turn of yours, where it can make a difference.
  c.gift = !c.free && who === 0 && boost(m) === "refresco";
  if (c.gift) c.ad = null;
  else if (!c.free) shots[who]++;
  c.run = c.free && c.runner === who ? (c.run ?? 0) + 1 : 1;
  c.runner = who;
  c.capped = m.turn === who && c.run >= RUN;
  if (c.capped) m.turn = 1 - who;
  c.free = m.turn === who;
  // Mugre and Pelusa swap after each of their throws, repeats included.
  if (c.mp != null && who === 1) c.mp = 1 - c.mp;
  if (c.turns != null && m.turn !== who) {
    c.turns++;
    if (c.ep === "profesor") round(m, open);
  }
  // Rocco: a bank shot doubles what it flipped.
  if (c.bonus && c.bank) c.bonus[who] += n;
  if (c.ep === "rocco") c.bank = c.touched = false;
  if (c.ep === "gallo") c.armed = 0;
  if (m.table.length && pass(m)) {
    const lead = settled(m);
    if (lead == null) return "go";
    c.early = lead;
    return decide(m, lead);
  }
  const a = score(m, 0),
    b = score(m, 1);
  return a === b ? tie(m) : decide(m, a > b ? 0 : 1);
}
// Who throws next once a turn may have ended: the side on a free shot, or
// whose turn it is while it has turns left, or the other side if only it
// has. False when both are out.
function pass(m) {
  if (m.canal.free) return true;
  if (left(m, m.turn) > 0) return true;
  if (left(m, 1 - m.turn) > 0) return ((m.turn = 1 - m.turn), true);
  return false;
}
// Can side i still throw at all in this match (or Tito's manga)? The game
// asks too (fase 67): a show closed because a side ran out of shots says so,
// not that the tazos on the table were not enough.
export function throws(m, i) {
  const c = m.canal;
  if (c.tito) return PER_MANGA - c.tito.shots[i];
  return (m.turn === i && c.free ? 1 : 0) + left(m, i);
}
// The most side i can still add, counted generously so that a doubt never
// closes a match: every tazo on the table, shields and Pegatodo's glued
// ones included; every Profesor copy still to come; doubled on Rocco's show
// as if every flip were a bank shot. Tito's piles refill, so each of his
// shots may flip a whole pile. Commercials never add tazos beyond the table:
// Dinamita flips more with one shot, but only what is on it; Rebobín and
// Relámpago give a shot back or leave a turn unspent, and they need a shot
// of yours to fire, which throws() already counts (with one left, the whole
// table is already in reach). Pegatodo only takes away from the rival.
export function reach(m, i) {
  const c = m.canal,
    shots = throws(m, i);
  if (shots <= 0) return 0;
  if (c.tito)
    return (
      shots *
      Math.max(m.table.length, shows.tito.discs) *
      (rule(m) === "rocco" ? 2 : 1)
    );
  const copies =
    c.copies != null ? Math.max(0, shows.profesor.copies - c.copies) : 0;
  return (m.table.length + copies) * (c.bonus ? 2 : 1);
}
const points = (m, i) => (m.canal.tito ? m.canal.tito.pts[i] : score(m, i));
// The side that has already won: the other one cannot even tie any more.
// null while it is still open. Vicky can take a shot back, flips and all,
// so while she rules nothing is settled early.
export function settled(m) {
  const c = m.canal;
  if (c.duel || girl(m) === 1) return null;
  // A shot thrown under Vicky can still be taken back after she hands over.
  if (c.runner != null && canRewind(m, c.runner)) return null;
  for (const lead of [0, 1])
    if (points(m, 1 - lead) + reach(m, 1 - lead) < points(m, lead)) return lead;
  return null;
}
// Profesor Desastre: a round closes every second change of turn. A marked
// tazo still on the table asks for a copy (the game finds the room), and a
// new original is marked, one with nothing on top when the game says which
// (open): a target buried in the pile could be neither seen nor hit.
function round(m, open) {
  const c = m.canal;
  if (c.turns % 2) return;
  const marked = m.table.findIndex((d) => d.mark);
  if (marked >= 0) {
    if (c.copies < shows.profesor.copies) {
      const { id, k } = m.table[marked];
      c.spawn = { id, k, play: true, copy: true };
    }
    m.table[marked].mark = false;
  }
  const originals = [...m.table.keys()].filter((i) => !m.table[i].copy),
    seen = originals.filter((i) => open?.includes(i)),
    pool = seen.length ? seen : originals;
  if (pool.length)
    m.table[pool[Math.floor(draw(c.box) * pool.length)]].mark = true;
}
// Turn changes until Profesor's round closes: 1 at the end of this turn,
// 2 at the end of the next. null on any other show.
export const roundIn = (m) =>
  m.canal.ep === "profesor" ? (m.canal.turns % 2 ? 1 : 2) : null;
// Will Profesor still copy? After the third copy the pin and the countdown
// go (fase 67: «Copias 3/3 · se copia en 2 turnos» promised a fourth). The
// mark itself stays in the table: it draws from the seeded box.
export const copying = (m) =>
  m.canal.copies != null && m.canal.copies < shows.profesor.copies;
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
  // Broken, not gone: it shows cracked steel from now on and scores as usual.
  m.table[b].shield = false;
  m.table[b].cracked = true;
  return { ids: ids.filter((i) => i !== b), back: ids.includes(b) ? b : null };
}
// Points: flips, plus Rocco's doubles.
export const score = (m, i) => m.won[i].length + (m.canal.bonus?.[i] ?? 0);
// The result as the screen tells it: the match score (Rocco's doubles in),
// and the tiebreak apart, or the mangas on Tito's show.
export function tally(m) {
  const c = m.canal;
  if (c.tito) return { score: [...c.tito.mangas], tb: null, mangas: true };
  return {
    score: c.tied ? [...c.tied] : [score(m, 0), score(m, 1)],
    tb: c.tied ? [...(c.tb ?? [0, 0])] : null,
    mangas: false,
  };
}

// Chicas del Apocalipsis: who rules now, swapping every round (two changes
// of turn: one turn of each side). Six turns a side make six rounds, so each
// girl rules twice and all three are on before the match is half done. Before
// (fase 65) they swapped every two rounds: an early close or a long streak
// could end the show before Nina ever came on.
// tag: the short rule for the HUD chip, which fits one line at 390 px
// (fase 67). lines: what each one says in her own voice; the show's lines
// cover the rest (fase 67: Vicky and Nina shared the same miss).
// Itzel was Lola until the street rival's name clashed (playtest): no girl
// shares a name or an initial with a rival or a host.
export const girls = [
  {
    name: "Itzel",
    note: "gravedad al 75 %",
    tag: "gravedad 75 %",
    lines: {
      throw: ["¡Rayo de recreo!", "¡Que flote!"],
      miss: ["¡Se me fue volando!", "¡Sin gravedad no se vale!"],
      capture: ["¡Victoria escolar!", "¡Flotó y cayó volteado!"],
    },
  },
  {
    name: "Vicky",
    note: "cada lado puede repetir un tiro",
    tag: "repites un tiro",
    lines: {
      throw: ["¡Polvo de gis lunar!", "Si sale mal, no pasó."],
      miss: ["¡Ay, se me corrió el delineador!", "Ese no cuenta, ¿va?"],
      capture: ["¡Eso fue de diez!", "Este sí se queda."],
    },
  },
  {
    name: "Nina",
    note: "los tazos se jalan al centro",
    tag: "imán al centro",
    lines: {
      throw: ["¡Todos al centro!", "¡Imán de recreo!"],
      miss: ["¡El imán no me hizo caso!", "¡Fue la profe!"],
      capture: ["¡Imantados!", "¡Se vinieron solitos!"],
    },
  },
];
export const WINDOW = 2;
const girlAt = (turns) => Math.floor(turns / WINDOW) % 3;
// Fase 69: on Tito's manga with their rule, Itzel and Nina take a round each
// (one shot a side), Itzel again on the third; Vicky stays home.
const ROUNDS = [0, 2, 0];
const titoRound = (t) => Math.floor((t.shots[0] + t.shots[1]) / 2);
export function girl(m) {
  const c = m.canal;
  if (rule(m) !== "chicas") return -1;
  if (c.tito) return ROUNDS[Math.min(ROUNDS.length - 1, titoRound(c.tito))];
  return girlAt(c.turns);
}
// The girl who comes on next and in how many changes of turn (1: when this
// turn ends). null on the last round or on any other show.
export function nextGirl(m) {
  const c = m.canal;
  if (rule(m) !== "chicas" || c.duel) return null;
  if (c.tito) {
    const k = c.tito.shots[0] + c.tito.shots[1],
      r = Math.floor(k / 2);
    if (r >= ROUNDS.length - 1) return null;
    return { girl: ROUNDS[r + 1], in: 2 - (k % 2) };
  }
  const w = Math.floor(c.turns / WINDOW);
  if (w >= Math.floor((2 * SIDE - 1) / WINDOW)) return null;
  return { girl: (w + 1) % 3, in: WINDOW - (c.turns % WINDOW) };
}
export const gravity = (m) => (girl(m) === 0 ? 0.75 : 1);
// Nina's pull on a moving piece at (x, z): toward the centre, gentle.
export const pull = (m, x, z) =>
  girl(m) === 2 ? { x: -x * 0.012, y: 0, z: -z * 0.012 } : null;
// Vicky: the table just before a side's shot, to bring back once per window.
// Only a shot thrown under her: any other shot clears that side's copy.
export function keep(m) {
  const c = m.canal;
  if (c.ep !== "chicas") return;
  const { undo, ...rest } = c;
  undo[m.turn] =
    girl(m) === 1 ? JSON.parse(JSON.stringify({ ...m, canal: rest })) : null;
}
// The side's last shot was thrown under Vicky and it has not used her in
// that window. The window is the shot's, not the clock's: the second side's
// miss hands the turn to Nina, and it may still be taken back.
export function canRewind(m, who) {
  const c = m.canal,
    turns = c.undo?.[who]?.canal.turns;
  return (
    c.ep === "chicas" &&
    turns != null &&
    girlAt(turns) === 1 &&
    c.used[who] !== Math.floor(turns / WINDOW)
  );
}
// Undo a side's last shot entirely: table, score, turn and shot count.
export function rewind(m, who) {
  const c = m.canal,
    snap = c.undo[who],
    win = Math.floor(snap.canal.turns / WINDOW),
    used = [...c.used];
  for (const k of Object.keys(m)) delete m[k];
  Object.assign(m, snap);
  used[who] = win;
  m.canal.used = used;
  m.canal.undo = [null, null];
}

// Rocco: the launcher touched a wall; it counts only before any tazo.
export function bank(m) {
  if (!m.canal.touched) m.canal.bank = true;
}
export function touch(m) {
  if (rule(m) === "rocco") m.canal.touched = true;
}

// Ultra Gallo Z: give up the shot you are on to store power, two levels at
// most. A turn's shot spends that turn; a free shot earned by a flip spends
// only itself. Never when no turn of yours would be left to let it go.
export const CHARGE = 2;
// Why the side to throw cannot charge now, or null when it can. The button
// stays in its place, greyed, and a tap says this (fase 65).
export function chargeBlock(m) {
  const c = m.canal;
  if (c.ep !== "gallo") return "Solo en Ultra Gallo Z";
  if (c.duel) return "Desempate: aquí no se carga";
  if (c.charge[m.turn] >= CHARGE)
    return (
      "Carga al máximo " +
      CHARGE +
      "/" +
      CHARGE +
      ": tu próximo tiro la suelta"
    );
  if (left(m, m.turn) - (c.free ? 0 : 1) < 1)
    return "Ya no te queda un tiro para soltar la carga";
  return null;
}
export const canCharge = (m) => !chargeBlock(m);
export function charge(m) {
  const c = m.canal;
  c.charge[m.turn]++;
  if (!c.free) spent(m)[m.turn]++;
  // Charging hands the turn over: it ends any streak.
  c.runner = null;
  c.free = false;
  m.turn = 1 - m.turn;
  pass(m);
}
// The next shot takes all of it, hit or miss.
export function arm(m) {
  const c = m.canal;
  // Fase 69: on Gallo's manga of Tito's show, every shot goes out charged.
  if (c.tito) {
    c.armed = rule(m) === "gallo" ? 1 : 0;
    return;
  }
  if (c.ep !== "gallo") return;
  c.armed = c.duel ? 0 : c.charge[m.turn];
  c.charge[m.turn] = 0;
}
// The blast at the first contact: reach and push by level.
export const blast = (m) =>
  m.canal.armed
    ? [null, { r: 1.7, s: 5 }, { r: 2.6, s: 7 }][m.canal.armed]
    : null;
// The rival charges now and then while the pile still stands tall, on its
// own reasons: never while you hold a charge (it used to answer yours right
// away, since your charge left the pile tall, and the two cancelled out) and
// never while it is ahead.
export const wantsCharge = (m, tall) =>
  canCharge(m) &&
  m.canal.charge[1] === 0 &&
  m.canal.charge[0] === 0 &&
  score(m, 1) <= score(m, 0) &&
  tall >= 4 &&
  draw(m.canal.box) < 0.35;

// One shot a side on identical piles until someone flips more.
function tie(m) {
  const c = m.canal;
  // The score the tiebreak broke, kept apart: the results show "3–3, and
  // 3–0 in the tiebreak", never "6–3".
  if (!c.tito) c.tied ??= [score(m, 0), score(m, 1)];
  c.duel = { got: [null, null] };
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
  // Best of three: 2–0 ends it, and the third manga is played only at 1–1.
  if (t.mangas[w] > MANGAS / 2 || t.manga === MANGAS - 1) {
    c.winner = t.mangas[0] > t.mangas[1] ? 0 : 1;
    return "end";
  }
  t.manga++;
  t.shots = [0, 0];
  t.pts = [0, 0];
  // The second manga opens with you. The last one is only reached at 1–1,
  // so a volado opens it (whoever is behind would, in a saved older match).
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
    // Fase 69: Pancho's manga of Tito's show: Pancho's power and wild
    // angle, with Tito's own steady aim.
    style =
      m.canal.tito && rule(m) === "pancho"
        ? { ...shows.pancho.style, aim: show.style.aim }
        : show.style;
  return {
    // Once it is over the side is the team: the girl who would rule next
    // never threw in this show.
    name:
      m.canal.winner != null
        ? team(m.canal.ep)
        : (show.hosts?.[m.canal.mp] ??
          (m.canal.ep === "chicas" ? girls[girl(m)].name : show.host)),
    launcher: { id: show.id, k: show.launcher ?? 0 },
    ...style,
  };
}
// Your throw as you meant it, before your hand's error: the world point, the
// world angle, power and tilt. It feeds Tito's remarks (fase 69: he no
// longer copies it).
export function remember(m, x, z, p, a, tilt, yaw, side) {
  const c = m.canal,
    w = turn({ x, y: 0, z }, -yaw);
  c.gesture = { x: w.x, z: w.z, angle: a + yaw, p, tilt };
  c.sides = [...c.sides.slice(-2), side];
}
// The host's throw, like a rival's; Pancho (and Tito on Pancho's manga)
// with a wild angle on top.
export function hostThrow(m, coords, yaw) {
  const c = m.canal,
    r = stream(c.box),
    style = host(m);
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
  const own = c.ep === "chicas" ? girls[girl(m)]?.lines[event] : null,
    list = own ?? shows[c.ep].lines[event] ?? shows[c.ep].lines.start;
  return list[Math.floor(r() * list.length)];
}

// Commercials: after each win before Tito, two sponsors to pick from, or
// skip. One slot for the whole schedule: a new pick replaces the old. Using
// one is a tap on your turn; it lasts until it fires, and one that never got
// to fire comes back to the slot when the show ends.
// Each does one thing no other does (fase 64):
// - Dinamita: the shot blows up on its first piece (physics BLAST): that one
//   flips however it was hit (fase 66: no longer the one under it too).
// - Pegatodo: the rival's next flip stays glued to the table.
// - Relámpago: your next turn is on the house: its shot spends nothing.
// - Rayos X: no shake: the shot lands exactly on the gold ring.
// - Rebobín: a miss is rewound, table and count, and thrown again.
export const ads = {
  dinamita: {
    name: "Cereales Dinamita",
    short: "Dinamita",
    note: "Tu próximo tiro estalla al pegar: el primer tazo que toque voltea seguro.",
    on: "estalla en tu próximo tiro",
  },
  pegatodo: {
    name: "Chicles Pegatodo",
    short: "Pegatodo",
    note: "El próximo tazo que voltee el rival se queda pegado y no cuenta.",
    on: "espera el próximo volteo del rival",
  },
  refresco: {
    name: "Refresco Relámpago",
    short: "Relámpago",
    note: "Tu próximo turno va de regalo: ese tiro no se descuenta de tus 6.",
    on: "tu próximo turno no se descuenta",
  },
  rayos: {
    name: "Lentes Rayos X",
    short: "Rayos X",
    note: "Tu próximo tiro cae justo en el aro dorado, sin temblor.",
    on: "tu próximo tiro va exacto",
  },
  rebobin: {
    name: "Videoclub Rebobín",
    short: "Rebobín",
    note: "Si fallas, la cinta se rebobina: la mesa vuelve como estaba y repites.",
    on: "espera tu próximo fallo",
  },
};
// Sponsors that clash with a show's own rule: Vicky already rewinds,
// Tito's mangas are one and one, Mandíbula's shields already eat a flip.
const clash = { rebobin: "chicas", refresco: "tito", pegatodo: "mandibula" };
const why = {
  chicas: "Vicky ya rebobina",
  tito: "con Tito es un tiro y un tiro",
  mandibula: "los escudos de Mandíbula ya lo hacen",
};
export const fits = (ad, ep) => clash[ad] !== ep;
// The order the sponsors take turns in for a whole schedule: shuffled once
// from its seed, two per break, so the four breaks show all five brands and
// none comes back more than twice (fase 64: one run offered Dinamita in four
// breaks out of five and Refresco never).
export function reel(t) {
  const box = { s: Math.imul(t.seed | 0, 0x2c1b3c6d) ^ 0x5eed99 },
    out = Object.keys(ads);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(draw(box) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// The two offered after winning the show before `t.at`: the next two on the
// reel that fit the show coming up, never the one you hold. Seeded by the
// schedule, so a reload offers the same two.
export function offer(t) {
  const order = reel(t),
    n = order.length,
    out = [];
  for (let k = 0; k < n && out.length < 2; k++) {
    const ad = order[(2 * (t.at - 1) + k + n) % n];
    if (ad !== t.ad && fits(ad, t.eps[t.at])) out.push(ad);
  }
  return out;
}
// A break is due after every win before Tito, once.
export const due = (t) => !!t && t.at > 0 && t.seen !== t.at;
export function tuneIn(t, ad = null) {
  if (ad) t.ad = ad;
  t.seen = t.at;
}
// Sponsors stay off the air in a tiebreak and in Tito's last manga.
const live = (m) => !m.canal.duel && m.canal.tito?.manga !== MANGAS - 1;
// Why the one you hold cannot be used right now, or null when it can. The
// button greys out and a tap says this instead of doing nothing.
export function adBlock(m, t) {
  const c = m.canal;
  if (!t?.ad) return "No traes comercial";
  if (c.ad) return ads[c.ad].short + " ya está al aire: " + ads[c.ad].on;
  if (c.duel) return "Desempate: aquí no hay comerciales";
  if (c.tito?.manga === MANGAS - 1)
    return "Última manga de Tito: aquí no hay comerciales";
  if (!fits(t.ad, c.ep))
    return ads[t.ad].short + " no sale en este programa: " + why[c.ep];
  // Dinamita does not stack with Gallo's charge (on his manga of Tito's
  // show, every shot is charged).
  if (t.ad === "dinamita" && (c.charge?.[0] || rule(m) === "gallo"))
    return "Dinamita no se junta con la carga de Gallo";
  if (m.turn !== 0) return "Espera tu turno";
  return null;
}
// Can the one you hold be used now, on your turn?
export const canAd = (m, t) => !adBlock(m, t);
export function useAd(m, t) {
  m.canal.ad = t.ad;
  t.ad = null;
}
// Which sponsor shapes this shot of yours, if any.
export const boost = (m) => (live(m) ? m.canal.ad : null);
// Your throw is out: Dinamita and Rayos X are spent on it. Returns the one
// spent, for the game to show it going off.
export function thrown(m) {
  const ad = m.canal.ad;
  if (!["dinamita", "rayos"].includes(ad) || !live(m)) return null;
  m.canal.ad = null;
  return ad;
}
// Pegatodo: the rival's first flip while it is on stays on the table.
export function glue(m, who, ids) {
  if (who !== 1 || !ids.length || boost(m) !== "pegatodo")
    return { ids, back: null };
  m.canal.ad = null;
  return { ids: ids.slice(1), back: ids[0] };
}
// Rebobín: the table just before your shot, to bring back after a miss.
export function tape(m) {
  const c = m.canal;
  if (m.turn !== 0 || boost(m) !== "rebobin") return;
  const { undo, rec, ...rest } = c;
  c.rec = JSON.parse(JSON.stringify({ ...m, canal: rest }));
}
export const canRewindAd = (m, who, n) =>
  who === 0 && !n && boost(m) === "rebobin" && !!m.canal.rec;
export function rewindAd(m) {
  const snap = m.canal.rec;
  for (const k of Object.keys(m)) delete m[k];
  Object.assign(m, snap);
  m.canal.ad = null;
}
// The show is over: a sponsor that was on but never got to fire goes back to
// the slot instead of being lost. Returns it, so the results can say so.
export function unspent(s, m) {
  const t = canalOf(s).tour,
    ad = m.canal?.ad;
  if (!ad) return null;
  m.canal.ad = null;
  if (!t || t.ad) return null;
  t.ad = ad;
  return ad;
}

// After a won episode: the next show, or null once Tito is beaten.
export function advance(s) {
  const c = canalOf(s),
    t = c.tour;
  // Shows won, ever: Canal 99 stops teaching the throw after the first.
  c.aired = (c.aired ?? 0) + 1;
  t.at++;
  return t.at < t.eps.length ? showing(t) : null;
}
// Every show has its own revancha: five in a row with one spare for the
// whole schedule ended almost every run. Has the show on now still got it?
export const retry = (t) => !!t && t.again !== t.at;
// A loss spends the show's revancha; a second loss in the same show ends it.
export function lose(s) {
  const c = canalOf(s),
    t = c.tour;
  if (retry(t)) {
    // The show the revancha is for: there, you open.
    t.again = t.at;
    return "rematch";
  }
  c.tour = null;
  return "off";
}
// The farewell: discovering all eight gives the Elenco de Canal 99 once,
// for good (safe: never at stake). Called after every prize and when the
// channel opens, so a save that already had the eight gets it too.
// Returns the record when the farewell still has to be shown.
export function memento(s, now) {
  const c = canalOf(s);
  if (!c.memento && SERIES.every((id) => c.found.includes(id))) {
    const d = {
      id: MEMENTO,
      k: 0,
      safe: true,
      uid: s.next++,
      got: { how: "despedida", at: now },
    };
    s.bag.push(d);
    c.memento = { uid: d.uid, shown: false };
  }
  return c.memento && !c.memento.shown ? c.memento : null;
}
// Which design comes out of the bag (fase 66, decision of the owner): one of
// the shows you played in that schedule, never one that did not air for you.
// Among those, a design you have never had comes first, on every win; with
// all of them found, any of them. Tito closes every schedule and each of the
// other seven airs in some of them, so all eight are always within reach.
// Before, it was any of the eight and only the first three wins preferred
// new ones. Kept to three wins on top of the shows played, the eight took
// ~53 schedules for a player who finishes 42% of them, against ~21 on every
// win (`npm run campaign`). The aprendiz, with fase 66's balance, gets the
// eight in ~18 schedules (it was ~44 before the phase).
export function pick(c, r = Math.random, eps = null) {
  const aired = SERIES.filter((id) =>
      (eps ?? Object.keys(shows)).some((ep) => shows[ep]?.id === id),
    ),
    played = aired.length ? aired : SERIES,
    unseen = played.filter((id) => !c.found.includes(id)),
    pool = unseen.length ? unseen : played;
  return pool[Math.floor(r() * pool.length)];
}
// Beating Tito: the prize is decided and stored in one write, tied to the
// schedule. Asking again for the same schedule returns the same tazo.
export function award(s, now, r = Math.random) {
  const c = canalOf(s),
    t = c.tour;
  if (!t) return c.prize;
  const id = pick(c, r, t.eps),
    d = { id, k: 0, uid: s.next++, got: { how: "canal", at: now } };
  s.bag.push(d);
  if (!c.found.includes(id)) c.found.push(id);
  c.wins++;
  memento(s, now);
  c.prize = { tour: t.id, uid: d.uid, opened: false, eps: t.eps };
  c.tour = null;
  return c.prize;
}
