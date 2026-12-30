// Each rival throws with the same physics; only taste and nerve differ.
// Each one is an Opponent (src/match/opponent.js): the same shape as a
// show's host on Canal 99.
//
// trato: how they wager de a devis (apuesta.js): the new characters you can
// win from them in a day, and the finishes they accept and put down.
import { FINISH } from "../../collection.js";
import { speak } from "../../match/opponent.js";

const { plain, holo, jumbo, metal } = FINISH;

export const rivals = {
  lola: {
    name: "Lola",
    tag: "La presumida de quinto",
    launcher: { id: 9, k: 1 },
    style: { aim: 0.5, power: [0.45, 0.72], tilt: [0.43, 1.025] },
    restack: "behind",
    trato: { nuevas: 1, acepta: [plain, jumbo] },
    lines: {
      start: ["Va, pero no llores.", { real: "Esa chapa ya es mía." }],
      capture: ["¡Ándale!", "Te dije.", { real: "¡Ándale! Pa' mi colección." }],
      miss: ["Ash, se resbaló.", "Ni lo vi."],
      yours: ["Suerte de principiante.", "Uy, qué miedo."],
      yes: ["Va, apílalas. Igual te gano."],
      no: ["Nel, así se queda."],
      win: ["Otro día te va mejor."],
      lose: ["Revancha mañana, eh."],
    },
  },
  tono: {
    name: "Toño",
    tag: "Pega con todo",
    launcher: { id: 10, k: 2 },
    style: {
      ...{ aim: 0.5, power: [0.8, 1], tilt: [0.3, 0.85] },
      // Siempre que hay torre, también al abrir: es lo suyo.
      tecnicas: {
        martillo: {
          ...{ desde: 3, abre: true },
          ...{ aim: 0.26, power: [0.76, 0.9], tilt: [0.14, 0.3] },
        },
      },
    },
    restack: "never",
    trato: { nuevas: 1, acepta: [jumbo, metal] },
    lines: {
      start: ["¡Ahí te va el trancazo!", "Puro metal, compa."],
      capture: ["¡Pum! Eso es fuerza.", "¿Viste ese golpe?"],
      miss: ["Le di muy duro, ¿verdad?", "Se me fue."],
      yours: ["Ni dolió.", { real: "Bah, esa ni me gustaba." }],
      yes: ["Va, pero nomás porque sí."],
      no: ["¡Así se queda! Ahí está lo bueno."],
      win: ["La metálica no perdona."],
      lose: ["Hoy no era mi día.", { real: "Era mi chapa de la suerte…" }],
    },
  },
  memo: {
    name: "Memo",
    tag: "Apenas está aprendiendo",
    launcher: { id: 1, k: 0 },
    style: { aim: 0.7, power: [0.35, 0.7], tilt: [0.3, 1.1] },
    restack: "always",
    trato: { nuevas: 1, acepta: [plain] },
    lines: {
      start: ["¿Así se juega? Va.", "Me las prestó mi primo."],
      capture: ["¡Volteé! ¿Sí cuenta?", "¡Órale, salió!"],
      miss: ["Ups.", "Casi, ¿no?"],
      yours: ["¡Qué tiro!", "¿Cómo le hiciste?"],
      yes: ["Sí, sí, apílalas."],
      no: ["Mejor no."],
      win: ["¡Le gané a alguien!"],
      lose: ["Ya casi le agarro."],
    },
  },
};
// For whoever already beats Lola: the same physics, thrown like you would.
rivals.chuy = {
  name: "Chuy",
  tag: "El campeón de la cuadra",
  launcher: { id: 0, k: 0 },
  style: {
    ...{ aim: 0.12, power: [0.6, 0.72], tilt: [0.6, 0.9] },
    // Lee la mesa: el martillazo no lo gasta al abrir, que ahí rinde poco.
    tecnicas: {
      martillo: {
        desde: 4,
        ...{ aim: 0.05, power: [0.74, 0.84], tilt: [0.14, 0.3] },
      },
      barrido: { aim: 0.12, power: [0.78, 0.88], tilt: [1.04, 1.2] },
    },
  },
  restack: "behind",
  trato: { nuevas: 2, acepta: Object.values(FINISH) },
  lines: {
    start: ["A ver qué traes.", "Tira tú primero, si quieres."],
    capture: ["Borde, medio canto. Siempre.", "Así mero."],
    miss: ["Mmm. Me apuré.", "Ese te lo regalo."],
    yours: ["Buen tiro, eh.", "Ya le vas agarrando."],
    yes: ["Apílalas. Me gusta la torre."],
    no: ["Así está bien."],
    win: ["Vuelve cuando quieras."],
    lose: ["Ahora sí me ganaste. Otra."],
  },
};
// Between Toño and Chuy: tidy and dry, always the same firm stroke. She writes
// every throw down.
rivals.rebe = {
  name: "Rebe",
  tag: "Todo lo apunta en su libreta",
  launcher: { id: 19, k: 0, holo: true },
  style: {
    ...{ aim: 0.42, power: [0.76, 0.9], tilt: [0.6, 0.9] },
    // Renglón por renglón: lo que ya no está en torre, lo barre.
    tecnicas: {
      barrido: {
        solas: true,
        aim: 0.55,
        power: [0.78, 0.9],
        tilt: [1.04, 1.2],
      },
    },
  },
  restack: "behind",
  trato: { nuevas: 1, acepta: [plain, holo] },
  lines: {
    start: [
      "Espérame. Ya: página nueva.",
      "¿Tu nombre va con be o con uve?",
      { real: "Apunto lo tuyo aquí. Con pluma." },
    ],
    capture: ["Palomita.", "Anotada.", { real: "La paso a mi columna." }],
    miss: ["Eso no lo apunto.", "Tachón.", "Se me movió el renglón."],
    yours: ["Ajá. Anotado.", "Te pongo estrellita.", "Uy, con plumón rojo."],
    yes: ["Va. Cierro la libreta tantito."],
    no: ["No. Ya la dibujé así."],
    win: ["Con esta lleno la hoja.", "Firma aquí, porfa."],
    lose: ["Esta hoja la arranco.", { real: "Eran mías. Aquí dice. Decía." }],
  },
};
// Easiest first: the order the player meets them in.
export const LADDER = ["memo", "lola", "tono", "rebe", "chuy"];
// { real: "…" } only makes sense when tazos change hands (de a devis).
export const line = (who, event, rand = Math.random, real = false) =>
  speak(rivals[who].lines, event, rand, real);
// Lola restacks only while behind; Toño never; Memo always.
export function restack(who, won) {
  const rule = rivals[who].restack;
  return rule === "always" || (rule === "behind" && won[1] < won[0]);
}
