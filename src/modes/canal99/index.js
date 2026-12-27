// Canal 99 (ADR 0005, §3.1). Declara sus assets (M12, §3.11; la forma está
// en src/modes/calle/index.js), sus encuentros y sus reglas (M7, §3.2):
//
// encounters  un Encounter por programa (encounters.js)
// themes      los temas que un encuentro puede nombrar (las cortinillas)
// rules       las reglas de los programas, en un solo objeto de hooks del
//             motor (match.js) hasta que M8 las parta en modificadores
// episode(t)  el programa al aire de la programación t, como partida
// of(m)       el encuentro de una partida guardada, o null si no es de
//             Canal 99 (hasta M8f el estado no dice su modo: lo dice m.canal)
//
// view        (M10) las vistas puras de sus pantallas (view.js, para
//             src/ui/screens.js): matchEnd, closing, guide, prizeBag,
//             prizeOpen y keepsake
// progress    (M6) qué avisa un programa al bus de progreso y cómo lo
//             anotan sus logros (progress.js)
//
// Nada de esto importa física ni arte: el registro se lee en Node.
import { encounters, episode } from "./encounters.js";
import { canal99 as rules } from "./match.js";
import { temas } from "./cortinillas.js";
import * as progress from "./progress.js";
import * as view from "./view.js";

export default {
  id: "canal99",
  encounters,
  themes: Object.keys(temas),
  rules,
  episode,
  of: (m) => (m?.canal ? encounters[m.canal.ep] : null),
  assets: {
    // Tazos, pisos, marcas y escenarios del canal, y la hoja de ediciones.
    grupos: { canal: /^assets\/canal99\/|^editions\.webp$/ },
    // La guía y los logros también muestran tazos de la calle: el registro
    // (src/modes/index.js) suma aquí los paquetes que usa la calle.
    usa: ["canal"],
    espera: "Sintonizando Canal 99…",
  },
  progress,
  view,
};
