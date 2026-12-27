// La calle (ADR 0005, §3.1). Por ahora el modo solo declara sus assets
// (M12, §3.11); lo demás llega con M7.
//
// assets.grupos  carpeta → paquete: tools/build.js junta en `calle` cada
//                WebP importado que cumple la expresión (el primero que
//                cumple gana; lo que no cumple ninguna va a `inicio`).
// assets.llaves  (opcional) los WebP de assets/ que el modo nombra por su
//                ruta sin importarlos; entran a su paquete igual.
// assets.usa     los paquetes que esta pantalla necesita antes de abrir:
//                la puerta (src/activos.js) los espera con avance.
// assets.espera  el texto de la puerta.
//
// progress       (M6) los eventos que la partida avisa al terminar
//                (`ended`) y cómo los anotan sus logros (`logros`); los
//                leen src/mastery.js y src/progress/bus.js.
import * as progress from "./progress.js";

export default {
  id: "calle",
  assets: {
    // Frentes de cada generación y reversos de Gen II en adelante: sobres,
    // rivales y la reta.
    grupos: {
      calle: /^assets\/gen\d+\/fronts\/|^assets\/gen(?!1\/)\d+\/backs\//,
    },
    usa: ["calle"],
    espera: "Juntando los tazos…",
  },
  progress,
};
