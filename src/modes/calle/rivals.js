// Each rival throws with the same physics; only taste and nerve differ.
// Each one is an Opponent (src/match/opponent.js): the same shape as a
// show's host on Canal 99.
import { speak } from "../../match/opponent.js";

export const rivals = {
  lola: {
    name: "Lola",
    tag: "La presumida de quinto",
    launcher: { id: 9, k: 1 },
    style: { aim: 0.5, power: [0.45, 0.72], tilt: [0.43, 1.025] },
    restack: "behind",
    lines: {
      start: ["Va, pero no llores.", { real: "Ese tazo ya es mío." }],
      capture: ["¡Ándale!", "Te dije.", { real: "¡Ándale! Pa' mi colección." }],
      miss: ["Ash, se resbaló.", "Ni lo vi."],
      yours: ["Suerte de principiante.", "Uy, qué miedo."],
      yes: ["Va, apílalos. Igual te gano."],
      no: ["Nel, así se queda."],
      win: ["Otro día te va mejor."],
      lose: ["Revancha mañana, eh."],
    },
  },
  tono: {
    name: "Toño",
    tag: "Pega con todo",
    launcher: { id: 10, k: 2 },
    style: { aim: 0.5, power: [0.8, 1], tilt: [0.3, 0.85] },
    restack: "never",
    lines: {
      start: ["¡Ahí te va el trancazo!", "Puro metálico, compa."],
      capture: ["¡Pum! Eso es fuerza.", "¿Viste ese golpe?"],
      miss: ["Le di muy duro, ¿verdad?", "Se me fue."],
      yours: ["Ni dolió.", { real: "Bah, ese ni me gustaba." }],
      yes: ["Va, pero nomás porque sí."],
      no: ["¡Así se queda! Ahí está lo bueno."],
      win: ["El metálico no perdona."],
      lose: ["Hoy no era mi día.", { real: "Era mi tazo de la suerte…" }],
    },
  },
  memo: {
    name: "Memo",
    tag: "Apenas está aprendiendo",
    launcher: { id: 1, k: 0 },
    style: { aim: 0.7, power: [0.35, 0.7], tilt: [0.3, 1.1] },
    restack: "always",
    lines: {
      start: ["¿Así se juega? Va.", "Me los prestó mi primo."],
      capture: ["¡Volteé! ¿Sí cuenta?", "¡Órale, salió!"],
      miss: ["Ups.", "Casi, ¿no?"],
      yours: ["¡Qué tiro!", "¿Cómo le hiciste?"],
      yes: ["Sí, sí, apílalos."],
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
  style: { aim: 0.12, power: [0.6, 0.72], tilt: [0.6, 0.9] },
  restack: "behind",
  lines: {
    start: ["A ver qué traes.", "Tira tú primero, si quieres."],
    capture: ["Borde, medio canto. Siempre.", "Así mero."],
    miss: ["Mmm. Me apuré.", "Ese te lo regalo."],
    yours: ["Buen tiro, eh.", "Ya le vas agarrando."],
    yes: ["Apílalos. Me gusta la torre."],
    no: ["Así está bien."],
    win: ["Vuelve cuando quieras."],
    lose: ["Ahora sí me ganaste. Otra."],
  },
};
// { real: "…" } only makes sense when tazos change hands (de a devis).
export const line = (who, event, rand = Math.random, real = false) =>
  speak(rivals[who].lines, event, rand, real);
// Lola restacks only while behind; Toño never; Memo always.
export function restack(who, won) {
  const rule = rivals[who].restack;
  return rule === "always" || (rule === "behind" && won[1] < won[0]);
}
