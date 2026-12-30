// El Club del Último Tazo: todo lo que se ajusta sin tocar código (ADR 0005
// §6 C). Los números salen del gate de balance (`npm run club`,
// tools/club.js): si cambias uno, corre el gate y actualiza el golden
// (test/club.test.js) en el mismo PR.
//
// Decisiones del PO (C1, 27-dic), que este archivo no reabre:
// - Se empieza con un tazo que pone el examen; en cada prueba se apuesta
//   toda la colección temporal (el pool del run) y se avanza con lo que se
//   conserve o gane. Cero termina el intento. El álbum no se toca.
// - Budget de 6 tiros por lado; lo que queda en la mesa vuelve a su dueño.
// - El rival pone el doble de lo que apuestas, mínimo 2 y a lo más 5 (C3),
//   del catálogo de sobres, con la rareza de cada examinador.
// - Cuatro examinadores en orden fijo. Abre el aspirante; desempate por
//   muerte súbita sobre la mesa como está.
// - El lanzador lo presta la casa: no sale del pool ni del álbum.

// Los examinadores, en el orden en que se presentan.
export const ORDER = ["coleccionista", "fortuna", "quebranto", "cero"];

// El formato de todas las pruebas (src/match/format.js, budget).
/** @import { BudgetConfig } from "../../contratos.d.ts" */
/** @type {BudgetConfig} */
export const FORMAT = {
  kind: "budget",
  side: 6,
  run: 3,
  tiebreak: "sudden",
  early: true,
  leftover: "owner",
};

// El tazo con que se presenta el aspirante: lo pone el examen, del
// catálogo de sobres, de plástico.
export const START = { n: 1, k: 0, holo: false };

// El lanzador de la casa (lo presta el Club): id para mostrarlo, k el
// material con que tira (0 plástico, 1 jumbo, 2 metálico).
export const HOUSE = { id: 1, k: 0 };

// La apuesta del examinador: `ratio` veces la tuya, al menos `min` y a lo
// más `rivalMax` (C3: una torre de más de ~15 tazos ya no se lee en un
// teléfono y baja de 60 fps con la CPU a 4x; medido con
// tools/medir-club.mjs, ver el HANDOFF).
export const STAKE = { ratio: 2, min: 2, rivalMax: 5 };

// Rareza de lo que pone cada examinador: pesos de cada acabado del
// catálogo de sobres (collection.js rollAs): plástico, holográfico, jumbo,
// metálico. Sube de examinador en examinador.
export const RARITY = {
  coleccionista: [6, 3, 1, 0],
  fortuna: [4, 3, 2, 1],
  quebranto: [2, 2, 3, 3],
  cero: [1, 3, 3, 3],
};

// Cómo tira cada examinador (Opponent.style, src/match/rules.js cpu) y con
// qué lanzador. aim: el error al apuntar (menos, mejor); power y tilt, los
// rangos de fuerza e inclinación. De referencia: Memo 0.7, Lola 0.5, Chuy
// 0.15 con [0.6, 0.72] y [0.6, 0.9].
export const STYLE = {
  coleccionista: { aim: 0.95, power: [0.45, 0.75], tilt: [0.45, 1] },
  fortuna: { aim: 0.7, power: [0.35, 0.95], tilt: [0.35, 1.05] },
  quebranto: { aim: 0.6, power: [0.7, 0.95], tilt: [0.4, 0.9] },
  cero: { aim: 0.84, power: [0.4, 1], tilt: [0.5, 1] },
};
// Cómo tira cada examinador en las mesas de vidas (vidas.js objetivo): no
// falla al azar, su mira se mece alrededor del borde. error: cuánto se
// aparta, en radios de tazo (menos, mejor); power, su fuerza.
export const MIRA = {
  coleccionista: { error: 0.7, power: 0.48 },
  fortuna: { error: 0.93, power: 0.48 },
  quebranto: { error: 0.93, power: 0.48 },
};
// Cero empuja hacia el vacío (examen.js cpu): alcance es a qué parte de la
// distancia entre el centro de la mesa y tu tazo apunta (de 1 en adelante, lo
// toma por fuera y no falla); desvio, cuánto se mece de lado, a un compás propio de
// cada partida (la semilla): fijo, una centésima cambiaba todo el examen.
export const EMPUJE = { alcance: 0.995, desvio: 0.4, power: 0.72, tilt: 0.8 };
export const LAUNCHER = {
  coleccionista: { id: 33, k: 0 },
  fortuna: { id: 26, k: 1 },
  quebranto: { id: 40, k: 2 },
  cero: { id: 47, k: 2 },
};

// Las reglas de cada examinador (mods/), con sus opciones.
export const RULES = {
  // Lo raro del Coleccionista (holo, jumbo o metálico) viene en funda.
  coleccionista: { id: "fundas", from: 1 },
  // Cada tiro se echa a la suerte: con `p`, no gasta turno.
  fortuna: { id: "volado", p: 0.5 },
  // Cada `every` tiros tuyos en blanco, Quebranto se queda uno de tus
  // tazos de la mesa.
  quebranto: { id: "quiebre", every: 1 },
  // Cero exige una victoria además de conservar saldo.
  // Si Cero gana la prueba, el aspirante pierde todo lo que apostó.
  cero: { id: "vacio" },
};

// Al aprobar: cuántos tazos del saldo final elige el aspirante para su
// álbum, y el rango de socio según el tamaño de ese saldo (el mayor umbral
// que alcanza). Recalibrados en C3 con `rivalMax` (300 intentos por perfil):
// de los expertos que aprueban, ~12 % de honor, ~38 % vitalicio y ~50 %
// titular; el aprendiz, mitad suplente y mitad titular; el novato, suplente.
export const REWARD = {
  pick: 1,
  ranks: [
    { min: 1, rank: "Socio suplente" },
    { min: 5, rank: "Socio titular" },
    { min: 10, rank: "Socio vitalicio" },
    { min: 12, rank: "Socio de honor" },
  ],
  // El tazo con acabado Eclipse: el del último examinador que aprobaste.
  eclipse: { finish: "eclipse" },
  // Cuántas Eclipse atrasadas se cobran al entrar; las demás, a la siguiente.
  // Un guardado con un contador dañado no congela la puerta.
  atrasadas: 12,
};

// La invitación (C2): llega con la PRIMERA de estas condiciones, un
// contador del bus de progreso (src/progress/bus.js) y su umbral. Decisión
// del PO (27-dic): completar Canal 99 (toma el historial), 10 rondas
// ganadas (empieza en 0 para todos) o 10 tazos nuevos (sin la colección
// inicial). Varias a la vez dan una sola carta.
export const INVITE = {
  "runs.canal99": 1,
  "matches.won": 10,
  "designs.new": 10,
};

// El texto de la carta (la spec, docs/estetica/club.md). La firma es la
// del Club: nadie firma con nombre.
export const LETTER = {
  lines: [
    "Hemos estado observando tus partidas.",
    "Trae una sola chapa.",
    "Ven solo.",
  ],
  sign: "El Club de la Última Chapa",
};
