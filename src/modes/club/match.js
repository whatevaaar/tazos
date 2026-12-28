// Una prueba del Club como partida (ADR 0005 §3.5, C1): las reglas de la
// casa y trial(), la única forma de crear una.
//
// La marca de modo. Una prueba del Club lleva `m.mode` (el id del Club) y
// `m.enc` (su examinador), la forma que §3.10 da a `active` (Canal 99 la
// tiene desde M8f); el `of` de la calle descarta toda partida con `mode`
// (calle/encounters.js).
//
// Lo que la partida necesita del run se guarda en ella al crearla (la
// apuesta va en la mesa, cada pieza con su `owner`), porque `extras(m)` y
// `of(m)` solo ven la partida.
import { createMatch } from "../../match/encounter.js";
import { makeFormat } from "../../match/format.js";
import { stack } from "../../match/modifiers.js";
import { examen } from "./examen.js";
import { HOUSE } from "./config.js";
import { encounters } from "./encounters.js";
import { modifiers } from "./mods/index.js";

export const ID = "club";

// Las reglas de la casa (mode.rules): corren primero (§3.4). Marcan la
// partida y dan los lanzadores: el que presta el Club al aspirante y el
// del examinador.
export const rules = {
  ...examen,
  id: ID,
  init(m, { encounter }) {
    m.mode = ID;
    m.enc = encounter.id;
    // La apuesta inicial fija la puntería para toda la mesa y sus recargas.
    if (m.enc === "cero" && m.table.filter((d) => d.owner === 0).length >= 7)
      m.fullStake = true;
  },
  launcher: (m, who) =>
    who ? (encounters[m.enc]?.opponent.launcher.k ?? 0) : HOUSE.k,
};

// El encuentro de una partida guardada, o null si no es del Club.
export function of(m) {
  if (m?.mode !== ID) return null;
  const e = encounters[m.enc];
  if (m.examen && ["coleccionista", "fortuna"].includes(m.enc))
    return { ...e, format: { ...e.format, side: m.enc === "fortuna" ? 4 : 3 } };
  if (!m.fullStake || m.enc !== "cero") return e ?? null;
  const opponent = {
    ...e.opponent,
    style: { aim: 0.12, power: [0.58, 0.72], tilt: [0.6, 0.9] },
  };
  return { ...e, opponent };
}

// Una prueba nueva: el examinador `id`, la apuesta de los dos lados
// (stake: { player, rival }, piezas del pool y del catálogo) y la semilla.
export const trial = (id, { seed, stake }) =>
  createMatch(encounters[id], {
    seed,
    stake,
    mods: [rules],
    registry: modifiers,
  });

// Lo que se juega en ella: los mods en el orden de §3.4 y su formato (lo
// mismo que play(m) del registro, sin importarlo).
export function setup(m) {
  const encounter = of(m),
    mods = stack(encounter, { registry: modifiers, rules: [rules] });
  return {
    encounter,
    mods,
    format: makeFormat(encounter.format, {
      mods,
      pile: encounter.table.pile.n,
    }),
  };
}

// El resultado de una prueba sin motor (como engine.result(): el del
// formato y, encima, el de los mods), o null si todavía no termina.
export function outcome(m) {
  const { mods, format } = setup(m);
  if (!format.over(m)) return null;
  const extra = mods.map((x) => x.result?.(m)).find((r) => r != null);
  return { winner: null, ...format.result(m), ...extra };
}
