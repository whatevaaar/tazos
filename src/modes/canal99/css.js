// La identidad de Canal 99 en el inicio y en «A jugar» (`mode.css`, que
// src/present/stage.js agrega al final del body): el monitor encendido, con
// sus líneas y su cian, y la mosca del 99. La forma de la tarjeta es de
// todos (src/ui/home-css.js). Las cortinillas
// están en estilos.css (ADR 0014); lo demás del canal sigue en index.html.
import { css as entrada } from "./entrada-css.js";
import { css as instantes } from "./instantes-css.js";
import { css as poder } from "./poder-css.js";
import { css as regalo } from "./regalo-css.js";

export const css =
  `
.canal {
  --id-fondo: repeating-linear-gradient(#0000 0 3px, #67eeff14 3px 4px),
    radial-gradient(at 18% 50%, #1b2c6b, #07091d 62%);
  --id-texto: #f2fbff;
  --id-acento: #67eeff;
  --id-sombra: #129fff;
}
.campana.canal .mosca {
  padding: 0 7px;
  color: var(--ink);
  background: var(--sun);
  border: 2px solid var(--ink);
  border-radius: 7px;
  font: italic 27px/1.25 Anton, sans-serif;
  rotate: -6deg;
}
` +
  regalo +
  poder +
  entrada +
  instantes;
