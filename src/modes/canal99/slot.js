// El slot de Canal 99 en el guardado (state.progress.canal99): su versión,
// cómo nace y cómo se llega a él. No importa nada: lo usan las reglas
// (canal.js) y las migraciones (save.js), y así ninguno de los dos necesita
// al otro para encontrarlo (ADR 0013, cero ciclos). Sus campos, en save.js.
export const VERSION = 1;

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
export const slotOf = (s) => s?.progress?.canal99 ?? null;
export const canalOf = (s) => ((s.progress ??= {}).canal99 ??= init());
