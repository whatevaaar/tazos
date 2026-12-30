// La calle (ADR 0005, §3.1): sus assets (M12, §3.11) y sus encuentros, un
// rival por encuentro (M7, §3.2). No tiene reglas propias (rules: null): la
// partida es la del formato street.
//
// of(m)          el encuentro de una partida guardada: la de la calle no
//                dice su modo (m.mode, M8f) y nombra a su rival en m.rival;
//                la reta, a nadie.
// assets.grupos  carpeta → paquete: tools/build.js junta en `calle` cada
//                WebP importado que cumple la expresión (el primero que
//                cumple gana; lo que no cumple ninguna va a `inicio`).
// assets.llaves  (opcional) los WebP de assets/ que el modo nombra por su
//                ruta sin importarlos; entran a su paquete igual.
// assets.tarde   (opcional) los paquetes que no espera el arranque con
//                guardado, aunque el modo sí: llegan en segundo plano.
// assets.usa     los paquetes que esta pantalla necesita antes de abrir:
//                la puerta (src/activos.js) los espera con avance.
// assets.espera  el texto de la puerta.
//
// view           (M10) las vistas puras de sus pantallas (view.js, para
//                src/ui/screens.js): matchEnd, el fin de una partida.
// css            las fichas de repetidos de la apuesta (repes.js)
// shell(host)     (hub.js) sus pantallas: la apuesta, la reta, el resultado y
//                lo que dice su pausa. game.js lo crea una vez.
// progress       (M6) los eventos que la partida avisa al terminar
//                (`ended`) y cómo los anotan sus logros (`logros`); los
//                leen src/mastery.js y src/progress/bus.js.
import * as progress from "./progress.js";
import { encounters, of } from "./encounters.js";
import { cupo, gustos, partida } from "./repara.js";
import * as view from "./view.js";
import { shell } from "./hub.js";
import { css } from "./repes.js";

export default {
  id: "calle",
  encounters,
  rules: null,
  of,
  assets: {
    // Frentes de cada generación y reversos de Gen II en adelante: sobres,
    // rivales y la reta.
    grupos: {
      calle:
        /^assets\/mazmorra-infinita\/(?!.*-maldito\.webp$)|^assets\/gen3\/|^assets\/gen\d+\/fronts\/|^assets\/gen(?!1\/)\d+\/backs\//,
      // La segunda cara de los Malditos: solo se ve al revelar uno.
      malditos: /^assets\/mazmorra-infinita\/.*-maldito\.webp$/,
    },
    // Ni el arranque ni la puerta la esperan: llega tras el primer cuadro.
    tarde: ["malditos"],
    llaves: /^assets\/mazmorra-infinita\/[a-z-]+\.webp$/,
    usa: ["calle"],
    espera: "Juntando las chapas…",
  },
  progress,
  cupo,
  gustos,
  partida,
  view,
  css,
  shell,
};
