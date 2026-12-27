// La calle como encuentros (ADR 0005 §3.2, fase M7): uno por rival de
// rivals.js. La mesa es la apuesta de los dos lados, intercalada (rules.js
// round); se juega hasta vaciarla (formato street) y quien liquida es
// collection.finish, no el motor.
import { rivals } from "./rivals.js";

const encounter = (id) => ({
  id,
  opponent: rivals[id],
  // Tres tuyos y tres del rival (collection.offer iguala tu apuesta).
  table: { pile: { from: "stake", n: 6 }, layout: "tower" },
  // De a mentís o de a devis: lo decide la partida (m.real), no el rival.
  stake: { player: 3, rival: "match" },
  format: { kind: "street" },
  first: "toss",
  modifiers: [],
  theme: null,
});

export const encounters = Object.fromEntries(
  Object.keys(rivals).map((id) => [id, encounter(id)]),
);

// Lola es la rival de siempre (game.js foe(), collection.js finish). Una
// partida que dice su modo (`m.mode`: hoy solo las pruebas del Club, C1) no
// es de la calle; las de la calle y Canal 99 no lo traen (hasta M8f).
export const of = (m) =>
  m && !m.canal && !m.mode ? (encounters[m.rival] ?? encounters.lola) : null;
