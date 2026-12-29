// La regla de cada programa en 8 palabras o menos: lo que dice su cortinilla,
// junto a su miniatura (minis.js). La regla completa, con sus casos, es
// `rule` en canal.js y se lee con «?» y en la pausa.
import { shows, team } from "./canal.js";

export const cortas = {
  pancho: "Pancho tira con todo.",
  mugre: "Dos torres. Ellos se turnan.",
  chicas: "Cada ronda, un poder para los dos.",
  mandibula: "El primer golpe solo rompe el escudo.",
  rocco: "Rebota en la pared: vale doble.",
  profesor: "La marcada se copia si nadie la voltea.",
  gallo: "Carga un turno y suelta un cañonazo.",
  tito: "Lo mejor del sábado. Gana dos de tres.",
};
// Cómo se gana, la primera vez: contra quién y qué cuenta.
export const meta = (ep) => "Voltea más chapas que " + team(ep) + ".";

// Las Chicas se presentan en la mesa, cada una cuando le toca (mismo orden
// que tv.girls).
export const poderes = ["Todo flota", "Repites un tiro", "Todo al centro"];

// Los programas que ya jugaste (flags.vistos): su regla no te detiene otra
// vez. Tito no se anota: su repaso cambia cada sábado.
export const visto = (c, ep) => !!c?.flags.vistos?.includes(ep);
export function jugado(c, ep) {
  if (ep !== "tito" && !visto(c, ep) && Object.hasOwn(shows, ep))
    (c.flags.vistos ??= []).push(ep);
}
