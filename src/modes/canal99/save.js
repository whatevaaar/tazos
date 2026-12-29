// El guardado de Canal 99 (ADR 0005 §3.10, M11): su slot en
// state.progress.canal99, con versión propia.
//
// {
//   v: 1,
//   tours, wins,  programaciones sintonizadas y ganadas
//   found,        los diseños de la serie que ya salieron de la bolsa
//   tour,         la programación al aire, o null (canal.js tune)
//   prize,        el último premio, hasta abrirlo
//   parked,       un programa a medias que espera («Salir y seguir después»)
//   last, next,   la última programación y la semilla de la siguiente
//   aired,        programas ganados alguna vez
//   memento,      la despedida (el Elenco), una vez por cuenta
//   flags: { told, usado, vistos },  lo que el canal ya enseñó: told, cómo
//                 se gana (el primer programa); usado, ya te pusiste un
//                 comercial; vistos, los programas que ya jugaste (reglas.js)
// }
//
// El slot nace la primera vez que se sintoniza (canal.js canalOf), o en el
// paso 5→6 de src/save.js desde el state.canal de antes (adopt). Los pasos
// del slot (steps) llevan sus versiones; fill completa y repara lo que la
// carga encuentra, incluida la partida de Tito sin plan (upgradeTito).
import { boss, own, plan } from "./canal.js";

export const VERSION = 1;

/** @import { Match, ModeSave } from "../../contratos.d.ts" */
/** @typedef {{ id: number, seed: number, eps: string[], at: number, again?: number, ad?: string | null }} Tour */
/**
 * @typedef {{
 *   v: number,
 *   tours: number,
 *   wins: number,
 *   found: number[],
 *   tour: Tour | null,
 *   prize: { tour: number, uid: number, opened: boolean, eps: string[] } | null,
 *   parked?: Match | null,
 *   last?: string[],
 *   next?: number,
 *   aired?: number,
 *   memento?: { uid: number, shown: boolean },
 *   flags: { told?: boolean, usado?: boolean, vistos?: string[] },
 * }} CanalSlot
 */
/** @type {() => CanalSlot} */
export const init = () => ({
  v: VERSION,
  tours: 0,
  wins: 0,
  found: [],
  tour: null,
  prize: null,
  flags: {},
});

// La cuenta del canal: slotOf solo lee; canalOf crea el slot la primera
// vez que hace falta (canal.js tune y lo demás de la programación).
/** @type {(s: any) => CanalSlot | null} */
export const slotOf = (s) => s?.progress?.canal99 ?? null;
/** @type {(s: any) => CanalSlot} */
export const canalOf = (s) => ((s.progress ??= {}).canal99 ??= init());

// steps[v] lleva el slot de v a v + 1. Hoy no hay pasos.
/** @type {ModeSave["steps"]} */
export const steps = {};

const isObject = (x) => !!x && typeof x === "object" && !Array.isArray(x);

// v5 → v6 (src/save.js): state.canal pasa a ser el slot, tal cual, con su
// versión, y `told` va a flags. Uno que no es objeto se queda donde está
// (save.js lo quita y avisa), igual que si `progress` no se puede leer.
export function adopt(d) {
  const c = d.canal;
  if (!isObject(c) || (d.progress !== undefined && !isObject(d.progress)))
    return;
  const { told, ...rest } = c;
  (d.progress ??= {}).canal99 = {
    v: VERSION,
    ...rest,
    flags: told ? { told: true } : {},
  };
  delete d.canal;
}

// Una partida de Tito guardada antes de la fase 69 no tenía plan: recibe el
// que su programación sortea hoy (la manga en la mesa sigue, con la regla
// nueva desde su siguiente pila). s: el guardado entero (la partida en la
// mesa es state.active). Devuelve si cambió algo.
export function upgradeTito(s) {
  const p = s?.progress?.canal99,
    t = p?.tour;
  let changed = false;
  for (const m of [s?.active, p?.parked]) {
    const tito = boss(m) ? m.mods.tito : null;
    if (!tito || tito.plan) continue;
    const { tour, seed } = own(m);
    tito.plan = plan(t && t.id === tour ? t : { seed, eps: [] });
    changed = true;
  }
  return changed;
}

// Completa lo que falte, sin tocar un slot del futuro. Idempotente.
export function fill(p, s) {
  if (!isObject(p) || p.v > VERSION) return p;
  if (!isObject(p.flags)) p.flags = {};
  upgradeTito(s);
  return p;
}

/** @type {ModeSave} */
export const save = { version: VERSION, init, steps, fill, adopt };
