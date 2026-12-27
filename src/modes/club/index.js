// El Club del Último Tazo (ADR 0005, §3.1). C1: el modo completo sin
// pantalla. Nada lo abre todavía desde el juego (la invitación es C2 y el
// expediente C3); se juega en Node con `npm run club` (tools/club.js) y
// test/club.test.js.
//
// encounters  los cuatro examinadores (encounters.js), en el orden de
//             config.js ORDER
// rules       las reglas de la casa (match.js): marcan la partida
//             (m.mode, m.enc) y prestan el lanzador
// modifiers   la regla de cada examinador (mods/)
// of(m)       el encuentro de una partida guardada, o null si no es del Club
// trial       una prueba nueva como partida (match.js)
// run         el intento: begin, match, commit, choose, quit… (run.js)
// save        su slot en state.progress.club (save.js, §3.10)
//
// Assets (M12, §3.11): el paquete `club` está declarado pero pendiente
// hasta C4. assets/club/** está versionado y ningún código lo nombra, así
// que el paquete no existe y la puerta abre de inmediato. En C4 el arte se
// nombra por su llave (la ruta, «assets/club/…»), no con import, y entra
// con `llaves: /^assets\/club\//`: tools/build.js lo junta en `club`, fuera
// del HTML y de la primera descarga.
import * as config from "./config.js";
import { encounters } from "./encounters.js";
import { modifiers } from "./mods/index.js";
import { ID, rules, of, trial } from "./match.js";
import * as run from "./run.js";
import { save } from "./save.js";

export default {
  id: ID,
  title: "El Club del Último Tazo",
  encounters,
  rules,
  modifiers,
  of,
  trial,
  run,
  save,
  config,
  assets: {
    grupos: { club: /^assets\/club\// },
    llaves: null,
    usa: ["club"],
    // Pendiente (C3): la espera propia del Club es un papel en blanco.
    espera: "Abriendo el expediente…",
  },
};
