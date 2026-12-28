// La invitación al Club (ADR 0005 §3.9, C2): la condición que declara el
// modo (`mode.unlock`) y lo que el shell (hub.js) necesita saber de su
// entrada en el buzón. La evaluación es genérica (src/progress/
// conditions.js): el registro la vigila después de cada evento del bus, y
// hub.js la revisa también al volver al inicio (un perfil de antes de C2
// que ya cumplía llega así, en el inicio y no a media carga).
//
// Estados (se guardan los tres):
//   pending    se cumplió; espera un punto seguro y el paquete del Club
//   delivered  la carta se mostró (se guarda antes de animarla) y no se
//              ha abierto: se conserva aunque se cierre el juego
//   opened     el lacre se rompió (se guarda antes de ir al expediente):
//              el Club queda en el menú para siempre
import * as conditions from "../../progress/conditions.js";
import { INVITE } from "./config.js";
import { ID } from "./match.js";

export const invitation = {
  id: ID + ":invite",
  any: Object.entries(INVITE).map(([stat, gte]) => ({ stat, gte })),
  // El socio ya está adentro (un perfil de pruebas, o de antes de C2).
  unless: (s) => !!s.progress?.[ID]?.member,
  // Nunca encima de un tiro ni de un premio: la entrega la decide hub.js.
  deliver: "after-result",
};

export const status = (s) => conditions.status(s, invitation.id);
// Pendiente o entregada sin abrir: hay una carta por mostrar.
export const waiting = (s) => ["pending", "delivered"].includes(status(s));
export const opened = (s) => status(s) === "opened";
export const check = (s, now) => conditions.check(s, invitation, now);
export const deliver = (s, now) => conditions.deliver(s, invitation.id, now);
export const open = (s, now) => conditions.open(s, invitation.id, now);
// ¿Conviene tener el paquete del Club? Con una carta por mostrar, un intento
// en curso (el retrato de su tarjeta, portada.js) o siendo socio. activos.js
// lo baja en segundo plano solo entonces.
export const wanted = (s) => {
  const p = s.progress?.[ID];
  return waiting(s) || !!p?.run || !!p?.member;
};
