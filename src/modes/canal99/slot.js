// El slot de Canal 99 en el guardado (state.progress.canal99): su versión,
// cómo nace y cómo se llega a él. No importa nada: lo usan las reglas
// (canal.js) y las migraciones (save.js), y así ninguno de los dos necesita
// al otro para encontrarlo (ADR 0013, cero ciclos). Sus campos, en save.js.
export const VERSION = 1;

/** @import { Match } from "../../contratos.d.ts" */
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
