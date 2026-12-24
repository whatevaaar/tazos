// Each rival throws with the same physics; only taste and nerve differ.
export const rivals = {
  lola: {
    name: "Lola",
    tag: "La presumida de quinto",
    launcher: { id: 9, k: 1 },
    spread: 1.0,
    power: [0.5, 0.95],
    tilt: [0.5, 1.05],
    restack: "behind",
    lines: {
      start: ["Va, pero no llores.", "Ese tazo ya es mío."],
      capture: ["¡Ándale! Pa' mi colección.", "Te dije."],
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
    spread: 1.6,
    power: [0.82, 1],
    tilt: [0.18, 0.55],
    restack: "never",
    lines: {
      start: ["¡Ahí te va el trancazo!", "Puro metálico, compa."],
      capture: ["¡Pum! Eso es fuerza.", "¿Viste ese golpe?"],
      miss: ["Le di muy duro, ¿verdad?", "Se me fue."],
      yours: ["Ni dolió.", "Bah, ese ni me gustaba."],
      yes: ["Va, pero nomás porque sí."],
      no: ["¡Así se queda! Ahí está lo bueno."],
      win: ["El metálico no perdona."],
      lose: ["Era mi tazo de la suerte…"],
    },
  },
  memo: {
    name: "Memo",
    tag: "Apenas está aprendiendo",
    launcher: { id: 1, k: 0 },
    spread: 2.1,
    power: [0.3, 0.75],
    tilt: [0.3, 0.9],
    restack: "always",
    lines: {
      start: ["¿Así se juega? Va.", "Me los prestó mi primo."],
      capture: ["¡Volteé uno! ¿Sí cuenta?", "¡Órale, salió!"],
      miss: ["Ups.", "Casi, ¿no?"],
      yours: ["¡Qué tiro!", "¿Cómo le hiciste?"],
      yes: ["Sí, sí, apílalos."],
      no: ["Mejor no."],
      win: ["¡Le gané a alguien!"],
      lose: ["Ya casi le agarro."],
    },
  },
};
export function line(who, event, rand = Math.random) {
  const list = rivals[who].lines[event];
  return list[Math.floor(rand() * list.length)];
}
// Lola restacks only while behind; Toño never; Memo always.
export function restack(who, won) {
  const rule = rivals[who].restack;
  return rule === "always" || (rule === "behind" && won[1] < won[0]);
}
