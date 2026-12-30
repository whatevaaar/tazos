// Condiciones y buzón (ADR 0005 §3.9, C2): síncrono, determinista, sin DOM.
//
// Una condición es un dato que declara un modo (`mode.unlock`):
//
//   { id, any: [{ stat, gte }], unless?(s) }
//
// Se cumple con la primera de sus reglas (`any`): un contador del bus
// (`s.stats`) que llega a su umbral. `unless` la descarta (el Club: ya eres
// socio). Cuando se cumple, encola UNA entrada en el buzón (`s.inbox`):
//
//   { id, state: "pending" | "delivered" | "opened", at }
//
// y nunca otra con el mismo id, aunque se cumplan varias reglas a la vez,
// se recargue o se vuelva a cumplir. El modo dueño la entrega en un punto
// seguro (`deliver`, antes de mostrarla) y la marca abierta (`open`, antes
// de seguir); los tres estados se guardan, así que cerrar el juego no la
// pierde.
//
// `watch` evalúa después de cada evento que mueve un contador: el bus ya
// contó (src/progress/bus.js), así que se lee el dato definitivo de la
// partida o de la adquisición. Como el bus, no crea campos: sin `s.stats` o
// sin `s.inbox` (las cuentas de tools/campaign.js) no encola nada.
import { inbox, on, stat } from "./bus.js";

/** @import { Condition, Mail, Progress, ProgressType } from "../contratos.d.ts" */

// Los eventos que mueven un contador (bus.js `counters`).
/** @type {ProgressType[]} */
export const EVENTS = ["match:end", "run:complete", "tazo:added"];
/** @type {Mail["state"][]} */
export const STATES = ["pending", "delivered", "opened"];

// ¿Se cumple? (la primera regla que llega a su umbral basta).
/** @type {(s: Progress, cond: Condition) => boolean} */
export const met = (s, cond) =>
  !cond.unless?.(s) &&
  cond.any.some((r) => Number.isFinite(r.gte) && stat(s, r.stat) >= r.gte);

// La entrada de la condición en el buzón, o null.
/** @type {(s: Pick<Progress, "inbox">, id: string) => Mail | null} */
export const entry = (s, id) =>
  inbox(s).find((e) => e && typeof e === "object" && e.id === id) ?? null;

// Su estado: null (no ha llegado), o uno de STATES. Un estado que no se
// reconoce (un guardado editado) cuenta como pendiente: se vuelve a
// entregar en lugar de perderse.
/**
 * @param {Pick<Progress, "inbox">} s
 * @param {string} id
 * @returns {Mail["state"] | null}
 */
export function status(s, id) {
  const e = entry(s, id);
  if (!e) return null;
  return STATES.includes(e.state) ? e.state : "pending";
}

// Encola la condición si se cumple y no estaba. Devuelve la entrada nueva
// o null. Idempotente.
/**
 * @param {Progress} s
 * @param {Condition} cond
 * @param {number} now
 * @returns {Mail | null}
 */
export function check(s, cond, now) {
  if (!Array.isArray(s.inbox) || !s.stats) return null;
  if (entry(s, cond.id) || !met(s, cond)) return null;
  /** @type {Mail} */
  const e = { id: cond.id, state: "pending", at: now };
  s.inbox.push(e);
  return e;
}

// Pendiente → entregada (se guarda antes de animarla). Devuelve la entrada.
/**
 * @param {Pick<Progress, "inbox">} s
 * @param {string} id
 * @param {number} now
 */
export function deliver(s, id, now) {
  const e = entry(s, id);
  if (e && status(s, id) === "pending") {
    e.state = "delivered";
    e.delivered = now;
  }
  return e;
}

// → abierta (se guarda antes de pasar a lo que abre). Devuelve la entrada.
/**
 * @param {Pick<Progress, "inbox">} s
 * @param {string} id
 * @param {number} now
 */
export function open(s, id, now) {
  const e = entry(s, id);
  if (e && e.state !== "opened") {
    e.state = "opened";
    e.opened = now;
  }
  return e;
}

// Evalúa las condiciones después de cada evento que mueve un contador.
// Devuelve la función que las da de baja.
/**
 * @param {Condition[]} conds
 * @returns {() => void}
 */
export function watch(conds) {
  const offs = EVENTS.map((type) =>
    on(type, (s, e) => {
      for (const c of conds) check(s, c, e.at ?? Date.now());
    }),
  );
  return () => offs.forEach((off) => off());
}
