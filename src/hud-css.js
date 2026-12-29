// Estilos del encabezado de la mesa (src/hud.js). Era el CSS de la fase 68
// para Canal 99 (`main.onair`, en index.html); desde UX-2 vale para toda
// partida (`main.mesa`): la calle y Canal 99 se ven igual. Lo propio de la
// tele (el tercio inferior, el marco) sigue en index.html. Se inserta al
// final del body, así que gana a igual especificidad.
export const css = `
/* Fila 1: [☰] [letrero de turno] ··· [marcador], de 46 px y en una línea.
   El logo de la esquina le deja su lugar al turno. */
main.mesa header {
  gap: 10px;
}
main.mesa header b {
  display: none;
}
main.mesa header button {
  flex-shrink: 0;
}
#turno {
  flex-shrink: 0;
  padding: 5px 10px 4px;
  border: 3px solid var(--ink);
  border-radius: 8px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 3px 3px 0 var(--chili);
  font: 18px/1 Anton, sans-serif;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  white-space: nowrap;
  max-width: 46%;
  overflow: hidden;
  text-overflow: ellipsis;
  transform: rotate(-2deg);
}
#turno.mine {
  background: var(--sun);
}
main.mesa #turno {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  height: 46px;
  padding: 0 12px;
}
/* El marcador se lee primero; cede antes de sacar un botón de la pantalla
   (fase 65) y su borde derecho coincide con el de los botones de abajo. */
main.mesa output {
  line-height: 1.25;
  margin-right: 0;
  min-width: 0;
  overflow: hidden;
}
main.mesa output .marca {
  font-size: 19px;
  letter-spacing: 0.6px;
}
main.mesa output .cuenta {
  font-size: 14px;
}
/* Fila 2 (nav, al 13%): lo que se toca va a la derecha (Proponer torre,
   Cargar, el comercial); a la izquierda, el diálogo del rival. */
main.mesa nav {
  justify-content: flex-end;
  gap: 8px;
}

/* ☰: el menú como glifo, en la misma caja que cualquier botón. */
#home {
  position: relative;
  flex-shrink: 0;
  width: 46px;
  padding: 0;
  font-size: 0;
  background: var(--paper);
}
#home::before {
  content: "";
  position: absolute;
  left: 12px;
  right: 12px;
  top: 50%;
  height: 3px;
  margin-top: -1.5px;
  border-radius: 2px;
  background: var(--ink);
  box-shadow:
    0 -7px 0 var(--ink),
    0 7px 0 var(--ink);
}
/* Menú en pleno tiro: se queda presionado y avisa; la pausa abre al caer. */
#home[aria-pressed="true"] {
  background: var(--sun);
}
#home[data-hold]:not([data-hold=""])::after {
  content: attr(data-hold);
  position: absolute;
  left: 0;
  top: calc(100% + 8px);
  padding: 4px 10px;
  background: var(--paper);
  color: var(--ink);
  border: 3px solid var(--ink);
  border-radius: 8px;
  box-shadow: 3px 3px 0 var(--chili);
  font: 700 15px/1.1 "Barlow Condensed", sans-serif;
  letter-spacing: 0;
  text-transform: none;
  white-space: nowrap;
  pointer-events: none;
  animation: espera 0.18s ease-out;
}
@keyframes espera {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
}
@media (prefers-reduced-motion: reduce) {
  #home[data-hold]::after {
    animation: none;
  }
}

/* Fase 67: la etiqueta del poder, en una línea bajo el encabezado y tan
   ancha como él. */
main.mesa output .activa {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  padding: 2px 7px;
  border: 2px solid var(--ink);
  border-radius: 6px;
  background: var(--paper);
  color: var(--chili-text);
  text-shadow: none;
  font-size: 13px;
  line-height: 1.25;
  white-space: nowrap;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* La chica que manda se nombra una vez: en la etiqueta, o en el marcador
   con su poder como ícono donde la etiqueta no cabe (UX-2: antes el poder
   desaparecía en pantallas bajas). */
main.mesa output .girl,
main.mesa output .poder {
  display: none;
}
main.mesa output .poder {
  margin-left: 4px;
  padding: 0 4px 0 2px;
  border: 2px solid var(--ink);
  border-radius: 6px;
  background: var(--paper);
  color: var(--ink);
  text-shadow: none;
  font-size: 0.8em;
  line-height: 1.3;
  letter-spacing: 0;
  vertical-align: 0.1em;
}
/* UX-4: el ícono es un botón (no el de la fila: sin caja de 46 px). */
main.mesa output .poder {
  min-width: 0;
  min-height: 0;
  box-shadow: none;
  font-family: inherit;
  font-weight: inherit;
  text-transform: inherit;
  cursor: pointer;
}
main.mesa output .poder:active {
  transform: none;
}
main.mesa output .poder svg {
  width: 1.15em;
  height: 1.15em;
  margin-right: 1px;
  vertical-align: -0.2em;
}
/* Entre el encabezado y la fila 2 (13% − 3% del alto − 47 px) la etiqueta
   cabe desde 750 px de alto; en teléfonos angostos, con la chica, desde 720. */
@media (max-height: 749px) {
  main.mesa output .activa,
  main.mesa output .team {
    display: none;
  }
  main.mesa output .girl,
  main.mesa output .poder {
    display: inline;
  }
  /* UX-4: tocar el marcador (o su ícono) saca la etiqueta completa como
     globo. El marcador crece a 48 px de área táctil sin moverse; el globo
     no se come toques (la fila 2 y la mesa siguen debajo). */
  main.mesa output:has(.poder) {
    padding: 7px 0;
    margin-block: -7px;
    cursor: pointer;
  }
  main.mesa output.globo .activa {
    display: block;
    z-index: 3;
    width: max-content;
    padding: 5px 10px;
    border-width: 3px;
    border-radius: 8px;
    box-shadow: 3px 3px 0 var(--chili);
    font-size: 15px;
    white-space: normal;
    text-align: left;
    text-transform: none;
    pointer-events: none;
    animation: espera 0.18s ease-out;
  }
}
@media (max-height: 749px) and (prefers-reduced-motion: reduce) {
  main.mesa output.globo .activa {
    animation: none;
  }
}
@media (max-width: 340px) {
  main.mesa output .activa {
    font-size: 12px;
    padding: 1px 5px;
  }
}
@media (max-width: 340px) and (min-height: 720px) {
  main.mesa output .team {
    display: inline;
  }
  main.mesa output .activa {
    display: block;
  }
  main.mesa output .girl,
  main.mesa output .poder {
    display: none;
  }
}
/* El tablero de Canal 99: una caja por lado, como el marcador de la tele.
   Primero los puntos; debajo, los tiros como fichas que se gastan. */
main.mesa output.tablero {
  overflow: visible;
  text-shadow: none;
}
output.tablero br {
  display: none;
}
main.mesa output.tablero .marca {
  display: flex;
  gap: 5px;
}
/* --f: una ficha. En dos filas de tres se cuentan de un vistazo, como en un
   dado, y caben grandes. */
output.tablero .lado {
  --f: 18px;
  display: grid;
  grid-template: 14px auto / auto minmax(0, 1fr);
  align-items: center;
  gap: 2px 4px;
  flex-shrink: 0;
  box-sizing: border-box;
  width: 93px;
  height: 62px;
  padding: 2px 5px 3px;
  border: 3px solid var(--ink);
  border-radius: 8px;
  background: #d9d0b8;
  color: var(--ink);
  text-align: left;
}
output.tablero .lado.on {
  background: var(--sun);
  box-shadow: 3px 3px 0 var(--chili);
}
output.tablero .quien {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  font: 800 13px/1 "Barlow Condensed", sans-serif;
  letter-spacing: 0;
  white-space: nowrap;
}
output.tablero .nombre {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
}
output.tablero .puntos {
  grid-area: 2 / 2;
  font: 27px/1 Anton, sans-serif;
  text-align: right;
}
output.tablero .fichas {
  grid-area: 2 / 1;
  display: grid;
  grid-template-columns: repeat(3, var(--f));
  gap: 2px;
}
output.tablero .fichas i {
  box-sizing: border-box;
  width: var(--f);
  height: var(--f);
  border: 2.5px solid var(--ink);
  border-radius: 50%;
  background: var(--chili);
}
/* Gastada: se vuelve un punto. Cambia el tamaño y no solo el color. */
output.tablero .fichas .ya {
  border-color: #0000;
  background: var(--ink) content-box;
  opacity: 0.45;
  transform: scale(0.4);
}
/* Mientras se gasta sigue roja: se ve cuál se va. */
output.tablero .fichas .gasta {
  border-color: var(--ink);
  background: var(--chili);
}
/* Las mangas de Tito van en la segunda fila, bajo sus tres tiros. */
output.tablero .mangas {
  grid-column: 1 / -1;
  height: var(--f);
  color: var(--chili-text);
  font: 21px / var(--f) "Barlow Condensed", sans-serif;
  letter-spacing: 1px;
}
/* Junto al nombre: el tiro extra, que no gasta ficha, y la carga de Gallo. */
output.tablero .libre,
output.tablero .carga {
  flex-shrink: 0;
  padding: 0 4px;
  border-radius: 5px;
  background: #07091d;
  color: #fff;
  font-size: 12px;
  line-height: 14px;
}
output.tablero .libre {
  background: #1c7350;
  font-size: 14px;
}
main.mesa output.tablero .cuenta:not(.callada) {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  padding: 1px 7px;
  border: 2px solid var(--ink);
  border-radius: 6px;
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
}
output.tablero .callada {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
/* El letrero cede el ancho: si no cabe en un renglón, usa dos. */
main.mesa header:has(output.tablero) #turno {
  flex: 0 1 auto;
  min-width: 0;
  max-width: none;
  padding: 0 8px;
  font-size: 16px;
  letter-spacing: 0;
  line-height: 1.05;
  text-align: center;
  text-wrap: balance;
  white-space: normal;
}
main.mesa header:has(output.tablero) output {
  flex-shrink: 0;
}
/* El último tiro: el letrero cambia de color y entra de golpe, una vez. */
main.mesa #turno.ultimo {
  background: var(--chili-text);
  color: #fff;
  box-shadow: 3px 3px 0 var(--sun);
}
/* Tu último tiro, dicho en grande: entre la torre y tu chapa. */
#flash.ultimo {
  top: 59%;
  background: var(--chili-text);
  color: #fff;
  box-shadow: 5px 5px 0 var(--sun);
}
#flash.ultimo small {
  color: var(--sun);
}
/* Por qué se ganó o se perdió: la primera línea de cada resultado. */
section small.porque {
  display: block;
  max-width: 340px;
  margin: 0 auto 1.4vh;
  color: var(--paper);
  font: 700 21px/1.18 "Barlow Condensed", sans-serif;
  text-wrap: balance;
}
/* Pantallas bajas: en un renglón, para que el botón siga a la vista. */
@media (max-height: 640px) {
  section small.porque {
    margin-bottom: 0.4vh;
    font-size: 17px;
  }
  section:has(.porque) .marcador {
    padding-block: 3px;
  }
  section:has(.porque) h1 {
    margin-block: 0 0.6vh;
  }
}
@media (prefers-reduced-motion: no-preference) {
  output.tablero .fichas .gasta {
    animation: gasta 0.7s ease-in both;
  }
  #turno.ultimo {
    animation: ultimo 0.45s ease-out;
  }
}
/* Entera, salta, y se apaga hasta quedar en punto. */
@keyframes gasta {
  0% {
    opacity: 1;
    transform: none;
  }
  35%,
  50% {
    opacity: 1;
    transform: scale(1.5);
  }
}
@keyframes ultimo {
  40% {
    transform: scale(1.18) rotate(-4deg);
  }
}
@media (max-height: 749px) {
  main.mesa output.tablero .cuenta:not(.callada) {
    clip-path: inset(50%);
  }
}
@media (max-width: 380px) {
  main.mesa header:has(output.tablero) {
    gap: 7px;
  }
  main.mesa output.tablero .marca {
    gap: 3px;
  }
  output.tablero .lado {
    --f: 15px;
    column-gap: 1px;
    width: 77px;
    height: 54px;
    padding: 1px 3px 2px;
    row-gap: 1px;
  }
  output.tablero .quien {
    font-size: 11.5px;
    letter-spacing: -0.2px;
  }
  output.tablero .puntos {
    font-size: 22px;
  }
  output.tablero .puntos.dos {
    font-size: 15px;
  }
  output.tablero .carga {
    padding: 0 2px;
    font-size: 11px;
  }
  main.mesa header:has(output.tablero) #turno {
    padding: 0 6px;
    font-size: 14px;
    letter-spacing: 0;
  }
}
/* El poder de la chica, en la caja, es su ícono: al tocar sale completo. */
main.mesa output.tablero .poder {
  flex-shrink: 0;
  margin: 0;
  padding: 0 1px;
  border: 0;
  background: none;
  font-size: 13px;
  line-height: 1;
}
main.mesa output.tablero .poder span {
  display: none;
}
/* El tablero es más alto que la fila: con espacio crece hacia abajo, y su
   etiqueta con él; en pantallas bajas se reparte y no llega a la fila 2. */
@media (min-height: 750px) {
  main.mesa output.tablero {
    align-self: flex-start;
    margin-bottom: -16px;
  }
  main.mesa output.tablero .activa,
  main.mesa output.tablero .cuenta:not(.callada) {
    top: calc(100% + 18px);
  }
  /* En la app, bajo el notch: la fila 2 sigue al tablero. */
  main.mesa:has(output.tablero) nav,
  main.mesa:has(output.tablero) #say {
    top: max(13%, calc(env(safe-area-inset-top) + 68px));
  }
}
@media (max-height: 749px) {
  main.mesa output.tablero {
    margin-block: -8px;
  }
}
@media (max-height: 640px), (max-width: 340px) {
  main.mesa output .marca {
    font-size: 15px;
  }
  main.mesa output .cuenta {
    font-size: 12px;
  }
  #turno {
    font-size: 14px;
    max-width: none;
  }
}
/* Teléfonos angostos: el encabezado va en márgenes de 3% y la fila 2 lo
   sigue. */
@media (max-width: 380px), (max-height: 540px) {
  main.mesa nav {
    left: 3%;
    width: 94%;
  }  main.mesa output.apretado .marca {
    font-size: 13px;
    letter-spacing: 0.2px;
  }
}
`;

// Se agrega una sola vez, al final del body (en Node no hay document).
if (globalThis.document) {
  const s = document.createElement("style");
  s.id = "hud";
  s.textContent = css;
  document.body.append(s);
}
