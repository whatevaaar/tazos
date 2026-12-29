// Lo que comparten los CSS de los examinadores (C4): el arte vectorial como
// data URL y el escenario de la ficha vestida.
//
// La ficha de una prueba (introScreen) pasa por stage.intro, que le pone
// `cortinilla c-<id>` al panel; hub.js le devuelve `expediente`, así que
// sigue siendo papel. Las reglas de `section.cortinilla` de src/ui/cortinilla.css son
// de la tele de Canal 99: aquí se anulan las que chocan con el papel.
import { marcas } from "../arte.js";

// Un SVG como url() de CSS.
export const uri = (svg) =>
  'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';

// La marca de un examinador, tal cual o con un color cambiado por otro.
export const marca = (id, from, to) =>
  uri(from ? marcas[id].replaceAll(from, to) : marcas[id]);

// Una lupa construida en código (no es arte entregado): aro de tinta, vidrio
// con brillo y mango. El centro del vidrio queda en 40 % · 40 % de su caja.
export const lupa = (ink = "#191722", rim = "#b4e000") =>
  uri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<path d="M60 60L92 92" stroke="' +
      ink +
      '" stroke-width="13" stroke-linecap="round"/>' +
      '<circle cx="40" cy="40" r="29" fill="#fffaf02e" stroke="' +
      ink +
      '" stroke-width="9"/>' +
      '<circle cx="40" cy="40" r="23" fill="none" stroke="' +
      rim +
      '" stroke-width="2.5"/>' +
      '<path d="M24 34a17 17 0 0 1 12-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>' +
      "</svg>",
  );

// La ficha vestida de cualquier examinador: el papel manda sobre la tele.
export const ficha = (css) => `
section.expediente.${css} {
  background: var(--club-marfil, none) center / 256px repeat, var(--c-marfil);
}
section.expediente.${css} .quote {
  color: var(--c-tinta) !important;
  text-shadow: none;
}
section.expediente.${css} .regla {
  box-shadow: 4px 4px 0 var(--tema-accent, var(--c-borgona));
}
section.expediente.${css} .regla b {
  color: var(--c-borgona);
}
`;

// Las cuatro esquinas del borde entregado (assets/club/bordes/<id>.webp, un
// atlas 2×2) sobre la mesa: border-image pone cada cuadrante en su esquina,
// bajo el encabezado. --b es el lado de cada esquina: los pseudoelementos
// del motivo se ubican con él (el centro de la pila, 45 % de la pantalla
// por CY de src/match/camera.js, queda en `calc(45% - 0.1 * var(--b))`).
export const esquinas = (css, id) => `
.motivo-mesa.${css} {
  position: absolute;
  inset: 0;
  --b: clamp(112px, 36vmin, 190px);
  border: var(--b) solid #0000;
  border-image: var(--club-borde-${id}, none) 50% / 1 / 0 stretch;
  opacity: 0.92;
}
`;
