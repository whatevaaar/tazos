// El guardado del Club (ADR 0005 §3.10, C1): su slot en
// state.progress.club, con versión propia.
//
// {
//   v: 1,
//   member: null | { number, since, rank, eclipse: { from, finish, paid } },
//   attempts,     intentos empezados (el folio de cada uno)
//   passed,       intentos aprobados
//   best,         récord: el saldo final más grande al aprobar
//   run: null | Run (run.js), el intento en curso, con su prueba a medias
//   last: null | { folio, outcome: "fail" | "complete", enc, start, end,
//                  quit, at }: la hoja de resultado del último intento
//   once: [],     las hojas que ya se mostraron (la de reglas, "rules")
// }
//
// El slot nace la primera vez que se entra al Club (slot(s)), no en la
// carga: mientras el Club no tenga pantalla (C3) ningún guardado cambia de
// forma. src/save.js migra con `steps` los slots que ya existen y nunca
// pisa uno del futuro.
export const VERSION = 1;

/** @import { Match, ModeSave, Tazo } from "../../contratos.d.ts" */
/**
 * El intento en curso (run.js).
 * @typedef {{
 *   revision?: number,
 *   folio: string,
 *   seed: number,
 *   started: number,
 *   at: number,
 *   pool: Tazo[],
 *   next: number,
 *   match: Match | null,
 *   log: { enc: string, start: number, end: number, winner: number | null }[],
 *   done: boolean,
 *   [field: string]: any,
 * }} Run
 */
/**
 * @typedef {{
 *   v: number,
 *   member: { number: string, since: number, rank: string, eclipse: { from: string, finish: string, paid: boolean, through?: number, latest?: number } } | null,
 *   attempts: number,
 *   passed: number,
 *   best: number,
 *   run: Run | null,
 *   last: { folio: string, outcome: "fail" | "complete", enc: string, start: number, end: number, quit: boolean, at: number, vidas?: boolean } | null,
 *   once: string[],
 * }} ClubSlot
 */
/** @type {() => ClubSlot} */
export const init = () => ({
  v: VERSION,
  member: null,
  attempts: 0,
  passed: 0,
  best: 0,
  run: null,
  last: null,
  once: [],
});

// steps[v] lleva el slot de v a v + 1. Hoy no hay pasos.
/** @type {ModeSave["steps"]} */
export const steps = {};

const isObject = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const isCount = (n) => Number.isInteger(n) && n >= 0;

// Completa lo que falte con los valores de init(), campo por campo.
// Idempotente; no toca un slot del futuro.
export function fill(p) {
  if (!isObject(p) || p.v > VERSION) return p;
  const base = init();
  for (const k of ["attempts", "passed", "best"]) if (!isCount(p[k])) p[k] = 0;
  for (const k of ["member", "run", "last"]) if (!isObject(p[k])) p[k] = null;
  if (!Array.isArray(p.once)) p.once = base.once;
  if (p.run && !(Array.isArray(p.run.pool) && isCount(p.run.at))) p.run = null;
  return p;
}

/** @type {ModeSave} */
export const save = { version: VERSION, init, steps, fill };
