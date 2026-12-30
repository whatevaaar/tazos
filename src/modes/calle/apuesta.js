// La apuesta de la calle: qué acepta cada rival, qué pone y cuántas chapas
// nuevas trae al día. Puro: recibe el guardado y lo surte; quien escribe es
// collection.js (finish) y quien pinta, hub.js.
//
// «Nueva» es un personaje que no tienes. De a devis, un rival pone a lo más
// las que le quedan de su cupo (`trato.nuevas`, rivals.js); lo demás lo iguala
// con personajes que ya tienes, del mismo acabado. El cupo se gasta al ganar
// una (collection.finish), no al ofrecerla. Lo que él te ganó no gasta cupo.
//
// Lo que pone sale siempre en el mismo orden de una bolsa guardada: abrir otra
// vez la pantalla, abandonar o recargar no cambia la oferta.
import {
  aquaCopy,
  eligible,
  FINISH,
  finish4,
  newsWon,
  owned,
  packClock,
  risk,
  sodas,
} from "../../collection.js";
import { cursed, dungeon } from "../../dungeon.js";
import { LADDER, rivals } from "./rivals.js";

/** @import { Rand, Save, Tazo } from "../../contratos.d.ts" */

// Las chapas que pone cada lado.
export const STAKE = 3;

// El acabado es el material: las lenticulares y las Eclipse son de plástico y
// se juegan con quien acepta plástico.
/** @type {(who: string, d: Tazo) => boolean} */
export const accepts = (who, d) =>
  rivals[who].trato.acepta.includes(finish4(d));
// Una protegida se puede poner contra cualquiera: no cambia de dueño.
/** @type {(who: string, d: Tazo) => boolean} */
export const fits = (who, d) => !!d.safe || accepts(who, d);

// Las nuevas que le quedan hoy a un rival.
/** @type {(s: Save, who: string, now?: number) => number} */
export const left = (s, who, now = Date.now()) =>
  Math.max(0, rivals[who].trato.nuevas - newsWon(s.rivals[who], now));

// Los personajes que un rival puede traer de cada acabado. El Yeti
// holográfico no: con pocas chapas en el álbum saldría a cada rato.
const pool = (finish) => {
  if (finish === FINISH.aqua) return sodas;
  if (finish === FINISH.cursed) return dungeon;
  return finish === FINISH.holo ? eligible.filter((id) => id !== 0) : eligible;
};
/** @type {(id: number, finish: number) => Tazo} */
function piece(id, finish) {
  if (finish === FINISH.aqua) return aquaCopy(id);
  const k = { [FINISH.jumbo]: 1, [FINISH.metal]: 2 }[finish] ?? 0;
  return { id, k, holo: finish === FINISH.holo };
}

// Surte la bolsa de un rival antes de elegir: de cada acabado que acepta,
// tres personajes que ya tienes y las nuevas de su cupo. De los demás, tres
// cualquiera, para igualar de a mentís.
/** @type {(s: Save, who?: string, rand?: Rand, now?: number) => void} */
export function stock(s, who = "lola", rand = Math.random, now = Date.now()) {
  const r = s.rivals[who],
    { nuevas, acepta } = rivals[who].trato,
    has = owned(s.bag);
  if (r.nuevas) packClock(r.nuevas, now);
  for (const finish of Object.values(FINISH)) {
    const mine = r.bag.filter((d) => finish4(d) === finish),
      held = new Set(mine.map((d) => d.id)),
      ids = pool(finish);
    const add = (from, n) => {
      for (; n > 0 && from.length; n--) {
        const id = from[Math.floor(rand() * from.length)];
        held.add(id);
        r.bag.push({ ...piece(id, finish), rid: r.next++ });
      }
    };
    if (!acepta.includes(finish)) {
      add(ids, STAKE - mine.length);
      continue;
    }
    add(
      ids.filter((id) => has.has(id)),
      STAKE - mine.filter((d) => has.has(d.id)).length,
    );
    const news = new Set(
      mine.filter((d) => !has.has(d.id) && d.from !== "you").map((d) => d.id),
    );
    // De una en una: dos nuevas nunca son el mismo personaje.
    for (let n = news.size; n < nuevas; n++)
      add(
        ids.filter((id) => !has.has(id) && !held.has(id)),
        1,
      );
  }
}

// Lo que un rival te ganó antes de los cupos y hoy ya no acepta pasa al más
// fácil que sí: así siempre hay con quién pelearlo. Con una partida a medias
// no se mueve nada, porque la mesa puede tenerlo.
/** @type {(s: Save) => void} */
export function handOver(s) {
  if (s.active) return;
  for (const who of LADDER) {
    const r = s.rivals[who],
      gone = r.bag.filter((d) => d.from === "you" && !accepts(who, d));
    r.bag = r.bag.filter((d) => !gone.includes(d));
    for (const d of gone) {
      const to = s.rivals[LADDER.find((w) => accepts(w, d))];
      to.bag.push({ ...d, rid: to.next++ });
    }
  }
}

// Lo que pone contra tu apuesta, una por una y del mismo acabado: primero lo
// que te ganó y te falta, luego una nueva si le queda cupo, luego lo tuyo
// repetido y al final lo demás. Contra una protegida, una sin valor.
// real: false, de a mentís: nada cambia de dueño y no hay cupo.
/** @type {(s: Save, stake: Tazo[], who?: string, o?: { real?: boolean, now?: number }) => Tazo[]} */
export function offer(
  s,
  stake,
  who = "lola",
  { real = true, now = Date.now() } = {},
) {
  const { bag } = s.rivals[who],
    has = owned(s.bag),
    used = new Set(),
    shown = new Set(),
    plain = bag.filter((d) => !cursed(d.id)),
    rank = (d) => 2 * Number(!has.has(d.id)) + Number(d.from === "you");
  let news = real ? left(s, who, now) : Infinity;
  const can = (d) =>
    has.has(d.id) || (!shown.has(d.id) && (d.from === "you" || news > 0));
  return stake.map((mine, i) => {
    if (mine.safe)
      return { id: (plain[i % plain.length] ?? mine).id, k: 0, play: true };
    const [pick] = bag
      .filter((d) => !used.has(d.rid) && finish4(d) === finish4(mine) && can(d))
      .sort((a, b) => rank(b) - rank(a) || a.rid - b.rid);
    // stock() deja con qué igualar. Si algo faltara, una prestada como la
    // tuya: nunca una nueva de más.
    if (!pick) {
      const { id, k, holo, aqua } = mine;
      return { id, k, holo, aqua, play: true };
    }
    used.add(pick.rid);
    if (!has.has(pick.id)) {
      shown.add(pick.id);
      if (pick.from !== "you") news--;
    }
    return { ...pick };
  });
}

// Las tuyas en riesgo que un rival acepta.
/** @type {(s: Save, who: string) => Tazo[]} */
export const wagers = (s, who) =>
  s.bag.filter((d) => risk(s, d) && accepts(who, d));

// Lo que dice la ficha de un rival: las nuevas que hoy puede poner contra lo
// que tienes, lo que te ganó y te falta, o por qué no trae.
// fresh: hay algo por ganarle hoy (se pinta aparte).
/** @type {(s: Save, who: string, now?: number) => { text: string, fresh?: boolean }} */
export function brings(s, who, now = Date.now()) {
  const mine = wagers(s, who);
  if (!mine.length) return { text: "Nada tuyo le sirve" };
  const has = owned(s.bag),
    missing = (list) => list.filter((d) => !d.play && !has.has(d.id)),
    // Con tres de cada acabado se ve todo lo que puede poner.
    some = Object.values(FINISH).flatMap((f) =>
      mine.filter((d) => finish4(d) === f).slice(0, STAKE),
    ),
    news = missing(offer(s, some, who, { now })).filter(
      (d) => d.from !== "you",
    ).length,
    yours = new Set(
      missing(s.rivals[who].bag)
        .filter((d) => d.from === "you")
        .map((d) => d.id),
    ).size;
  if (news)
    return {
      text: `Trae ${news} que te falta${news > 1 ? "n" : ""}`,
      fresh: true,
    };
  if (yours) return { text: `Tiene ${yours} que te ganó`, fresh: true };
  const spent = rivals[who].trato.nuevas && !left(s, who, now);
  return { text: spent ? "Hoy ya no trae nuevas" : "Pone repetidas" };
}

const WORDS = {
  [FINISH.plain]: "plástico",
  [FINISH.holo]: "holográfico",
  [FINISH.jumbo]: "jumbo",
  [FINISH.metal]: "metálico",
  [FINISH.aqua]: "Aqua",
  [FINISH.cursed]: "Malditos",
};
/** @type {(who: string) => string} */
export const taste = (who) => {
  const { acepta } = rivals[who].trato;
  return acepta.length === Object.keys(WORDS).length
    ? "de todo"
    : acepta.map((f) => WORDS[f]).join(" y ");
};
/** @type {(d: Tazo) => string} */
export const refusal = (d) => "No acepta " + WORDS[finish4(d)];

// «¿Cómo pone?», para el rival elegido.
/** @type {(who: string) => string} */
export function deal(who) {
  const { nuevas } = rivals[who].trato,
    cupo =
      {
        0: "Nunca trae nuevas.",
        1: "Al día le puedes ganar una nueva; si no se la ganas, la vuelve a poner.",
      }[nuevas] ??
      `Al día le puedes ganar ${nuevas} nuevas; las que no le ganes, las vuelve a poner.`;
  return `Iguala cada chapa en riesgo con una del mismo acabado. ${cupo} Contra una protegida pone una de a mentís.`;
}
