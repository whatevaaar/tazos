// Bus de progreso (ADR 0005, §3.9 y M6): síncrono, determinista, sin DOM.
//
// Los modos avisan qué pasó (`emit`) y no tocan contadores; el bus escribe
// los suyos en `s.stats` y luego llama a quien se suscribió (`on`): hoy,
// las maestrías y los logros (src/mastery.js). Las piezas entran al álbum
// por `grant`, que avisa `tazo:added`.
//
// Eventos, solo los que tienen consumidor hoy:
//   "match:end"    { mode, won, rounds, … }  maestrías, logros, "matches.won"
//   "run:complete" { mode, run }             logros, "runs.<mode>"
//   "tazo:added"   { id, how, first, counts? }  "designs.new"
// (`run:fail` llega cuando alguien lo lea.)
//
// La capa genérica no crea campos en el estado (hallazgo del spike del
// ADR 0005): `stats`, `inbox`, `designs` y `granted` los crea el guardado
// (src/save.js, v4). En un estado sin ellos (las cuentas de tools/campaign.js
// o una prueba con `fresh()` a secas) el bus no cuenta ni anota, y todo lo
// demás funciona igual.

/** @import { Progress, ProgressEvent, ProgressType, Tazo } from "../contratos.d.ts" */

/** @type {Map<ProgressType, ((s: any, event: any) => void)[]>} */
const subs = new Map();

// Se suscribe a un tipo de evento. `fn(s, event)` corre en el orden de
// suscripción. Devuelve la función que lo da de baja.
/**
 * @template {ProgressType} T
 * @param {T} type
 * @param {(s: any, event: Extract<ProgressEvent, { type: T }>) => void} fn
 * @returns {() => void}
 */
export function on(type, fn) {
  if (!subs.has(type)) subs.set(type, []);
  subs.get(type).push(fn);
  return () => {
    const list = subs.get(type),
      i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
  };
}

// Lo que el bus cuenta por su cuenta, antes de los suscriptores.
// "Rondas ganadas": la partida ganada más las rondas que trae dentro (las
// mangas de Tito). "Tazos nuevos": diseños que entran por primera vez.
/** @type {{ [T in ProgressType]: (e: Extract<ProgressEvent, { type: T }>) => Record<string, number> }} */
const counters = {
  "match:end": (e) => ({ "matches.won": (e.won ? 1 : 0) + (e.rounds ?? 0) }),
  "run:complete": (e) => ({ ["runs." + e.mode]: 1 }),
  "tazo:added": (e) => ({
    "designs.new": e.first && e.counts !== false ? 1 : 0,
  }),
};

// Avisa un evento: cuenta, llama a los suscriptores y lo devuelve (un
// suscriptor puede anotar en él lo que el que avisó quiera leer después).
/**
 * @template {ProgressEvent} E
 * @param {Progress} s
 * @param {E} event
 * @returns {E}
 */
export function emit(s, event) {
  const a = s.stats;
  if (a) {
    const add =
      /** @type {(e: ProgressEvent) => Record<string, number>} */ (
        counters[event.type]
      )?.(event) ?? {};
    for (const [k, n] of Object.entries(add)) if (n) a[k] = (a[k] ?? 0) + n;
  }
  for (const fn of [...(subs.get(event.type) ?? [])]) fn(s, event);
  return event;
}

// Un contador, 0 si nunca se contó.
/** @type {(s: Pick<Progress, "stats">, key: string) => number} */
export const stat = (s, key) => s.stats?.[key] ?? 0;
// El buzón (§3.9): vacío hasta C2, que encola la invitación del Club.
/** @param {Pick<Progress, "inbox">} s */
export const inbox = (s) => s.inbox ?? [];

// Mete piezas al álbum: les da uid, las agrega a `s.bag` y avisa
// `tazo:added` por cada una (`first`: el diseño nunca había estado en el
// álbum). Devuelve las piezas como quedaron.
//
// Idempotente con `key`: una recompensa con la misma llave se entrega una
// vez, aunque se vuelva a pedir (otra pestaña, una recarga, un reintento).
// La segunda vez no agrega nada y devuelve []. Sin `key`, quien llama
// cuida que no se repita (el sobre del día por `last`, la reta por
// `s.active`).
//
// `counts: false` (los sobres de bienvenida): sus diseños quedan vistos en
// `s.designs`, pero no suman a "designs.new", ni ahora ni al repetirse.
/**
 * @param {Progress} s
 * @param {Tazo[]} pieces
 * @param {string | null} [key]
 * @param {{ counts?: boolean }} [options]
 * @returns {Tazo[]}
 */
export function grant(s, pieces, key = null, { counts = true } = {}) {
  const ledger = s.granted;
  if (key != null && ledger?.includes(key)) return [];
  const added = pieces.map(({ got, ...d }) => ({
    ...d,
    uid: s.next++,
    ...(got ? { got } : {}),
  }));
  for (const d of added) {
    const seen = s.designs,
      first = seen ? !seen.includes(d.id) : !s.bag.some((o) => o.id === d.id);
    if (first && seen) seen.push(d.id);
    s.bag.push(d);
    emit(s, {
      ...{ type: "tazo:added", id: d.id, how: d.got?.how, first },
      ...(counts ? {} : { counts }),
    });
  }
  if (key != null && ledger) ledger.push(key);
  return added;
}
