// El Número Cero (ADR 0005 §3.4, C1): «Si pierdes la prueba, te vas en
// cero.»
//
// Cambia la liquidación (el hook `result`, que el motor aplica sobre la
// del formato): si Cero gana la prueba, el aspirante pierde todo lo que
// apostó, también lo que volteó y lo que la mesa le iba a devolver; no se
// lleva nada de lo de Cero. Si gana el aspirante, o empatan (la muerte
// súbita se quedó sin mesa), se liquida como siempre: lo tuyo que volteaste
// o que quedó en la mesa, y lo suyo que volteaste. En la última prueba no
// basta con conservar algo: hay que ganarle.
import { slot } from "../../../match/format.js";

const mine = (d) => d.owner === 0;

export const vacio = () => ({
  id: "vacio",
  result(m) {
    if (slot(m)?.winner !== 1) return null;
    return {
      hands: {
        kept: [],
        gained: [],
        lost: [...m.won.flat(), ...m.table].filter(mine),
      },
    };
  },
});
