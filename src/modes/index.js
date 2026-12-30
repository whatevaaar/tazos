// Registro de modos (ADR 0005, §3.1): el único archivo fuera de
// src/modes/<id>/ que importa de un modo (lo revisa la regla `modes` de
// tools/check-repo.js). `modes` lleva lo que cada modo declara: sus assets
// (M12), sus encuentros y sus reglas (M7), y sus temas (`themes`, M9: los
// aplica src/present/stage.js) con, si quiere, su CSS (`css`, una cadena que
// stage.js agrega al final del body). El resto del juego todavía usa
// las reexportaciones de abajo, hasta M11. Se importa también en Node
// (tools/build.js y las pruebas): nada aquí puede importar arte ni física
// (M7: las reglas de Canal 99 ya no traen Rapier).
import calle from "./calle/index.js";
import canal from "./canal99/index.js";
import club from "./club/index.js";
import { makeFormat } from "../match/format.js";
import { stack } from "../match/modifiers.js";
import { look } from "../present/stage.js";
import { watch } from "../progress/conditions.js";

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
/** @import { Mode } from "../contratos.d.ts" */
/** @satisfies {Record<string, Mode>} */
export const modes = {
  calle,
  canal99: tambien(canal, calle),
  club: tambien(club, calle),
};

// C2 (§3.9): la condición de desbloqueo de cada modo (`unlock`, hoy solo la
// invitación del Club) se evalúa después de cada evento del bus que mueve
// un contador, y encola su entrada en el buzón una sola vez.
watch(
  Object.values(modes)
    .map((m) => m.unlock)
    .filter(Boolean),
);

// Qué se juega en una partida guardada (M7): su encuentro, sus mods, su
// formato y su tema (M9: el Theme que nombra el encuentro entre los del
// modo, o null). Lo pregunta a cada modo (`of`); null si ninguno la
// reconoce. Los mods van en el orden de §3.4 (src/match/modifiers.js, M8a):
// las reglas del modo que aún no son modificadores (`rules`), los
// modificadores del encuentro y los extraMods que el modo vuelve a dar para
// esa partida (`extras(m)`: createMatch no los guarda). Desde M8f la
// partida dice su modo (m.mode, m.enc), salvo la calle.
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
      theme: look(mode.themes, encounter.theme),
    };
  }
  return null;
}

export * as canal99 from "./canal99/canal.js";
export { rivals, line, restack } from "./calle/rivals.js";
