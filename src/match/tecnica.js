// Qué tiro pide la mesa: martillazo contra una torre, barrido contra una fila,
// precisión para lo demás. Lo leen los rivales que saben (rules.js cpu) y el
// jugador que mide el balance (tools/balance.js). Puro: solo ve las chapas.

/** @import { Seen, Style, Tecnicas } from "../contratos.d.ts" */

// columna: qué tan juntas están dos centros para ser la misma torre (radios).
// Una fila: la siguiente, sin encimarse ni quedar fuera de alcance, y casi en
// la línea del tiro (unidades de la mesa).
const MESA = { columna: 0.9, cerca: 1, lejos: 5, lado: 0.8 };
// A qué parte de la chapa le pega cada una: el centro o el borde de quien
// tira, en radios.
export const LABIO = { precision: 0.86, martillo: 0, barrido: 0.55 };

/** @type {(pts: Seen[], q: Seen) => number} */
const alto = (pts, q) =>
  pts.filter((o) => Math.hypot(o.x - q.x, o.z - q.z) < MESA.columna * q.r)
    .length;
// La de más arriba, cuántas hay en su columna y la primera de una fila, si la
// hay. rumbo: hacia dónde va el tiro en z (1 el rival, -1 tú).
/** @type {(pts: Seen[], rumbo: number) => { cima: Seen, alto: number, fila?: Seen }} */
export function lee(pts, rumbo) {
  const cima = pts.reduce((a, b) => (b.y > a.y ? b : a)),
    sigue = (q) =>
      pts.some((o) => {
        const lejos = rumbo * (o.z - q.z);
        return (
          lejos > MESA.cerca &&
          lejos < MESA.lejos &&
          Math.abs(o.x - q.x) < MESA.lado
        );
      }),
    filas = pts.filter((q) => alto(pts, q) === 1 && sigue(q));
  return {
    cima,
    alto: alto(pts, cima),
    // La que tiene más por delante.
    fila: filas.length
      ? filas.reduce((a, b) => (rumbo * (b.z - a.z) < 0 ? b : a))
      : undefined,
  };
}
// El tiro que elige quien sabe estas técnicas (rivals.js style.tecnicas):
// cada una dice con qué mano la tira y cuándo. abre: es el primer tiro de la
// partida, donde el martillazo se lleva dos a lo más.
/**
 * @param {Seen[]} pts
 * @param {Tecnicas} [sabe]
 * @param {{ rumbo?: number, abre?: boolean }} [mesa]
 * @returns {{ tiro: "precision" | "martillo" | "barrido", blanco: Seen, mano?: Partial<Style> }}
 */
export function elige(pts, sabe, { rumbo = 1, abre = false } = {}) {
  const v = lee(pts, rumbo),
    { martillo, barrido } = sabe ?? {};
  if (martillo && v.alto >= martillo.desde && (martillo.abre || !abre))
    return { tiro: "martillo", blanco: v.cima, mano: martillo };
  if (barrido && (v.fila || (barrido.solas && v.alto === 1)))
    return { tiro: "barrido", blanco: v.fila ?? v.cima, mano: barrido };
  return { tiro: "precision", blanco: v.cima };
}
