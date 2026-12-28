import { seeded } from "../../rng.js";
import { campaignRoll } from "../../collection.js";

// Determinista por folio y prueba. La oferta solo se consume al decidir.
export function oferta(r) {
  if (
    !r ||
    r.revision !== 2 ||
    r.done ||
    r.match ||
    !r.at ||
    r.acuerdos?.[r.at]
  )
    return null;
  return ["", "sobre", "custodia", "archivo"][r.at];
}
export function decidir(r, acepta) {
  const tipo = oferta(r);
  if (!tipo) return false;
  if (acepta) {
    if (tipo === "sobre") {
      const rng = seeded(r.seed ^ 0x4e73);
      const d = r.pool.at(-1);
      let next;
      for (let i = 0; i < 20; i++) {
        next = campaignRoll(0, true, rng);
        if (next.id !== d.id) break;
      }
      r.pool[r.pool.length - 1] = { ...next, tid: r.next++, play: true };
    } else if (tipo === "custodia") {
      if (r.pool.length < 2) return false;
      r.pool.pop();
      r.seguro = r.pool[0].tid;
    } else r.archivo = true;
  }
  (r.acuerdos ??= {})[r.at] = acepta ? tipo : "paso";
  return true;
}

export function propuesta(r) {
  const tipo = oferta(r);
  const opciones = {
    sobre: [
      "El sobre negro",
      "Cambia tu última pieza por una holográfica desconocida.",
      "Abrir el sobre",
    ],
    custodia: [
      "La caja fuerte",
      "Entrega la última pieza. La primera vuelve aunque la pierdas en esta mesa.",
      "Proteger la primera",
    ],
    archivo: [
      "Archivo 00",
      "Hay una nota detrás de la foto de Cero.",
      "Revelar negativo",
    ],
  };
  const [name, note, label] = opciones[tipo];
  return {
    name,
    note,
    label,
    bloqueada: tipo === "custodia" && r.pool.length < 2,
  };
}
