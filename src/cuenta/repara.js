// Lo que save.js y los modos comprueban de un guardado además de su forma por
// fuera: que cada chapa se pueda pintar y que una partida a medias se pueda
// jugar. Puro. Un guardado sano pasa sin cambios.
import { materials, names } from "../collection.js";

/** @import { Match, Pose, Tazo } from "../contratos.d.ts" */

export const isObject = (x) =>
  !!x && typeof x === "object" && !Array.isArray(x);
export const isCount = (n) => Number.isInteger(n) && n >= 0;
// Lo que se perdió o se reemplazó va a `lost`; lo que nunca estuvo, no.
export const pierde = (lost, was, que) => was != null && lost.push(que);

const finitos = (o, ...ks) => isObject(o) && ks.every((k) => finito(o[k]));
const finito = (n) => Number.isFinite(n);
const punto = (p) => finitos(p, "x", "y", "z");
const giro = (q) => finitos(q, "x", "y", "z", "w");
const material = (k) => isCount(k) && k < materials.length;

/** @type {(t: any) => t is Tazo} Se sabe quién es. */
export const legible = (t) =>
  isObject(t) && isCount(t.id) && t.id < names.length;
/** @type {(t: any) => t is Tazo} Además, de qué está hecha: se puede tirar. */
export const chapa = (t) => legible(t) && material(t.k);
// En la mesa, además, la marca de su torre (Mugre y Pelusa) se pinta.
const torre = (t) => t.tower == null || [0, 1].includes(t.tower);
const chapas = (l) => Array.isArray(l) && l.every((t) => chapa(t) && torre(t));

// Las chapas de una colección que se pueden leer. Una sin material queda de
// plástico: se conserva. `ilegibles` y `sin material` se avisan aparte.
/** @type {(bag: any[], lost: string[], de?: string) => Tazo[]} */
export function rescata(bag, lost, de = "") {
  const out = bag.filter(legible);
  if (out.length !== bag.length) lost.push("tazos ilegibles" + de);
  materiales(out, lost, de);
  return out;
}
/** @type {(l: any[], lost: string[], de: string) => void} */
function materiales(l, lost, de) {
  for (const t of l)
    if (legible(t) && !material(t.k)) {
      t.k = 0;
      lost.push("chapa sin material" + de);
    }
  // Un acabado con otra forma cuenta como lo pinta el álbum: puesto o no.
  for (const t of l)
    for (const k of ["holo", "aqua"])
      if (isObject(t) && t[k] != null && typeof t[k] !== "boolean") {
        t[k] = !!t[k];
        lost.push("acabado" + de);
      }
}

// Lo mismo con las de una partida a medias, antes de ver si se puede jugar.
/** @type {(m: any, lost: string[]) => void} */
export function mesa(m, lost) {
  for (const l of [m?.table, ...(Array.isArray(m?.won) ? m.won : [])])
    if (Array.isArray(l)) materiales(l, lost, " en la mesa");
}

// ¿Se puede seguir esta partida? Primero, que cada parte esté entera; luego un
// ensayo en una copia: su formato y sus reglas (play, src/modes/index.js)
// cuentan lo que hay y preparan el turno, sin física.
/** @type {(m: any, play: (m: Match) => any) => m is Match} */
export function jugable(m, play) {
  if (
    !isObject(m) ||
    !chapas(m.table) ||
    !Array.isArray(m.won) ||
    m.won.length !== 2 ||
    !m.won.every(chapas) ||
    ![0, 1].includes(m.turn) ||
    !(m.positions == null || lugares(m.positions)) ||
    !(m.pending == null || tiro(m.pending))
  )
    return false;
  try {
    return ensaya(structuredClone(m), play);
  } catch {
    return false;
  }
}
/** @type {(l: any) => l is Pose[]} */
const lugares = (l) =>
  Array.isArray(l) && l.every((d) => isObject(d) && punto(d.p) && giro(d.q));
const tiro = (t) =>
  finitos(t, "x", "z", "p", "angle", "tilt") &&
  material(t.kind) &&
  (t.yaw == null || finito(t.yaw)) &&
  (t.pos == null || punto(t.pos)) &&
  (t.rot == null || giro(t.rot));
// `x` tiene la forma de `base`. Lo que nace vacío (null) puede ser cualquier
// cosa, y un sí o no que falta es un no.
function parecida(base, x) {
  if (base == null || typeof base === "boolean") return true;
  if (typeof base === "number") return finito(x);
  if (Array.isArray(base) !== Array.isArray(x) || typeof x !== typeof base)
    return false;
  if (typeof base !== "object") return true;
  return !!x && Object.keys(base).every((k) => parecida(base[k], x[k]));
}
function ensaya(m, play) {
  const juego = play(m);
  if (!juego) return false;
  const { encounter, format, mods } = juego;
  // Cada regla guarda lo suyo con la forma que le da al empezar.
  const nueva = { ...structuredClone(m), mods: {}, fmt: undefined },
    box = { s: 1 };
  for (const x of mods) x.init?.(nueva, { encounter, seed: 1, box });
  format.init(nueva, box);
  if (!parecida(nueva.mods, m.mods ?? {}) || !parecida(nueva.fmt, m.fmt))
    return false;
  const call = (hook, ...args) => mods.forEach((x) => x[hook]?.(m, ...args));
  for (const i of [0, 1]) {
    if (!finito(format.points(m, i)) || Number.isNaN(format.throws(m, i)))
      return false;
    call("reach", i);
    call("offers", i, 0);
    call("launcher", i);
  }
  format.hud(m);
  format.settled(m);
  format.result(m);
  call("world");
  call("result");
  call("onTurn", m.turn, () => {});
  return true;
}
