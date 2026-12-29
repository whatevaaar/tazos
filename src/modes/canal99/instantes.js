// El instante en que actúa un comercial: menos de un segundo, sobre la mesa y
// sin recibir toques. Nace donde pasó (el golpe, la chapa pegada) o entre la
// torre y tu mano, crece y se va hacia arriba, así que lo que volteó queda a
// la vista. Es HTML que solo mueve transform y opacity (instantes-css.js):
// el lienzo no dibuja nada de más.
//
//   pum     Cereales Dinamita: truena con la primera que toca
//   chicle  Chicles Pegatodo: se estira y regresa la chapa a la mesa
//   vhs     Videoclub Rebobín: la cinta corre para atrás
//   rayo    Refresco Relámpago: ese turno no gastó ficha
//
// Lentes Rayos X tiene el suyo en la mesa: su marca y el aro dorado (aim.js,
// sparks.js).
import { sound } from "../../fx/effects.js";
import { DIBUJOS } from "../../ui/minis-dibujos.js";

// Lo que dura (ms); lo mismo que instantes-css.js.
export const FX = 1000;
// Sonidos del juego (effects.js): cuál, volumen, velocidad del primero, lo
// que cambia y cuándo (ms). El trueno y el chicle ya suenan con su golpe.
const CLINK = 4,
  TAPE = 6;
export const RINGS = {
  ad: { i: CLINK, v: 0.4, from: 1.2, step: 0.4, at: [0, 90] },
  rayo: { i: CLINK, v: 0.5, from: 2, step: 0.4, at: [0, 110] },
  vhs: { i: TAPE, v: 0.4, from: 2.6, step: -0.3, at: [0, 90, 180, 270] },
};
export const ring = ({ i, v, from, step, at }) =>
  at.forEach((ms, k) => setTimeout(() => sound(i, v, from + step * k), ms));

// Hasta dónde llega el centro de la palabra, en partes del ancho.
const ORILLA = 0.32;
const marca = (id) => (kit) => `<img alt="" src="${kit.brands[id]}">`;
const dibujo = (id) => () => DIBUJOS[id];
const INSTANTES = {
  pum: { texto: "¡Pum!", arte: dibujo("pum") },
  chicle: { texto: "¡Pegada!", arte: dibujo("chicle") },
  vhs: { texto: "Rebobinando", arte: marca("rebobin") },
  rayo: { texto: "Turno gratis", arte: marca("refresco") },
};

export function createInstantes({ kit }) {
  let timer;
  // at: [x, y] en la mesa, o nada para su lugar de siempre.
  return function instante(kind, at = null) {
    const el = document.querySelector("#fx"),
      { texto, arte } = INSTANTES[kind];
    el.hidden = true;
    el.className = kind;
    el.innerHTML = `<div class="golpe"><i>${arte(kit)}</i><b>${texto}</b></div>`;
    const golpe = el.querySelector(".golpe");
    if (at) {
      golpe.style.setProperty("--x", Math.round(at[0]) + "px");
      golpe.style.setProperty("--y", Math.round(at[1]) + "px");
      // La palabra se arrima al centro si el golpe fue en la orilla.
      const W = document.querySelector("main").offsetWidth,
        cabe = Math.min(W * (1 - ORILLA), Math.max(W * ORILLA, at[0]));
      golpe.style.setProperty("--dx", Math.round(cabe - at[0]) + "px");
    }
    el.hidden = false;
    if (RINGS[kind]) ring(RINGS[kind]);
    clearTimeout(timer);
    timer = setTimeout(() => (el.hidden = true), FX);
  };
}
