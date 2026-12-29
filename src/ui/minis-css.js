// Estilos de las miniaturas (src/ui/minis.js). Las medidas van en cqw: la
// mesita crece con el lugar que le den.
import { addStyles } from "../ui-css.js";

const css = `
.mini {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 200 / 110;
  container-type: size;
  overflow: hidden;
  border-radius: 8px;
  background: radial-gradient(ellipse at 50% 55%, #4f8c7f, #17413b 75%);
  perspective: 600px;
  pointer-events: none;
}
.mini > i {
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  font-style: normal;
}
.mini .chapa { transform-style: preserve-3d; -webkit-transform-style: preserve-3d; }
.mini svg { display: block; width: 100%; height: 100%; overflow: visible; }
.mini .chapa b {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: #1f8f86 center / cover;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  box-shadow:
    0 0 0 1.5px var(--ink),
    0 calc(var(--r) * 0.2) 0 0 #1c8a7d,
    0 calc(var(--r) * 0.2) 0 1.5px var(--ink);
}
/* Volteada: su reverso, con un aro de luz. */
.mini .chapa .reves {
  transform: rotateX(180deg);
  box-shadow:
    0 0 0 2px var(--ink),
    0 0 0 5px #ffe748,
    0 0 14px 6px #ffe748aa;
}
.mini .rival .cara {
  box-shadow:
    0 0 0 1.5px var(--ink),
    0 calc(var(--r) * 0.2) 0 0 var(--chili),
    0 calc(var(--r) * 0.2) 0 1.5px var(--ink);
}
/* La mecha encendida de Dinamita. */
.mini .mecha .cara::after {
  content: "";
  position: absolute;
  right: -14%;
  top: -14%;
  width: 40%;
  height: 40%;
  border-radius: 50%;
  background: radial-gradient(#fff 20%, #ffd400 45%, #ff5719 60%, #0000 72%);
}
.mini .letra b {
  position: absolute;
  transform: translate(-50%, -50%);
  white-space: nowrap;
  /* La cortinilla pinta sus <b>; estas son del dibujo. */
  color: #fff15a !important;
  font: 10cqw/1 Anton, sans-serif;
  -webkit-text-stroke: 0;
  text-shadow: 0.8cqw 1cqw 0 var(--ink), 0 0 1cqw var(--ink);
}
.mini :is(.bien, .mal) b {
  width: 17cqw;
  height: 17cqw;
  border-radius: 50%;
  background: #1f7a48;
  box-shadow: 0 0 0 0.8cqw var(--ink);
  color: #fff !important;
  font: 800 14cqw/17cqw "Barlow Condensed", sans-serif;
  text-align: center;
  text-shadow: none;
}
.mini .mal b { background: #c22525; }
.mini .ficha {
  border: 2px solid var(--ink);
  border-radius: 50%;
  background: var(--sun);
}
.mini .aura .cara {
  box-shadow: 0 0 0 2px var(--ink), 0 0 14px 7px #ffd34dcc;
}
.mini .doble b { font-size: 19cqw; }
.mini .foco { border: 2px solid #fff8; border-radius: 10px; background: #ffffff2e; }
.mini .pared {
  border: 2px solid var(--ink);
  background: repeating-linear-gradient(-45deg, #ffc21a 0 5cqw, #16130f 5cqw 10cqw);
}
.mini .cinta { background: repeating-linear-gradient(#fff3 0 2px, #0005 2px 6px); }
`;
if (globalThis.document) addStyles(globalThis.document, css, "minis");
