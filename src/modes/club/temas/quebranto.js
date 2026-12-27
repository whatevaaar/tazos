// Don Quebranto (C4): taller de restauración. Su tema es dato en
// ../themes.js; esto es su CSS, que index.js suma a `mode.css`.
//
// - Ficha (section.c-quebranto, 650 ms): su grieta cobalto se abre junto
//   al título y una junta dorada cruza el retrato de arriba abajo, como una
//   pieza reparada.
// - Corte (#corte.c-quebranto, 420 ms): la hoja de esmalte se parte en dos
//   por una fisura en zigzag y las mitades se separan sobre la mesa.
// - Motivo (.motivo-mesa.c-quebranto): los azulejos con flor cobalto y
//   juntas reparadas del borde entregado (bordes/quebranto.webp). Al
//   cambiar el turno, los azulejos tintinean; al cerrar cada ronda, una
//   junta dorada brilla arriba, bajo el encabezado.
// - Remate: «reparado» (ganas: un aro de juntas doradas alrededor de la
//   pila) y «quiebre» (pierdes: la grieta cobalto parte la pila).
//
// Solo se animan transform y opacity. Con movimiento reducido no se mueve
// nada: el corte es un fundido corto y los remates se ven ya asentados.
import { marca, uri, ficha, esquinas } from "./comun.js";

const C = "c-quebranto",
  TINTA = "#191722",
  COBALTO = "#163aab",
  ORO = "#f5c242",
  ESMALTE = "#b3ab98",
  GRIETA = marca("quebranto"),
  // La fisura del corte: el borde de las dos mitades (en % del ancho, de
  // arriba abajo). La mitad izquierda la usa tal cual; la derecha, igual.
  FISURA = [
    [52, -5],
    [46, 14],
    [57, 30],
    [44, 48],
    [55, 63],
    [47, 80],
    [53, 105],
  ],
  izq =
    "polygon(0 -5%, " +
    FISURA.map(([x, y]) => `${x}% ${y}%`).join(", ") +
    ", 0 105%)",
  der =
    "polygon(100% -5%, " +
    FISURA.map(([x, y]) => `${x}% ${y}%`).join(", ") +
    ", 100% 105%)",
  // Una junta reparada: zigzag de oro con borde de tinta.
  JUNTA = uri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 200" preserveAspectRatio="none">' +
      `<path d="M22 0L14 34L27 70L12 108L26 146L16 178L21 200" fill="none" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>` +
      `<path d="M22 0L14 34L27 70L12 108L26 146L16 178L21 200" fill="none" stroke="${ORO}" stroke-width="3.5" stroke-linejoin="round"/>` +
      "</svg>",
  ),
  // El aro de juntas doradas del remate: un círculo quebrado y reparado.
  ARO = uri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
      `<circle cx="100" cy="100" r="88" fill="none" stroke="${TINTA}" stroke-width="9"/>` +
      `<circle cx="100" cy="100" r="88" fill="none" stroke="${ORO}" stroke-width="5" stroke-dasharray="58 6 34 6 71 6 44 6 52 6 79 6 47 6"/>` +
      `<path d="M188 100l-14 6M12 100l14-8M100 12l-4 15M100 188l6-14" stroke="${ORO}" stroke-width="4" stroke-linecap="round"/>` +
      "</svg>",
  );

export const css = `
${ficha(C)}
section.${C} h1 {
  display: flex;
  align-items: center;
  gap: 10px;
}
/* La grieta cobalto, al final del título: se abre desde arriba. */
section.${C} h1::after {
  content: "";
  flex: none;
  width: 1.15em;
  height: 1.15em;
  margin-left: auto;
  background: ${GRIETA} center / contain no-repeat;
  transform-origin: 58% 0;
  animation: c-que-grieta 0.32s 0.08s cubic-bezier(0.6, 0, 0.4, 1) backwards;
}
/* El retrato, sobre esmalte, con la junta dorada que lo cruza. */
section.${C} > .retrato {
  position: relative;
  background-color: ${ESMALTE};
  box-shadow:
    inset 0 -40px 60px #0003,
    4px 4px 0 ${COBALTO};
}
section.${C} > .retrato::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 58%;
  width: 14%;
  background: ${JUNTA} center / 100% 100% no-repeat;
  transform-origin: 50% 0;
  pointer-events: none;
  animation: c-que-junta 0.4s 0.22s ease-out backwards;
}
@keyframes c-que-grieta {
  from {
    opacity: 0;
    transform: scaleY(0.05);
  }
}
@keyframes c-que-junta {
  from {
    opacity: 0;
    transform: scaleY(0);
  }
}

/* El corte: la hoja de esmalte se parte por la fisura y se abre. */
#corte.${C}::before,
#corte.${C}::after {
  inset: 0;
  background:
    var(--piso, none) center / 256px,
    ${ESMALTE};
  animation: c-que-parte 0.42s cubic-bezier(0.6, 0, 0.8, 0.5) forwards;
}
#corte.${C}::before {
  clip-path: ${izq};
  --lado: -62%;
}
#corte.${C}::after {
  clip-path: ${der};
  --lado: 62%;
}
@keyframes c-que-parte {
  0%,
  35% {
    transform: none;
  }
  45% {
    transform: translateX(calc(var(--lado) * 0.04)) rotate(0.6deg);
  }
  100% {
    transform: translateX(var(--lado)) rotate(4deg);
  }
}

/* El motivo: los azulejos reparados en las esquinas. */
${esquinas(C, "quebranto")}
.motivo-mesa.${C}[data-cue="tintineo"] {
  animation: c-que-tintineo 0.36s linear;
}
/* La junta que brilla al cerrar cada ronda, arriba al centro. */
.motivo-mesa.${C}::after {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(78px + env(safe-area-inset-top) - var(--b) - 23vmin);
  width: 16px;
  height: 46vmin;
  margin-left: -8px;
  background: ${JUNTA} center / 100% 100% no-repeat;
  transform: rotate(90deg);
  opacity: 0;
}
.motivo-mesa.${C}[data-cue="junta"]::after {
  animation: c-que-brillo 0.7s ease-out;
}
@keyframes c-que-tintineo {
  20% {
    transform: rotate(0.5deg);
  }
  45% {
    transform: rotate(-0.4deg);
  }
  70% {
    transform: rotate(0.2deg);
  }
}
@keyframes c-que-brillo {
  30%,
  70% {
    opacity: 1;
  }
}

/* Los remates, sobre la pila (la partida ya terminó). */
.motivo-mesa.${C}::before {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(45% - 0.1 * var(--b));
  width: 52vmin;
  height: 52vmin;
  margin: -26vmin 0 0 -26vmin;
  opacity: 0;
}
.motivo-mesa.${C}[data-outro="reparado"]::before {
  background: ${ARO} center / contain no-repeat;
  opacity: 1;
  animation: c-que-repara 0.55s cubic-bezier(0.3, 0.8, 0.3, 1) backwards;
}
.motivo-mesa.${C}[data-outro="quiebre"]::before {
  background: ${GRIETA} center / contain no-repeat;
  opacity: 0.9;
  transform-origin: 58% 0;
  animation: c-que-quiebre 0.35s cubic-bezier(0.7, 0, 0.3, 1) backwards;
}
@keyframes c-que-repara {
  from {
    opacity: 0;
    transform: rotate(-30deg) scale(1.25);
  }
}
@keyframes c-que-quiebre {
  from {
    opacity: 0;
    transform: scaleY(0.05);
  }
}

@media (prefers-reduced-motion: reduce) {
  section.${C} h1::after,
  section.${C} > .retrato::after,
  .motivo-mesa.${C},
  .motivo-mesa.${C}::before,
  .motivo-mesa.${C}::after {
    animation: none !important;
  }
  #corte.${C} {
    inset: 0;
    background: ${ESMALTE};
    animation: c-funde 0.2s ease-out forwards !important;
  }
  #corte.${C}::before,
  #corte.${C}::after {
    display: none;
  }
}
`;
