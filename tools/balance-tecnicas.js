// Los controles de los tres tiros (balance-bloques.js los junta con los demás):
// cuánto voltea y cuánto falla cada uno en cada mesa, y qué le hace a una
// partida saber elegir. Miden por el camino del juego: la técnica sale del
// agarre de la mano (balance.js players) y de lo que sabe el rival (rivals.js).
import { fire, kinds, players } from "./balance.js";
import { duel } from "./duels.js";
import { lab } from "../src/match/physics.js";
import { DRY } from "../src/match/rules.js";

const TIROS = 600,
  // Las mesas: el alto de una torre, o dónde está cada una suelta.
  MESAS = {
    "torre de 6": 6,
    "torre de 5": 5,
    "torre de 4": 4,
    "torre de 2": 2,
    "una sola": 1,
    "fila de 3": [
      [0, 2.5],
      [0, 0],
      [0, -2.2],
    ],
    "fila chueca": [
      [0, 2.5],
      [0.7, 0],
      [-0.3, -2.4],
    ],
  },
  // La de una partida al empezar.
  ALTA = "torre de 6",
  TORRES = ["torre de 5", ALTA],
  FILAS = ["fila de 3", "fila chueca"],
  // Precisión es el experto de siempre.
  MANOS = { precision: "experto", martillo: "martillo", barrido: "barrido" };

const pct = (v) => (100 * v).toFixed(0) + "%",
  pct1 = (v) => (100 * v).toFixed(1) + "%",
  media = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

const pon = (mesa) =>
  typeof mesa === "number"
    ? lab(mesa, Array(mesa).fill(0))
    : lab(
        mesa.length,
        mesa.map(() => 0),
        undefined,
        mesa.map(([x, z]) => ({ x, z, level: 0 })),
      );
// Muchos tiros de una mano a la misma mesa → volteos por tiro, los de cuando
// sí voltea, cuántos fallan y lo más que volteó uno.
function mide(mesa, who, abre = false) {
  const vols = Array.from({ length: TIROS }, () => {
      const g = pon(mesa),
        { flips } = fire(g, kinds[who], players[who](g, abre), abre);
      g.w.free();
      return flips;
    }),
    entran = vols.filter(Boolean);
  return {
    volteos: media(vols),
    entra: entran.length ? media(entran) : 0,
    falla: 1 - entran.length / TIROS,
    tope: Math.max(...vols),
  };
}
const volteos = (d, mesas, tiro) => media(mesas.map((m) => d[m][tiro].volteos));
// Cuánto más rinde un tiro que el mejor de los otros dos.
const ventaja = (d, mesas, tiro) =>
  volteos(d, mesas, tiro) -
  Math.max(
    ...Object.keys(MANOS)
      .filter((t) => t !== tiro)
      .map((t) => volteos(d, mesas, t)),
  );
const rinde = (tiro, mesas, donde, margen) => ({
  nombre: `${tiro} es lo que más rinde contra ${donde}`,
  cifra: (d) => ventaja(d, mesas, tiro),
  sobre: 0,
  margen,
  detalle: (d) =>
    Object.keys(MANOS)
      .map((t) => `${t} ${volteos(d, mesas, t).toFixed(2)}`)
      .join(" · "),
});

const tecnicas = {
  trozos: [...Object.keys(MESAS), "abrir"],
  mide: (_, que) =>
    que === "abrir"
      ? mide(MESAS[ALTA], "martillo", true)
      : [
          que,
          Object.fromEntries(
            Object.entries(MANOS).map(([t, who]) => [t, mide(MESAS[que], who)]),
          ),
        ],
  controles: [
    {
      nombre: "el martillazo que entra voltea unas tres",
      cifra: (d) => media(TORRES.map((m) => d[m].martillo.entra)),
      min: 2.5,
      margen: { hoy: 2.74, error: 0.02 },
      detalle: (d) =>
        TORRES.map((m) => `${m} ${d[m].martillo.entra.toFixed(2)}`).join(" · "),
    },
    ...[
      { nombre: "el martillazo es una apuesta", min: 0.18 },
      { nombre: "el martillazo no es un volado", max: 0.33 },
    ].map((c) => ({
      ...c,
      cifra: (d) => media(TORRES.map((m) => d[m].martillo.falla)),
      margen: { hoy: 0.24, error: 0.012 },
      detalle: (d) =>
        "un experto falla " +
        TORRES.map((m) => `${pct(d[m].martillo.falla)} en ${m}`).join(" · "),
    })),
    {
      nombre: "al abrir, el martillazo voltea dos a lo más",
      cifra: (d) => d.abrir.tope,
      max: 2,
      detalle: (d) =>
        `${d.abrir.volteos.toFixed(2)} por tiro · falla ${pct(d.abrir.falla)}`,
    },
    rinde("martillo", TORRES, "una torre alta", { hoy: 0.12, error: 0.037 }),
    rinde("barrido", FILAS, "una fila", { hoy: 1.3, error: 0.03 }),
    rinde("precision", ["una sola", "torre de 2"], "lo demás", {
      ...{ hoy: 1.1, error: 0.02 },
    }),
  ].map((c) => ({
    ...c,
    // Los trozos llegan como lista: [mesa, tiros]…, y al final la apertura.
    ...Object.fromEntries(
      ["cifra", "detalle"].map((k) => [k, (d) => c[k](porMesa(d))]),
    ),
  })),
  notas: (d) =>
    d.slice(0, -1).map(
      ([mesa, tiros]) =>
        `  ${mesa}: ` +
        Object.entries(tiros)
          .map(
            ([t, v]) => `${t} ${v.volteos.toFixed(2)} (${pct(v.falla)} falla)`,
          )
          .join(" · "),
    ),
};
function porMesa(d) {
  return { ...Object.fromEntries(d.slice(0, -1)), abrir: d.at(-1) };
}

// Partidas de calle entre manos: [quien juega, contra quién, cuántas].
const PARES = [
  ["novato", "memo", 2000],
  ["aprendiz", "memo", 600],
  ["aprendiz", "lola", 1200],
  ["aprendiz", "tono", 1000],
  ["aprendiz", "rebe", 1000],
  ["aprendiz", "chuy", 1000],
  ["lector", "chuy", 2000],
  ["lector", "experto", 1000],
  ["lector", "lector", 1000],
];
const ESCALERA = ["memo", "lola", "tono", "rebe", "chuy"];
// Lo que da hoy cada partida que tiene control.
const HOY = { memo: 0.63, lola: 0.528, chuy: 0.54 };
const gana = (d, a, b) => d[PARES.findIndex(([x, y]) => x === a && y === b)];
const partida = (nombre, a, b, limite, hoy = HOY[b]) => ({
  nombre,
  ...limite,
  cifra: (d) => gana(d, a, b).gana,
  margen: {
    hoy,
    error: Math.sqrt(
      (hoy * (1 - hoy)) / PARES.find(([x, y]) => x === a && y === b)[2],
    ),
  },
  detalle: (d) => pct1(gana(d, a, b).gana),
});
const lectura = {
  trozos: PARES,
  mide: (_, [a, b, n]) => {
    // Quién abre importa entre iguales; en las demás basta saber si ganó.
    const r = duel(a, b, n, DRY, a === b ? null : "win");
    return { gana: r.wins[0] / n, abre: r.opened / n };
  },
  controles: [
    partida(
      "con los tres tiros, el novato le gana a Memo",
      ...["novato", "memo", { min: 0.6 }],
    ),
    partida(
      "con los tres tiros, el aprendiz se mide con Lola",
      ...["aprendiz", "lola", { min: 0.45 }],
    ),
    {
      nombre: "la escalera va en orden: Memo, Lola, Toño, Rebe, Chuy",
      // El escalón más chico.
      cifra: (d) =>
        Math.min(
          ...ESCALERA.slice(1).map(
            (who, i) =>
              gana(d, "aprendiz", ESCALERA[i]).gana -
              gana(d, "aprendiz", who).gana,
          ),
        ),
      sobre: 0,
      margen: { hoy: 0.13, error: 0.021 },
      detalle: (d) =>
        "el aprendiz: " +
        ESCALERA.map(
          (who) => `${who} ${pct(gana(d, "aprendiz", who).gana)}`,
        ).join(" · "),
    },
    partida(
      "quien lee la mesa le puede a Chuy",
      ...["lector", "chuy", { min: 0.5 }],
    ),
    partida(
      "Chuy no es un trámite para quien lee la mesa",
      ...["lector", "chuy", { max: 0.7 }],
    ),
  ],
  // Dos metas que el primer tiro que no repite (ADR 0009) no deja cumplir: se
  // miden y se dicen, sin control.
  notas: (d) => [
    `  leer la mesa contra solo precisión: gana ${pct1(gana(d, "lector", "experto").gana)} (meta 60–75%)`,
    `  entre dos que leen, gana quien abre: ${pct1(gana(d, "lector", "lector").abre)} (meta 40–60%)`,
  ],
};
export const TECNICAS = { tecnicas, lectura };
