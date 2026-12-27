// Registro de modos (ADR 0005, §3.1): el único archivo fuera de
// src/modes/<id>/ que importa de un modo (lo revisa la regla `modes` de
// tools/check-repo.js). `modes` lleva lo que cada modo declara: sus assets
// (M12), sus encuentros y sus reglas (M7). El resto del juego todavía usa
// las reexportaciones de abajo, hasta M11. Se importa también en Node
// (tools/build.js y las pruebas): nada aquí puede importar arte ni física
// (M7: las reglas de Canal 99 ya no traen Rapier).
import calle from "./calle/index.js";
import canal from "./canal99/index.js";
import club from "./club/index.js";
import { makeFormat } from "../match/format.js";
import { stack } from "../match/modifiers.js";

// Un modo que también muestra tazos de otro espera sus paquetes antes que
// los propios. Lo decide el registro, el único que conoce a los dos.
const tambien = (modo, ...otros) => ({
  ...modo,
  assets: {
    ...modo.assets,
    usa: [...otros.flatMap((o) => o.assets.usa), ...modo.assets.usa],
  },
});

// El orden es el de la precarga en segundo plano (src/activos.js).
export const modes = { calle, canal99: tambien(canal, calle), club };

// Qué se juega en una partida guardada (M7): su encuentro, sus mods y su
// formato. Lo pregunta a cada modo (`of`); null si ninguno la reconoce. Los
// mods van en el orden de §3.4 (src/match/modifiers.js, M8a): las reglas
// del modo que aún no son modificadores (`rules`), los modificadores del
// encuentro y los extraMods que el modo vuelve a dar para esa partida
// (`extras(m)`: createMatch no los guarda). El estado no cambia de forma
// hasta M8f.
export function play(m) {
  for (const mode of Object.values(modes)) {
    const encounter = mode.of?.(m);
    if (!encounter) continue;
    const mods = stack(encounter, {
      registry: mode.modifiers,
      rules: mode.rules ? [mode.rules] : [],
      extraMods: mode.extras?.(m) ?? [],
    });
    return {
      encounter,
      mods,
      format: makeFormat(encounter.format, {
        mods,
        pile: encounter.table.pile.n,
      }),
    };
  }
  return null;
}

export * as canal99 from "./canal99/canal.js";
export { commercial, spots, tema } from "./canal99/cortinillas.js";
export { rivals, line, restack } from "./calle/rivals.js";
