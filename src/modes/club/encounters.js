// Los examinadores del Club como encuentros (ADR 0005 §3.2, C1). Cada uno
// es dato: su Opponent (cómo tira y qué dice), su regla (un modificador de
// mods/, con las opciones de config.js) y el formato común de las pruebas.
// La mesa es la apuesta: todo tu pool y el doble del examinador (run.js);
// `table.pile.n` es la mesa mínima (tu único tazo y sus dos).
//
// Las identidades se quedan ambiguas (docs/estetica/club.md): alias,
// frases cortas, nada de quién es quién.
import { ORDER, FORMAT, STYLE, LAUNCHER, RULES } from "./config.js";
import { BASE, themes } from "./themes.js";

const names = {
  coleccionista: "El Coleccionista",
  fortuna: "Madame Fortuna",
  quebranto: "Don Quebranto",
  cero: "El Número Cero",
};
// La regla en una frase, para la hoja de la prueba (C3).
export const rules = {
  coleccionista:
    "Sus tazos raros vienen en funda: el primer golpe directo solo rompe la funda.",
  fortuna: "Cada turno se echa a la suerte: si sale ala, no se gasta.",
  quebranto:
    "Cada tiro tuyo en blanco quiebra uno de tus tazos de la mesa, y se lo queda él.",
  cero: "Si pierdes la prueba, te vas en cero.",
};
// La regla en corto, para el HUD de la mesa (C3): cabe en una línea de un
// teléfono de 320 px.
export const brief = {
  coleccionista: "Fundas: el primer golpe solo rompe la funda",
  fortuna: "Volado: si sale ala, el turno no se gasta",
  quebranto: "Tiro en blanco: se queda uno de tus tazos",
  cero: "Si pierdes, te vas en cero",
};
const lines = {
  coleccionista: {
    start: ["Pieza nueva. Veamos de qué estás hecho.", "Todo se archiva."],
    capture: ["A la funda.", "Catalogado.", "Éste me faltaba."],
    miss: ["Mm. Mal pulso.", "Se me fue de la pinza."],
    yours: ["Interesante.", "Anotado."],
    win: ["Tu expediente sigue abierto."],
    lose: ["Lo devolveremos a su estante."],
  },
  fortuna: {
    start: ["Ya sé cómo termina. Tira igual.", "Las lunas no mienten."],
    capture: ["Estaba escrito.", "Ala."],
    miss: ["Luna.", "Hoy no me tocaba."],
    yours: ["Qué suerte la tuya.", "La suerte se cansa."],
    win: ["Te lo dije sin decírtelo."],
    lose: ["Siempre supe que esto pasaría."],
  },
  quebranto: {
    start: ["Todo se rompe. Lo bueno se repara.", "Cuidado con fallar."],
    capture: ["Crac.", "Eso se quebró."],
    miss: ["Mala junta.", "No pegó."],
    yours: ["Firme. Por ahora.", "Esa pieza aguanta."],
    win: ["Volverás entero. O no."],
    lose: ["Se cuarteó tu suerte."],
  },
  cero: {
    start: ["…", "Shh."],
    capture: ["…", "Cero."],
    miss: ["…"],
    yours: ["…"],
    win: ["Shh."],
    lose: ["Nada."],
  },
};

const encounter = (id) => ({
  id,
  opponent: {
    name: names[id],
    tag: rules[id],
    launcher: { ...LAUNCHER[id] },
    style: { ...STYLE[id] },
    lines: lines[id],
  },
  table: { pile: { from: "stake", n: 3 }, layout: "tower" },
  // Todo tu pool; el examinador pone el doble, del catálogo (run.js).
  stake: { player: "all", rival: { count: "double", from: "catalog" } },
  format: { ...FORMAT },
  // Abre siempre el aspirante.
  first: "player",
  modifiers: [{ ...RULES[id] }],
  // C4: el suyo (themes.js), o la sala de admisión si todavía no tiene.
  theme: Object.hasOwn(themes, id) ? id : BASE,
});

export const encounters = Object.fromEntries(
  ORDER.map((id) => [id, encounter(id)]),
);
