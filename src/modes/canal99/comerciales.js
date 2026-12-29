// Los comerciales de Canal 99: qué hace cada marca, cuáles dos te tocan al
// ganar un programa y con cuál te quedas. Puro, sin la mesa (canal.js) ni
// DOM. Hay un lugar por programación (tour.ad): elegir otro reemplaza al que
// traes. Usarlo es un toque en tu turno y dura hasta que actúa; el que no
// llegó a actuar vuelve a su lugar al cerrar el programa.
//
// Al ganar, el regalo se decide con la semilla de la programación y se
// guarda en la misma escritura que la victoria:
//
//   tour.gift = { at, pair, held }   el programa que sigue, las dos marcas y
//                                    la que ya traías (o null)
//   tour.ad                          la que llevas: elegir la cambia luego
//                                    luego, y se puede cambiar otra vez
//   tour.seen = at                   ya seguiste: se cierra y se borra gift
//
// Recargar a media elección enseña las mismas dos y lo que llevabas. Un
// guardado de antes (at sin seen y sin gift) lo arma al preguntar.
import { draw } from "../../rng.js";

// note: lo que hace, en 8 palabras o menos (se lee en el regalo y al
// ponerlo). on: lo que espera ya puesto.
export const ads = {
  dinamita: {
    name: "Cereales Dinamita",
    short: "Dinamita",
    note: "Voltea la primera chapa que toques.",
    on: "estalla en tu próximo tiro",
  },
  pegatodo: {
    name: "Chicles Pegatodo",
    short: "Pegatodo",
    note: "La próxima chapa del rival no cuenta.",
    on: "espera el próximo volteo del rival",
  },
  refresco: {
    name: "Refresco Relámpago",
    short: "Relámpago",
    note: "Tu próximo turno sale gratis.",
    on: "tu próximo turno no se descuenta",
  },
  rayos: {
    name: "Lentes Rayos X",
    short: "Rayos X",
    note: "Tu próximo tiro cae justo en el aro.",
    on: "tu próximo tiro va exacto",
  },
  rebobin: {
    name: "Videoclub Rebobín",
    short: "Rebobín",
    note: "¿Fallaste? Se rebobina y repites.",
    on: "espera tu próximo fallo",
  },
};
// Fuera del sorteo: Rayos X quita un temblor que con el pulso del ADR 0009
// casi no pesa, así que no se regala hasta rediseñarlo. Quien ya lo trae lo
// conserva y lo usa.
export const RETIRED = ["rayos"];

// Los que chocan con la regla de un programa: Vicky ya rebobina, con Tito es
// un tiro y un tiro, y los escudos de Mandíbula ya se comen un volteo.
const clash = { rebobin: "chicas", refresco: "tito", pegatodo: "mandibula" };
export const why = {
  chicas: "Vicky ya rebobina",
  tito: "con Tito es un tiro y un tiro",
  mandibula: "los escudos de Mandíbula ya lo hacen",
};
export const fits = (ad, ep) => clash[ad] !== ep;

// El orden en que se turnan las marcas en una programación: barajadas una vez
// con su semilla, dos por victoria. Con cuatro, ninguna sale más de dos veces
// en los cuatro regalos y dos seguidos nunca traen las mismas.
const REEL = { mix: 0x2c1b3c6d, salt: 0x5eed99 };
export function reel(t) {
  const box = { s: Math.imul(t.seed | 0, REEL.mix) ^ REEL.salt },
    out = Object.keys(ads);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(draw(box) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.filter((ad) => !RETIRED.includes(ad));
}
// Las dos que tocan antes de t.at: las siguientes del carrete que caben en el
// programa que viene, nunca la que traes. Siempre hay dos: de cuatro, a lo
// más una choca y otra la llevas.
export function offer(t) {
  const order = reel(t),
    n = order.length,
    out = [];
  for (let k = 0; k < n && out.length < 2; k++) {
    const ad = order[(2 * (t.at - 1) + k + n) % n];
    if (ad !== t.ad && fits(ad, t.eps[t.at])) out.push(ad);
  }
  return out;
}
// Toca un regalo después de cada victoria antes de Tito, una vez.
export const due = (t) => !!t && t.at > 0 && t.seen !== t.at;

const known = (ad) => Object.hasOwn(ads, ad);
// El regalo que toca, o null. El guardado vale si es de este programa y sus
// marcas existen.
export function gift(t) {
  if (!due(t)) return null;
  const g = t.gift;
  if (g?.at === t.at && Array.isArray(g.pair) && g.pair.every(known)) return g;
  return (t.gift = { at: t.at, pair: offer(t), held: t.ad ?? null });
}
// Te llevas una de las dos, o con null te quedas como venías.
export function pickGift(t, ad = null) {
  const g = gift(t);
  if (g) t.ad = g.pair.includes(ad) ? ad : g.held;
}
// Seguir: el regalo se cierra con lo que llevas (ad: elegirlo de una vez).
export function tuneIn(t, ad = null) {
  if (ad) t.ad = ad;
  t.seen = t.at;
  delete t.gift;
}
