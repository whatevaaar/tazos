import { cast, dungeon, cursed, malditoFilter, packPiece } from "./dungeon.js";
import { grant } from "./progress/bus.js";

export const names = [
  "Yeti",
  "Chupacabra",
  "Hombre Polilla",
  "Pie Grande",
  "El Gris",
  "Marciano",
  "Reptiliano",
  "Parásito",
  "Minotauro",
  "Medusa",
  "Cíclope",
  "Cerbero",
  "Nessie",
  "Jersey Devil",
  "Mokele-Mbembe",
  "Hombre Rana",
  "Cerebro de Marte",
  "Insectoide",
  "Gusano Lunar",
  "Robot Sonda",
  "Hidra",
  "Quimera",
  "Pegaso",
  "Escila",
  // Gen II: IDs 24–47, append-only.
  "Devoralunas",
  "Ojo Infinito",
  "Dios Ciego",
  "Sinrostro",
  "Carne Estelar",
  "El Durmiente",
  "La Grieta",
  "Hilandero",
  "Kraken",
  "Leviatán",
  "Serpiente Marina",
  "Pez Diablo",
  "Calamar Colosal",
  "Sirena Abisal",
  "Cangrejo Fantasma",
  "Medusa Abisal",
  "Kappa",
  "Tengu",
  "Oni",
  "Kitsune",
  "Nekomata",
  "Rokurokubi",
  "Karakasa",
  "Yuki-onna",
  // Canal 99: IDs 48–55, won only by watching the whole channel. Never in a
  // pack, a rival's bag or a starting collection.
  "Súper Pancho",
  "Mugre y Pelusa",
  "Chicas del Apocalipsis",
  "Capitán Mandíbula",
  "Rocco",
  "Profesor Desastre",
  "Ultra Gallo Z",
  "Tito",
  // 56: the farewell piece, given once for discovering all eight above.
  "Elenco de Canal 99",
  // El Club del Último Tazo (C5): 57, the member's tazo, finished in Eclipse.
  // Given once, with the membership (src/modes/club/run.js). Never in a
  // pack, a rival's bag, a starting collection or an examiner's stake.
  "El Número Cero",
  "Naranjazo",
  "Limón Sónico",
  "Chicle Boom",
  "Cola Nuclear",
  "Uva Brava",
  "Mango Mambo",
  "Hielo Loco",
  "Tamarindo TNT",
  ...cast,
  "El Coleccionista",
  "Madame Fortuna",
  "Don Quebranto",
];
// Legacy campaign pool and offset for alternate artwork.
export const PACKED = 48;
export const MEMBER = 57;
export const eclipses = [MEMBER, 98, 99, 100];
export const exclusive = (id) =>
  (id >= PACKED && id < MEMBER) || eclipses.includes(id);
// The two-take finishes (ADR 0005 §4) belong to the design, like its art:
// Canal 99 shows take B through a lens as it tilts; the Club's tazo, behind
// a sweeping shadow (Eclipse). null: a single take.
export const twoTake = (id) =>
  eclipses.includes(id) ? "eclipse" : exclusive(id) ? "lenticular" : null;
export const takeNames = { lenticular: "Lenticular", eclipse: "Eclipse" };
export const families = [
  "Críptidos",
  "Invasores extraterrestres",
  "Mitología griega",
  "Horrores Cósmicos",
  "Abisales",
  "Yōkai",
  "Canal 99",
  "El Club",
  "Refrescos Radioactivos",
  "Mazmorra Infinita",
];
// The Club stays a secret until its tazo is yours: its design and family
// are out of the album (slots, totals and the family filter) until then.
const SECRET = eclipses;
const secret = (bag, id) =>
  SECRET.includes(id) && !bag.some((d) => d.id === MEMBER);
// The designs you have.
export const owned = (bag) => new Set(bag.map((d) => d.id));
// How many designs the album counts for this bag.
export const catalog = (bag) =>
  names.length - SECRET.filter((id) => secret(bag, id)).length;
// The families the album offers to filter by.
export const shownFamilies = (bag) =>
  families.filter((_, i) => !secret(bag, roster[i][0]));
// Who belongs where, in album order. A fixed table, never a formula, so a
// new generation never moves a saved tazo to another page. Append only.
export const sodas = [58, 59, 60, 61, 62, 63, 64, 65];
export const roster = [
  [0, 12, 1, 13, 2, 14, 3, 15],
  [4, 16, 5, 17, 6, 18, 7, 19],
  [8, 20, 9, 21, 10, 22, 11, 23],
  [24, 25, 26, 27, 28, 29, 30, 31],
  [32, 33, 34, 35, 36, 37, 38, 39],
  [40, 41, 42, 43, 44, 45, 46, 47],
  [48, 49, 50, 51, 52, 53, 54, 55, 56],
  eclipses,
  sodas,
  dungeon,
];
// The designs any pack or rival may carry.
export const eligible = roster
  .flat()
  .filter((id) => !exclusive(id) && !cursed(id))
  .sort((a, b) => a - b);
const drawId = (rand) => eligible[Math.floor(rand() * eligible.length)];
const home = roster.flatMap((ids, f) => ids.map((id) => [id, f]));
const where = new Map(home);
export const family = (id) => where.get(id);
export const members = (f) => roster[f];
// Finishes in album order: plástico, holográfico, jumbo, metálico.
export const AQUA_FILTER = 6;
export const finish4 = (d) =>
  cursed(d.id)
    ? malditoFilter
    : d.aqua
      ? AQUA_FILTER
      : d.holo
        ? 1
        : d.k === 0
          ? 0
          : d.k + 1;
// The finishes by name: what a rival accepts and puts down
// (src/modes/calle/apuesta.js).
export const FINISH = {
  plain: 0,
  holo: 1,
  jumbo: 2,
  metal: 3,
  aqua: AQUA_FILTER,
  cursed: malditoFilter,
};
// A repe has a twin of the same character and finish; an único is the only copy of its character.
export function label(bag, d) {
  const twins = bag.filter((o) => o.id === d.id);
  if (twins.length === 1) return "unico";
  return twins.some((o) => o !== d && finish4(o) === finish4(d)) ? "repe" : "";
}
export const materials = ["Plástico", "Jumbo", "Metálico"];
// One free pack a day. `last` is when the latest one was opened; with no
// `last` there is one waiting. `timer` marks saves made with the wait on.
export const DAY = 86400000;
const rivalBag = (rand) =>
  Array.from({ length: 8 }, (_, i) => ({ ...roll(rand), rid: i + 1 }));
// The designs every account starts with (the five protected tazos). They
// never count as new designs (stats "designs.new", src/save.js).
export const STARTER = [0, 1, 2, 4, 9];
// A new account at save.js's VERSION. Its progress (stats, designs, inbox,
// granted) is filled in by save.js, from the starting collection.
export const fresh = (rand = Math.random) => ({
  version: 6,
  timer: 1,
  next: 9,
  launcher: 1,
  bag: [
    ...STARTER.map((id, i) => ({
      id,
      k: 0,
      uid: i + 1,
      safe: true,
      got: { how: "inicial" },
    })),
    // Three repes to wager from the start: de a devis always has a stake.
    ...[1, 2, 4].map((id, i) => ({
      id,
      k: 0,
      uid: 6 + i,
      got: { how: "inicial" },
    })),
  ],
  rivals: crew(rand),
});
// ids: the rivals of the street; save.js asks for all of today's, so one that
// came later is added to any account.
export const crew = (
  rand = Math.random,
  ids = ["lola", "tono", "memo", "chuy"],
) =>
  Object.fromEntries(ids.map((who) => [who, { next: 9, bag: rivalBag(rand) }]));
// Pack odds (ADR 0007: tuning has a name). One roll decides the finish:
// below metal it is metálico (10 %), below jumbo it is jumbo (the next 20 %),
// plástico otherwise. A plástico is holographic with odds holo, but the Yeti
// (id 0) only with yetiHolo. rollAs keeps the same Yeti odds by rerolling: a
// holographic Yeti survives yetiKeep of the time (holo * yetiKeep ≈ yetiHolo),
// with at most yetiRerolls tries.
export const ODDS = {
  sodaHoloEnd: 0.38,
  sodaAquaEnd: 0.43,
  metal: 0.1,
  jumbo: 0.3,
  holo: 0.11,
  yetiHolo: 0.008,
  yetiKeep: 0.07,
  yetiRerolls: 64,
};
export const aquaCopy = (id) => ({ id, k: 0, holo: false, aqua: true });
// The first soda in a regular pack is Aqua. Never change the stake or
// a promised mastery finish. Persist discovery even after a lost wager.
export function discover(s, pieces) {
  const first = pieces.find((d) => sodas.includes(d.id));
  if (first && !s.aquaSeen) {
    s.aquaSeen = true;
    if (
      !s.bag.some((d) => d.aqua && d.got?.how !== "regalo-aqua") &&
      !pieces.some((d) => d.aqua)
    )
      Object.assign(first, aquaCopy(first.id));
  }
  return pieces;
}
export function roll(rand = Math.random) {
  const id = drawId(rand),
    r = rand(),
    k = r < ODDS.metal ? 2 : r < ODDS.jumbo ? 1 : 0;
  if (sodas.includes(id)) {
    if (r >= ODDS.sodaHoloEnd && r < ODDS.sodaAquaEnd) return aquaCopy(id);
    return { id, k, holo: k === 0 && r < ODDS.sodaHoloEnd };
  }
  const holo = id === 0 ? ODDS.yetiHolo : ODDS.holo;
  return { id, k, holo: k === 0 && rand() < holo };
}
// A forced category for rival top-ups. The holographic Yeti keeps its odds.
export const campaignRoll = (k, holo, rand) =>
  rollAs(k, holo, rand, (r) => Math.floor(r() * PACKED));
export function rollAs(k, holo, rand = Math.random, pick = drawId) {
  let id = pick(rand);
  for (let tries = 0; holo && id === 0 && tries < ODDS.yetiRerolls; tries++) {
    if (rand() < ODDS.yetiKeep) break;
    id = pick(rand);
  }
  return { id, k, holo: !!holo };
}
// A clock that went back (the last pack opened "in the future") restarts the
// wait from now: never more than a day, instead of locking the pack until the
// clock catches up. Returns whether it moved `last`, so the caller can save.
export function packClock(s, now) {
  if (!Number.isFinite(s.last) || s.last <= now) return false;
  s.last = now;
  return true;
}
// Milliseconds until the next free pack: 0 when one is waiting, never > DAY.
export const packWait = (s, now) =>
  Number.isFinite(s.last) ? Math.max(0, Math.min(DAY, s.last + DAY - now)) : 0;
// "5 h 12 min", "24 h", "3 min"; "" for no wait. Rounds up: never "0 min".
export function waitLabel(ms) {
  if (ms <= 0) return "";
  const total = Math.ceil(ms / 60000),
    h = Math.floor(total / 60),
    m = total % 60;
  return h && m ? h + " h " + m + " min" : h ? h + " h" : m + " min";
}
export function pack(s, now, instant = false) {
  packClock(s, now);
  if (!instant && packWait(s, now) > 0) return [];
  s.last = now;
  return grant(
    s,
    discover(
      s,
      Array.from({ length: 3 }, () => ({
        ...packPiece(roll),
        got: { how: "sobre", at: now },
      })),
    ),
  );
}
// The new characters already won from a rival (r.nuevas) in the 24 hours that
// start with the first one, on the clock of the daily pack.
export const newsWon = (r, now) =>
  r.nuevas && packWait(r.nuevas, now) > 0 ? r.nuevas.n : 0;
function countNews(r, n, now) {
  if (!n) return;
  if (r.nuevas) packClock(r.nuevas, now);
  const before = newsWon(r, now);
  r.nuevas = before ? { last: r.nuevas.last, n: before + n } : { last: now, n };
}
export const risk = (s, d) => !d.safe && d.uid !== s.launcher;
// Settles a finished match once: real captures move between both collections.
export function finish(s, quit = false, now = Date.now()) {
  const m = s.active;
  s.active = null;
  const result = { gained: [], lost: [], recovered: [], played: [], safe: [] };
  if (!m) return result;
  const mineTaken = [...m.won[1], ...(quit ? m.table : [])].filter(
    (d) => d.uid,
  );
  result.recovered = m.won[0].filter((d) => d.uid);
  result.played = m.won[0].filter((d) => d.play);
  if (!m.real) return result;
  const r = s.rivals[m.rival ?? "lola"];
  result.lost = mineTaken.filter((d) => risk(s, d));
  result.safe = mineTaken.filter((d) => !risk(s, d));
  result.gained = m.won[0].filter((d) => d.rid && !d.play);
  // Before anything moves. What she had won from you never counts as new.
  const has = owned(s.bag),
    news = result.gained.filter((d) => d.from !== "you" && !has.has(d.id));
  countNews(r, owned(news).size, now);
  s.bag = s.bag.filter((d) => !result.lost.some((l) => l.uid === d.uid));
  r.bag = r.bag.filter((d) => !result.gained.some((g) => g.rid === d.rid));
  const strip = ({ id, k, holo, aqua }) => ({
    id,
    k,
    ...(aqua ? { aqua } : {}),
    ...(holo ? { holo } : {}),
  });
  result.gained = grant(
    s,
    result.gained.map((d) => ({
      ...strip(d),
      got: {
        how: "reta",
        who: m.rival ?? "lola",
        at: now,
        ...(d.from === "you" ? { back: true } : {}),
      },
    })),
  );
  r.bag.push(
    ...result.lost.map((d) => ({
      ...strip(d),
      rid: r.next++,
      from: "you",
    })),
  );
  return result;
}
// Where a tazo came from, in a line. Tazos from before this was recorded
// simply belong to your collection.
export function provenance(d, rivals) {
  const g = d.got,
    when = g?.at
      ? " · " +
        new Date(g.at).toLocaleDateString("es-MX", {
          day: "numeric",
          month: "short",
        })
      : "";
  if (!g) return d.safe ? "Protegida" : "De tu colección";
  if (g.how === "mastery") return "Maestría · Protegida" + when;
  if (g.how === "inicial") return "Protegida";
  if (g.how === "regalo-aqua") return "Regalo Aqua" + when;
  if (g.how === "sobre") return "Salió en un sobre" + when;
  if (g.how === "canal") return "Premio de Canal 99" + when;
  if (g.how === "eclipse") return "Examen del Club" + when;
  if (g.how === "socio") return "Credencial del Club · no se arriesga" + when;
  // The Club's picks carry their attempt's folio (src/modes/club/run.js).
  if (g.folio && g.origen) return "Club · " + g.origen + when;
  if (g.folio) return "Saldo de un examen del Club" + when;
  if (g.how === "despedida")
    return "Despedida de Canal 99 · no se arriesga" + when;
  const name = rivals[g.who]?.name ?? "un rival";
  return (g.back ? "Se la recuperaste a " : "Se la ganaste a ") + name + when;
}
// One slot per character. Filtering the copies first lets an owned character
// still have an empty slot for a finish the player hasn't collected.
export const albumFinish = (d) =>
  d.edition != null ? 5 : exclusive(d.id) ? 4 : finish4(d);
export function albumSlots(bag, { group = -1, kind = -1, order = 0 } = {}) {
  const slots = new Map();
  for (const id of group < 0 ? names.keys() : members(group)) {
    if (secret(bag, id)) continue;
    if (kind >= 0 && cursed(id) !== (kind === malditoFilter)) continue;
    if (kind === AQUA_FILTER && !sodas.includes(id)) continue;
    if (kind === 5 && ![0, 1, 9, 48].includes(id)) continue;
    if (kind >= 0 && kind !== 5 && exclusive(id) !== (kind === 4)) continue;
    slots.set(id, { id, copies: [], latest: 0 });
  }
  for (const d of bag) {
    const slot = slots.get(d.id);
    if (!slot || (kind >= 0 && albumFinish(d) !== kind)) continue;
    slot.copies.push(d);
    slot.latest = Math.max(slot.latest, d.uid);
  }
  const aquaRank = -2;
  const rank = (d) =>
    cursed(d.id)
      ? aquaRank - 1
      : d.aqua
        ? aquaRank
        : [1, 3, 2, 0, 4, -1][albumFinish(d)];
  for (const slot of slots.values()) {
    slot.copies.sort((a, b) => rank(a) - rank(b) || b.uid - a.uid);
  }
  return [...slots.values()].sort((a, b) => {
    if (!a.latest || !b.latest)
      return Number(!!b.latest) - Number(!!a.latest) || a.id - b.id;
    if (order === 1) return names[a.id].localeCompare(names[b.id], "es");
    if (order === 2)
      return b.copies.length - a.copies.length || b.latest - a.latest;
    if (order === 3)
      return albumFinish(a.copies[0]) - albumFinish(b.copies[0]) || a.id - b.id;
    return b.latest - a.latest;
  });
}
