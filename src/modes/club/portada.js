// El Club en el inicio y en «A jugar»: su entrada (el contrato, en
// src/ui/home.js) según el guardado. Pura: lee el slot sin crearlo (mientras
// nadie entra, el guardado no cambia) y no guarda nada.
//
// Lo que se ve, y cuándo:
//   sin invitación, o pendiente   nada: ni tarjeta ni renglón
//   carta entregada sin abrir     la carta, sin nombrar al Club
//   carta abierta, sin intento    la invitación a presentarse
//   intento en curso              la prueba, los tazos y quién sigue
//   aprobado sin elegir su tazo   lo que falta por elegir
//   socio                         su número y su rango
//
// Solo se nombra al examinador de la prueba en curso, el mismo que el
// expediente ya destapó (view.js tabs); los que siguen, nunca.
//
// El retrato vive en el paquete diferido del Club: mientras no está se ve
// la marca del examinador, que va en el código, en el mismo recuadro. Al
// llegar, src/activos.js le pone la imagen (`data-activo`) y nada se mueve.
import { ORDER } from "./config.js";
import { encounters } from "./encounters.js";
import { cerradura, marcas, svg } from "./arte.js";
import { ID } from "./match.js";
import { opened, status } from "./unlock.js";
import { esc, ficha, TOTAL } from "./view.js";

const NAME = "El Club de la Última Chapa",
  // Con su intento en curso, tras «Seguir ·».
  CORTO = "El Club";
// El punto nunca abre el segundo renglón.
const NB = "\u00a0";
const tazos = (n) => n + (n === 1 ? " chapa" : " chapas");

// Un sobre cerrado con su lacre, sin seña de quién lo manda.
const SOBRE =
  '<svg viewBox="0 0 54 54" aria-hidden="true" focusable="false"><path d="M3 12h48v32H3Z" fill="#fffaf0" stroke="#191722" stroke-width="2.5" stroke-linejoin="round"/><path d="M3 12 27 31 51 12M3 44 20 26M51 44 34 26" fill="none" stroke="#191722" stroke-width="2.5" stroke-linejoin="round"/><circle cx="27" cy="30" r="8" fill="#b82426" stroke="#191722" stroke-width="2.5"/></svg>';
const emblema = '<span class="emblema">' + svg(cerradura, "") + "</span>";
function foto(id, kit) {
  const key = ficha(id),
    url = kit.art?.(key);
  return (
    '<span class="foto">' +
    svg(marcas[id], "marca") +
    '<img alt="" data-activo="' +
    key +
    '"' +
    (url ? ' src="' + url + '"' : "") +
    "></span>"
  );
}

// La tarjeta y su renglón (way), sin sus toques.
export function card(p, kit) {
  const run = p?.run,
    id = ORDER[run?.at];
  if (run?.done)
    return {
      ...{ title: "El Club · Aprobado", note: "Elige la chapa que te llevas" },
      ...{ way: "Aprobado · falta elegir tu chapa", art: emblema },
      lead: { title: CORTO, note: "Aprobado: elige la chapa que te llevas" },
    };
  if (id) {
    const n = "Prueba " + (run.at + 1) + " de " + TOTAL,
      name = encounters[id].opponent.name,
      left = tazos(run.pool.length);
    return {
      title: "El Club · " + n,
      note: run.match
        ? "A media prueba: " + name + NB + "· " + left
        : "Sigue: " +
          name +
          (run.pool.length === 1 ? NB + "· te queda " : NB + "· te quedan ") +
          left,
      way: n + (run.match ? " · a medias con " : " · sigue ") + name,
      art: foto(id, kit),
      lead: {
        title: CORTO,
        note: n + (run.match ? ", a medias" : "") + ": " + name,
      },
    };
  }
  if (p?.member) {
    const rank = esc(p.member.rank ?? "Membresía permanente");
    return {
      title: "El Club · Socio Nº " + esc(p.member.number),
      note: rank + (p.best ? NB + "· récord: " + tazos(p.best) : ""),
      way: rank + " · preséntate cuando quieras",
      art: emblema,
    };
  }
  const reached = ORDER.indexOf(p?.last?.enc) + 1;
  return {
    title: NAME,
    note: reached
      ? "Vuelve a presentarte" +
        NB +
        "· llegaste a la " +
        reached +
        " de " +
        TOTAL
      : "Cuatro pruebas por aprobar",
    way: "Una chapa, cuatro pruebas. Tu álbum queda a salvo",
    art: emblema,
  };
}

// La entrada del Club, o null si todavía no hay nada que mostrar. open y
// letter ya pasan por la puerta del Club; dev, el flag ?club.
export function entry(s, kit, { open, letter, dev = false }) {
  const p = s.progress?.[ID],
    group = "campana";
  if (opened(s) || dev) {
    const { way, ...c } = card(p, kit);
    return {
      ...{ group, ongoing: !!p?.run },
      card: { ...c, cls: ID, open },
      rows: [[NAME, open, ID, way]],
    };
  }
  if (status(s) !== "delivered") return null;
  const title = "Una carta para ti";
  return {
    ...{ group, ongoing: false },
    card: {
      ...{ title, note: "Sin remitente. Sigue cerrada" },
      ...{ art: SOBRE, cls: "correo", open: letter },
      // Una carta por abrir se ve antes que cualquier campaña.
      priority: 1,
    },
    rows: [[title, letter, "correo", "Sin remitente. Sigue cerrada"]],
  };
}

// Papelería del Club: la carpeta, la foto engrapada y la insignia. La carta
// es un sobre de marfil, sin sus colores.
export const css = `
.club {
  --id-fondo: linear-gradient(#fff3 0 5px, #0000 5px), #dcc28f;
  --id-texto: #191722;
  --id-acento: #641c38;
  --id-sombra: #641c38;
}
.correo {
  --id-fondo: #f5e7ca;
  --id-texto: #191722;
  --id-acento: #191722;
  --id-sombra: #191722;
}
.campana .foto {
  position: relative;
  display: grid;
  place-items: center;
  width: 86%;
  height: 100%;
  overflow: hidden;
  background: #fffaf0;
  border: 2px solid #191722;
  outline: 2px solid #fffaf0;
  outline-offset: -4px;
  rotate: -3deg;
}
.campana .foto .marca {
  width: 72%;
}
.campana .foto img {
  position: absolute;
  top: 0;
  left: -34%;
  width: 165%;
  background: #fffaf0;
}
.campana .foto img:not([src]) {
  display: none;
}
.campana .emblema {
  display: grid;
  place-items: center;
  width: 92%;
  height: 92%;
  background: #641c38;
  border: 2px solid #191722;
  border-radius: 50%;
}
.campana .emblema svg {
  width: 66%;
}
`;
