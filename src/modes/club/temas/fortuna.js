// Madame Fortuna (C4): mesa de lectura. Su tema es dato en ../themes.js;
// esto es su CSS, que index.js suma a `mode.css`.
//
// - Ficha (section.c-fortuna, 700 ms): su ala con el ocelo cubre el retrato
//   y se abre (pivota sobre su esquina) para descubrirlo. Tres fases de
//   luna turquesa junto al título.
// - Corte (#corte.c-fortuna, 420 ms): dos alas magenta con ocelo cubren la
//   pantalla y se abren hacia los lados sobre la mesa.
// - Motivo (.motivo-mesa.c-fortuna): las alas y las lunas del borde
//   entregado (bordes/fortuna.webp) en las esquinas. Al cambiar el turno,
//   las alas se pliegan y se vuelven a abrir; al cerrar cada ronda, una
//   luna cambia de fase arriba, bajo el encabezado.
// - Remate: «vuelo» (ganas: las alas se abren y se van) y «ocelo» (pierdes:
//   el ocelo se abre sobre la pila y te mira).
//
// Solo se animan transform y opacity. Con movimiento reducido no se mueve
// nada: el corte es un fundido corto y los remates se ven ya asentados.
import { marca, uri, ficha, esquinas } from "./comun.js";

const C = "c-fortuna",
  TINTA = "#191722",
  MAGENTA = "#ed2883",
  OCRE = "#ffd21a",
  LUNA = "#3fd0c4",
  ALA = marca("fortuna"),
  // Tres fases de luna (llena, media y creciente), en una fila.
  LUNAS = uri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 36">' +
      `<circle cx="18" cy="18" r="13" fill="${LUNA}" stroke="${TINTA}" stroke-width="3"/>` +
      `<circle cx="60" cy="18" r="13" fill="${TINTA}"/><path d="M60 5a13 13 0 0 1 0 26z" fill="${LUNA}"/>` +
      `<circle cx="60" cy="18" r="13" fill="none" stroke="${TINTA}" stroke-width="3"/>` +
      `<path d="M102 5a13 13 0 1 0 0 26a9 13 0 1 1 0-26z" fill="${LUNA}" stroke="${TINTA}" stroke-width="3"/>` +
      "</svg>",
  ),
  // El ocelo de frente: el ojo del ala que mira al jugador.
  OCELO = uri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120">' +
      `<ellipse cx="100" cy="60" rx="96" ry="56" fill="${MAGENTA}" stroke="${TINTA}" stroke-width="6"/>` +
      `<ellipse cx="100" cy="60" rx="72" ry="40" fill="${TINTA}"/>` +
      `<ellipse cx="100" cy="60" rx="50" ry="28" fill="${OCRE}"/>` +
      `<ellipse cx="100" cy="60" rx="22" ry="22" fill="${TINTA}"/>` +
      '<circle cx="92" cy="52" r="6" fill="#fff"/>' +
      "</svg>",
  ),
  // Media pantalla de ala: magenta con el ocelo y el borde de tinta.
  MEDIA = (lado) =>
    `radial-gradient(ellipse 21vmin 12vmin at ${lado === "izq" ? "44%" : "56%"} 46%, ${TINTA} 0 30%, ${OCRE} 31% 62%, ${TINTA} 63% 78%, #0000 79%),
    linear-gradient(${lado === "izq" ? "100deg" : "260deg"}, ${MAGENTA} 0 88%, ${TINTA} 88.5%)`;

export const css = `
${ficha(C)}
section.${C} h1 {
  display: flex;
  align-items: center;
  gap: 10px;
}
/* Las lunas, al final del título. */
section.${C} h1::after {
  content: "";
  flex: none;
  width: 2.2em;
  height: 0.66em;
  margin-left: auto;
  background: ${LUNAS} center / contain no-repeat;
  animation: c-for-lunas 0.3s 0.35s ease-out backwards;
}
/* El ala sobre el retrato: lo cubre y se abre pivotando en su esquina de
   abajo a la izquierda. Asentada (y sin movimiento) ya se fue. */
section.${C} > .retrato {
  position: relative;
  background-color: #12707a;
  box-shadow:
    inset 0 -40px 60px #0005,
    4px 4px 0 ${MAGENTA};
}
section.${C} > .retrato::after {
  content: "";
  position: absolute;
  inset: -8% -12% -4% -8%;
  background: ${ALA} center / contain no-repeat;
  transform-origin: 6% 94%;
  transform: rotate(-118deg);
  opacity: 0;
  pointer-events: none;
  animation: c-for-ala 0.62s cubic-bezier(0.5, 0, 0.3, 1) backwards;
}
@keyframes c-for-lunas {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
}
@keyframes c-for-ala {
  0%,
  30% {
    opacity: 1;
    transform: none;
  }
  85% {
    opacity: 1;
  }
}

/* El corte: dos alas cubren la pantalla y se abren hacia los lados. */
#corte.${C}::before,
#corte.${C}::after {
  top: -10%;
  bottom: -10%;
  width: 56%;
  animation: c-for-abre 0.42s cubic-bezier(0.55, 0, 0.75, 0.4) forwards;
}
#corte.${C}::before {
  left: 0;
  background: ${MEDIA("izq")};
  transform-origin: 0 50%;
  --giro: -80deg;
}
#corte.${C}::after {
  right: 0;
  background: ${MEDIA("der")};
  transform-origin: 100% 50%;
  --giro: 80deg;
}
@keyframes c-for-abre {
  0%,
  40% {
    transform: none;
  }
  80% {
    opacity: 1;
  }
  100% {
    transform: perspective(600px) rotateY(var(--giro)) scaleX(0.6);
    opacity: 0;
  }
}

/* El motivo: las alas y las lunas en las esquinas. */
${esquinas(C, "fortuna")}
.motivo-mesa.${C}[data-cue="pliegue"] {
  animation: c-for-pliegue 0.5s ease-in-out;
}
/* La luna que cambia de fase al cerrar cada ronda, arriba al centro. */
.motivo-mesa.${C}::after {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(66px + env(safe-area-inset-top) - var(--b));
  width: 30px;
  height: 30px;
  margin-left: -15px;
  border-radius: 50%;
  background: radial-gradient(circle at 70% 40%, ${TINTA} 0 52%, #0000 53%),
    ${LUNA};
  box-shadow: 0 0 0 3px ${TINTA};
  opacity: 0;
}
.motivo-mesa.${C}[data-cue="luna"]::after {
  animation: c-for-luna 0.8s ease-out;
}
@keyframes c-for-pliegue {
  45% {
    transform: scaleX(0.9);
    opacity: 0.75;
  }
}
@keyframes c-for-luna {
  0% {
    opacity: 0;
    transform: rotate(-90deg) scale(0.6);
  }
  35%,
  70% {
    opacity: 1;
    transform: rotate(0) scale(1);
  }
  100% {
    opacity: 0;
    transform: rotate(40deg) scale(0.9);
  }
}

/* Los remates, sobre la pila (la partida ya terminó). */
.motivo-mesa.${C}[data-outro="vuelo"] {
  opacity: 0.35;
  transform: scale(1.25);
  animation: c-for-vuelo 0.6s ease-in backwards;
}
.motivo-mesa.${C}::before {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(45% - 0.1 * var(--b));
  width: 62vmin;
  height: 37.2vmin;
  margin: -18.6vmin 0 0 -31vmin;
  background: ${OCELO} center / contain no-repeat;
  opacity: 0;
}
.motivo-mesa.${C}[data-outro="ocelo"]::before {
  opacity: 0.94;
  animation: c-for-ocelo 0.55s cubic-bezier(0.3, 0.8, 0.3, 1) backwards;
}
@keyframes c-for-vuelo {
  from {
    opacity: 0.92;
    transform: none;
  }
}
@keyframes c-for-ocelo {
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
    background: #12707a;
    animation: c-funde 0.2s ease-out forwards !important;
  }
  #corte.${C}::before,
  #corte.${C}::after {
    display: none;
  }
}
`;
