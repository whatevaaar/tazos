// Each rival throws with the same physics; only taste and nerve differ.
export const rivals = {
  lola: {
    name: "Lola",
    tag: "La presumida de quinto",
    launcher: { id: 9, k: 1 },
    aim: 0.6,
    power: [0.45, 0.72],
    tilt: [0.4, 1.05],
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
    aim: 0.5,
    power: [0.8, 1],
    tilt: [0.3, 0.85],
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
    aim: 0.7,
    power: [0.35, 0.7],
    tilt: [0.3, 1.1],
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
// For whoever already beats Lola: the same physics, thrown like you would.
rivals.chuy = {
  name: "Chuy",
  tag: "El campeón de la cuadra",
  launcher: { id: 0, k: 0 },
  aim: 0.15,
  power: [0.6, 0.72],
  tilt: [0.6, 0.9],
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
export function line(who, event, rand = Math.random) {
  const list = rivals[who].lines[event];
  return list[Math.floor(rand() * list.length)];
}
// Lola restacks only while behind; Toño never; Memo always.
export function restack(who, won) {
  const rule = rivals[who].restack;
  return rule === "always" || (rule === "behind" && won[1] < won[0]);
}
