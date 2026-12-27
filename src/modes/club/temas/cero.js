// El Número Cero (C4): sala de registro. Su tema es dato en ../themes.js;
// esto es su CSS, que index.js suma a `mode.css`.
//
// - Ficha (section.c-cero, 700 ms): un iris negro se cierra sobre el
//   retrato y se vuelve a abrir; su marca (el disco con el óvalo rojo)
//   junto al título, con dos ecos que se apagan.
// - Corte (#corte.c-cero, 450 ms): el iris se cierra sobre la pila y se
//   vuelve a abrir sobre la mesa.
// - Motivo (.motivo-mesa.c-cero): los círculos descentrados y la única
//   marca roja del borde entregado (bordes/cero.webp). Al cambiar el turno,
//   un eco rojo se abre arriba, bajo el encabezado; al cerrar cada ronda,
//   la sala se queda en silencio (las esquinas se apagan un momento).
// - Remate: «abierto» (ganas: el iris se abre del todo y queda un aro rojo
//   alrededor de la pila) y «cerrado» (pierdes: el iris se cierra sobre la
//   pila y deja un hueco).
//
// Solo se animan transform y opacity. Con movimiento reducido no se mueve
// nada: el corte es un fundido corto y los remates se ven ya asentados.
import { marca, ficha, esquinas } from "./comun.js";

const C = "c-cero",
  TINTA = "#191722",
  ROJO = "#fe3717",
  GRAFITO = "#2b2838",
  // La marca de Cero sobre papel: sus ecos ya son de tinta.
  DISCO = marca("cero"),
  // Un iris: negro con un hueco redondo de `r` (en % del lado mayor) en
  // `at`. Se anima con transform: escalar abre o cierra el hueco.
  iris = (r, at = "50% 50%", aro = TINTA) =>
    `radial-gradient(circle at ${at}, #0000 0 ${r}%, ${aro} ${r + 0.1}% ${r + 0.5}%, ${TINTA} ${r + 0.6}%)`;

export const css = `
${ficha(C)}
section.${C} h1 {
  display: flex;
  align-items: center;
  gap: 10px;
}
/* La marca de Cero, al final del título; los ecos se apagan. */
section.${C} h1::after {
  content: "";
  flex: none;
  width: 1.2em;
  height: 1.2em;
  margin-left: auto;
  background: ${DISCO} center / contain no-repeat;
  animation: c-cer-eco 0.45s 0.2s ease-out backwards;
}
/* El retrato, en la sala de registro, con su iris. */
section.${C} > .retrato {
  position: relative;
  overflow: hidden;
  background-color: ${GRAFITO};
  box-shadow:
    inset 0 -40px 60px #0006,
    4px 4px 0 ${ROJO};
}
section.${C} > .retrato::after {
  content: "";
  position: absolute;
  inset: -100%;
  background: ${iris(5)};
  transform: scale(14);
  opacity: 0;
  pointer-events: none;
  animation: c-cer-iris 0.62s cubic-bezier(0.6, 0, 0.3, 1) backwards;
}
@keyframes c-cer-eco {
  from {
    opacity: 0;
    transform: translateX(-0.6em);
  }
}
@keyframes c-cer-iris {
  0% {
    opacity: 1;
    transform: scale(14);
  }
  45% {
    opacity: 1;
    transform: scale(0.4);
  }
  90% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: scale(14);
  }
}

/* El corte: el iris se cierra sobre la pila y se vuelve a abrir. La
   capa mide 3 pantallas: cerrada (0.4) aún cubre la pantalla y deja un
   hueco de ~3 % de la diagonal; a 12 el hueco ya la despeja. */
#corte.${C} {
  inset: -100%;
  background: ${iris(5, "50% 48.3%", ROJO)};
  transform-origin: 50% 48.3%;
  animation: c-cer-corte 0.44s cubic-bezier(0.5, 0, 0.5, 1) forwards;
}
@keyframes c-cer-corte {
  0% {
    transform: scale(12);
  }
  40%,
  50% {
    transform: scale(0.4);
  }
  100% {
    transform: scale(16);
  }
}

/* El motivo: los círculos descentrados y la marca roja en las esquinas. */
${esquinas(C, "cero")}
.motivo-mesa.${C}[data-cue="silencio"] {
  animation: c-cer-silencio 0.6s ease-in-out;
}
/* El eco rojo del cambio de turno, arriba al centro. */
.motivo-mesa.${C}::after {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(74px + env(safe-area-inset-top) - var(--b));
  width: 40px;
  height: 40px;
  margin: -20px 0 0 -20px;
  border-radius: 50%;
  border: 3px solid ${ROJO};
  opacity: 0;
}
.motivo-mesa.${C}[data-cue="eco"]::after {
  animation: c-cer-eco-turno 0.7s ease-out;
}
@keyframes c-cer-silencio {
  50% {
    opacity: 0.35;
  }
}
@keyframes c-cer-eco-turno {
  0% {
    opacity: 1;
    transform: scale(0.3);
  }
  100% {
    opacity: 0;
    transform: scale(2.4);
  }
}

/* Los remates, sobre la pila (la partida ya terminó). */
.motivo-mesa.${C}::before {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(45% - 0.1 * var(--b));
  width: 50vmin;
  height: 50vmin;
  margin: -25vmin 0 0 -25vmin;
  border-radius: 50%;
  opacity: 0;
}
.motivo-mesa.${C}[data-outro="abierto"]::before {
  border: 4px solid ${ROJO};
  opacity: 1;
  animation: c-cer-abre 0.5s ease-out backwards;
}
/* El iris cerrado: todo negro menos un hueco sobre la pila. */
.motivo-mesa.${C}[data-outro="cerrado"]::before {
  box-shadow:
    0 0 0 3px ${ROJO},
    0 0 0 200vmax #191722e0;
  opacity: 1;
  animation: c-cer-cierra 0.5s cubic-bezier(0.6, 0, 0.3, 1) backwards;
}
@keyframes c-cer-abre {
  from {
    opacity: 0;
    transform: scale(0.3);
  }
}
@keyframes c-cer-cierra {
  from {
    opacity: 0;
    transform: scale(3);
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
    background: ${TINTA};
    transform: none;
    animation: c-funde 0.2s ease-out forwards !important;
  }
}
`;
