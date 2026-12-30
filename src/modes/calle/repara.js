// Lo que una partida de calle guardada necesita además de poder jugarse
// (src/cuenta/repara.js): un rival que existe o, en la reta, dos nombres.
import { isCount, isObject } from "../../cuenta/repara.js";
import { rivals } from "./rivals.js";

export const pareja = (d) =>
  Array.isArray(d) && d.length === 2 && d.every((n) => typeof n === "string");
export const partida = (m) =>
  (m.rival === undefined || Object.hasOwn(rivals, m.rival)) &&
  (m.duo === undefined || pareja(m.duo));

// Lo último que se eligió: solo es comodidad, así que lo que no se entiende
// se olvida.
export function gustos(d, lost) {
  for (const [k, ok] of Object.entries({
    foe: (x) => Object.hasOwn(rivals, x),
    practice: Array.isArray,
    duo: pareja,
  }))
    if (d[k] != null && !ok(d[k])) {
      lost.push(k);
      delete d[k];
    }
}

// Las nuevas que ya le ganaste hoy a un rival (collection.js newsWon). Si no
// se entienden, su cupo empieza lleno.
export function cupo(r, lost, who) {
  const n = r.nuevas;
  if (n === undefined) return;
  if (isObject(n) && Number.isFinite(n.last) && isCount(n.n)) return;
  lost.push("cupo de " + who);
  delete r.nuevas;
}
