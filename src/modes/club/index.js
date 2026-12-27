// El Club del Último Tazo (ADR 0005, §3.1). C1 lo dejó completo sin
// pantalla; C3 le da el expediente, las hojas del intento y la partida en
// vivo. Hasta la invitación (C2) solo se abre con ?club en la URL
// (hub.js `visible`): ningún jugador lo ve.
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
// themes      (C3) la sala de admisión, el tema base; (C4) uno por
//             examinador: mesa, ficha, corte, motivo y firma (themes.js)
// css         (C3) las pantallas del expediente (css.js); (C4) más el de
//             cada examinador (temas/<id>.js); (C5) la iniciación y la
//             credencial (socio.js)
// view        (C3) las vistas puras: expediente, hojas, HUD (view.js)
// socio       (C5) la iniciación, el tazo del Club y la credencial
//             (socio.js: vistas puras, su CSS y el gesto del Eclipse)
// shell       (C3) el expediente y la partida en vivo sobre la mesa de
//             game.js (hub.js)
//
// Assets (M12, §3.11; C3): el arte se nombra por su llave (la ruta,
// «assets/club/…»), no con import, y entra con `llaves`: tools/build.js lo
// junta en el paquete `club`, fuera del HTML y de la primera descarga. Los
// tazos del pool son del catálogo de sobres: el registro le suma el paquete
// de la calle (`tambien`). `arranque: false`: el arranque con guardado no
// espera este paquete (~2.7 MB); solo lo espera la puerta del Club.
//
// C5: el tazo del socio es del catálogo (collection.js MEMBER) y se ve en
// el álbum sin pasar por la puerta, así que sus dos tomas y el reverso de
// su familia (fronts/, eclipse/ y papel/forro) los importa art.js y van en
// `inicio`. Las caras de los otros examinadores no tienen tazo todavía: no
// entran a ningún paquete.
import * as config from "./config.js";
import { encounters } from "./encounters.js";
import { modifiers } from "./mods/index.js";
import { ID, rules, of, trial } from "./match.js";
import * as run from "./run.js";
import { save } from "./save.js";
import { themes } from "./themes.js";
import { css as papel } from "./css.js";
import { css as coleccionista } from "./temas/coleccionista.js";
import * as socio from "./socio.js";
import { css as fortuna } from "./temas/fortuna.js";
import { css as quebranto } from "./temas/quebranto.js";
import { css as cero } from "./temas/cero.js";
import * as view from "./view.js";
import { shell } from "./hub.js";

const PAQUETE = /^assets\/club\/(?!fronts\/|eclipse\/|papel\/forro\.webp$)/;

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
  themes,
  // El papel del expediente (C3), el de cada examinador (C4, temas/) y la
  // iniciación (C5, socio.js).
  css: papel + coleccionista + fortuna + quebranto + cero + socio.css,
  view,
  socio,
  shell,
  assets: {
    grupos: { club: PAQUETE },
    llaves: PAQUETE,
    usa: ["club"],
    arranque: false,
    // La espera propia del Club: un papel en blanco (texto aprobado por el
    // PO en C4).
    espera: "Abriendo el expediente…",
  },
};
