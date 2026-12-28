// Madame Fortuna (ADR 0005 §3.4, C1): «Cada turno se echa a la suerte: si
// sale ala, no se gasta.»
//
// Después de cada tiro que gastaría un turno (no los que gana un volteo),
// un volado con probabilidad `p`: si sale, ese turno corre por cuenta de la
// casa (el hook `house` del formato, como Relámpago en Canal 99). Para los
// dos lados: con Fortuna nadie sabe cuántos tiros le quedan.
//
// El azar es de la partida: su propio cursor en m.mods.volado.box, sembrado
// por createMatch, así que una recarga echa los mismos volados.
import { draw } from "../../../rng.js";

export const volado = ({ p = 0.5 } = {}) => ({
  id: "volado",
  init(m, { seed = 0 }) {
    (m.mods ??= {}).volado = { box: { s: seed ^ 0x2a1a5 } };
  },
  house(m, { who, free, emit }) {
    if (m.examen || free) return false;
    const ala = draw(m.mods.volado.box) < p;
    emit("volado", { who, ala });
    return ala;
  },
  emits: ["volado"],
});
