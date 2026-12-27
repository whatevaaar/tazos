// El Coleccionista (C4): archivo de decomisos. Su tema es dato en
// ../themes.js; esto es su CSS, que index.js suma a `mode.css`.
//
// - Ficha (section.c-coleccionista, 750 ms): su huella en lima junto al
//   título y una lupa que entra, la recorre y se asienta sobre ella. El
//   retrato, sobre fieltro petróleo.
// - Corte (#corte.c-coleccionista, 450 ms): fieltro con el aro de la lupa
//   abierto sobre la pila; el aro crece hasta salir de la pantalla.
// - Motivo (.motivo-mesa.c-coleccionista): las fundas numeradas del borde
//   entregado (bordes/coleccionista.webp, un atlas de cuatro esquinas que
//   pinta border-image) y una lupa que barre el borde de arriba al cambiar
//   el turno. Las fundas respiran al cerrar cada ronda.
// - Remate: «encuadre» (ganas: la lupa enmarca la pila) y «decomiso»
//   (pierdes: queda un círculo vacío en el polvo y las fundas se apagan).
//
// Solo se animan transform y opacity. Con movimiento reducido no se mueve
// nada: el corte es un fundido corto y los remates se ven ya asentados.
import { marca, lupa, ficha } from "./comun.js";

const C = "c-coleccionista",
  LIMA = "#b4e000",
  HUELLA = marca("coleccionista", "#191722", LIMA),
  LUPA = lupa("#191722", LIMA);

export const css = `
${ficha(C)}
section.${C} h1 {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
}
/* La huella: lima sobre un disco de fieltro, al final del título. */
section.${C} h1::after {
  content: "";
  flex: none;
  width: 1.25em;
  height: 1.25em;
  margin-left: auto;
  border-radius: 50%;
  background:
    ${HUELLA} center / 82% no-repeat,
    radial-gradient(circle, #0e4a4f 0 64%, #191722 65% 69%, #0000 70%);
  animation: c-col-huella 0.25s 0.05s ease-out backwards;
}
/* La lupa entra por la izquierda, recorre la huella y se asienta encima
   (el centro del vidrio sobre el de la huella). */
section.${C} h1::before {
  content: "";
  position: absolute;
  z-index: 1;
  right: -0.3em;
  top: 50%;
  width: 1.8em;
  height: 1.8em;
  margin-top: -0.72em;
  background: ${LUPA} center / contain no-repeat;
  pointer-events: none;
  animation: c-col-lupa 0.7s cubic-bezier(0.3, 0.7, 0.3, 1) backwards;
}
section.${C} > .retrato {
  background-color: #0e4a4f;
  box-shadow:
    inset 0 0 0 4px #0e4a4f,
    inset 0 -40px 60px #0006,
    4px 4px 0 #2b4fa8;
  animation: c-col-ficha 0.35s 0.1s ease-out backwards;
}
@keyframes c-col-huella {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
}
@keyframes c-col-lupa {
  0% {
    opacity: 0;
    transform: translateX(-75vw) rotate(-25deg);
  }
  20% {
    opacity: 1;
  }
  70% {
    transform: translateX(-0.25em) rotate(6deg);
  }
}
@keyframes c-col-ficha {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}

/* El corte: fieltro con el aro de la lupa sobre la pila, que crece. */
#corte.${C} {
  inset: -100%;
  background:
    radial-gradient(circle at 50% 48.3%, #0000 0 4.6%, #191722 4.7% 5.6%,
      ${LIMA} 5.7% 6%, #0000 6.1%),
    var(--piso, none) center / 256px,
    #0e4a4f;
  -webkit-mask: radial-gradient(circle at 50% 48.3%, #0000 0 4.6%, #000 4.7%);
  mask: radial-gradient(circle at 50% 48.3%, #0000 0 4.6%, #000 4.7%);
  transform-origin: 50% 48.3%;
  animation: c-col-corte 0.44s cubic-bezier(0.5, 0, 0.8, 0.6) forwards;
}
@keyframes c-col-corte {
  0% {
    transform: scale(0.85);
  }
  35% {
    transform: scale(1);
  }
  100% {
    transform: scale(16);
  }
}

/* El motivo: las fundas en las cuatro esquinas, bajo el encabezado. */
.motivo-mesa.${C} {
  position: absolute;
  inset: 0;
  --b: clamp(112px, 36vmin, 190px);
  border: var(--b) solid #0000;
  border-image: var(--club-borde-coleccionista, none) 50% / 1 / 0 stretch;
  opacity: 0.92;
}
/* La lupa del barrido: una franja del ancho de la mesa con la lupa en su
   extremo derecho, que cruza de izquierda a derecha por arriba. */
.motivo-mesa.${C}::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: calc(64px + env(safe-area-inset-top) - var(--b));
  height: 60px;
  margin: 0 calc(-1 * var(--b));
  background: ${LUPA} right center / 60px 60px no-repeat;
  opacity: 0;
  transform: translateX(-100%);
}
.motivo-mesa.${C}[data-cue="barrido"]::after {
  animation: c-col-barrido 0.7s ease-in-out;
}
.motivo-mesa.${C}[data-cue="pulso"] {
  animation: c-col-pulso 0.45s ease-out;
}
@keyframes c-col-barrido {
  0% {
    opacity: 0.95;
    transform: translateX(-100%);
  }
  100% {
    opacity: 0.95;
    transform: translateX(60px);
  }
}
@keyframes c-col-pulso {
  40% {
    opacity: 1;
    transform: scale(1.03);
  }
}

/* Los remates, sobre la pila (la partida ya terminó: no tapan un tiro). */
.motivo-mesa.${C}::before {
  content: "";
  position: absolute;
  left: 50%;
  top: calc(45% - 0.1 * var(--b));
  width: 46vmin;
  height: 46vmin;
  margin: -23vmin 0 0 -23vmin;
  border-radius: 50%;
  opacity: 0;
}
.motivo-mesa.${C}[data-outro="encuadre"]::before {
  width: 64vmin;
  height: 64vmin;
  margin: -25.6vmin 0 0 -25.6vmin;
  border-radius: 0;
  background: ${LUPA} center / contain no-repeat;
  opacity: 1;
  animation: c-col-encuadre 0.5s cubic-bezier(0.3, 0.7, 0.3, 1) backwards;
}
.motivo-mesa.${C}[data-outro="decomiso"]::before {
  border: 3px dashed #f5e7cacc;
  box-shadow: 0 0 0 9px #f5e7ca1f;
  opacity: 1;
  animation: c-col-polvo 0.6s ease-out backwards;
}
.motivo-mesa.${C}[data-outro="decomiso"] {
  opacity: 0.55;
}
@keyframes c-col-encuadre {
  from {
    opacity: 0;
    transform: translate(-40vw, -30vh) rotate(-20deg) scale(0.6);
  }
}
@keyframes c-col-polvo {
  from {
    opacity: 0;
    transform: scale(1.3);
  }
}

@media (prefers-reduced-motion: reduce) {
  section.${C} h1::before,
  section.${C} h1::after,
  section.${C} > .retrato,
  .motivo-mesa.${C},
  .motivo-mesa.${C}::before,
  .motivo-mesa.${C}::after {
    animation: none !important;
  }
  #corte.${C} {
    inset: 0;
    -webkit-mask: none;
    mask: none;
    transform: none;
    animation: c-funde 0.2s ease-out forwards !important;
  }
}
`;
