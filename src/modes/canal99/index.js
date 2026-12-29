// Canal 99 (ADR 0005, §3.1). Declara sus assets (M12, §3.11; la forma está
// en src/modes/calle/index.js), sus encuentros y sus reglas (M7, §3.2):
//
// encounters  un Encounter por programa (encounters.js)
// themes      { [id]: Theme } (M9, §3.7, themes.js): piso, cortinilla, corte
//             y firma de cada programa; src/present/stage.js los aplica
// css         su identidad en el inicio (css.js); lo demás, en estilos.css y index.html
// rules       las reglas de los programas que todavía no son modificadores,
//             en un solo objeto de hooks del motor (match.js), hasta M8b–e
// modifiers   (M8a) los modificadores por id (mods/): los que nombra un
//             encuentro y los comerciales que inyecta la programación
// extras(m)   (M8a) los extraMods de una partida guardada: los comerciales
//             que caben en su programa (commercials, encounters.js)
// episode(t)  el programa al aire de la programación t, como partida
// of(m)       el encuentro de una partida guardada, o null si no es de
//             Canal 99 (M8f: m.mode es "canal99" y m.enc el programa)
//
// view        (M10) las vistas puras de sus pantallas (view.js, para
//             src/ui/screens.js): matchEnd, closing, guide, prizeBag,
//             prizeOpen y keepsake
// reshape(m)  (M8f) una partida guardada en v4 (m.canal) en la forma de hoy
//             (reshape.js; el paso 4→5 de src/save.js)
// save        (M11) su slot en state.progress.canal99 (save.js, §3.10)
// run         (M11) la programación como RunDefinition (run.js, §3.6)
// progress    (M6) qué avisa un programa al bus de progreso y cómo lo
//             anotan sus logros (progress.js)
//
// Nada de esto importa física ni arte: el registro se lee en Node.
import { encounters, episode, commercials } from "./encounters.js";
import { modifiers } from "./mods/index.js";
import { canal99 as rules } from "./match.js";
import { themes } from "./themes.js";
import * as progress from "./progress.js";
import * as view from "./view.js";
import { reshape } from "./reshape.js";
import { partida, repara } from "./repara.js";
import { save } from "./save.js";
import { run } from "./run.js";
import { shell } from "./hub.js";
import { live } from "./live.js";
import { css } from "./css.js";

export default {
  id: "canal99",
  encounters,
  themes,
  css,
  rules,
  modifiers,
  extras: (m) => commercials(m.enc),
  episode,
  of: (m) => (m?.mode === "canal99" ? (encounters[m.enc] ?? null) : null),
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
  reshape,
  save,
  partida,
  repara,
  run,
  shell,
  live,
};
