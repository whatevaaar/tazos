// El slot del Club (save.js) por dentro, campo por campo. Un intento se
// conserva mientras le quede una chapa legible; una prueba en la mesa que no
// se puede jugar se quita y se vuelve a empezar, con las mismas chapas.
import { MEMBER } from "../../collection.js";
import {
  chapa,
  isCount,
  isObject,
  pierde,
  rescata,
} from "../../cuenta/repara.js";
import { ORDER } from "./config.js";
import { rankOf } from "./run.js";
import { VERSION_VIDAS } from "./vidas.js";
import * as view from "./view.js";

const TOTAL = ORDER.length;

// ¿Se puede seguir esta prueba? Cada chapa de la mesa tiene dueño, y su HUD
// tiene que poder contarla.
export function partida(m, p) {
  const broke = m.mods?.fundas?.broke;
  if (broke != null && !m.table[broke]) return false;
  // Lo que se pinta y se liquida del examen (examen.js, vidas.js).
  const a = m.examen;
  if (a != null) {
    if (!Array.isArray(a.golpes) || !a.golpes.every((g) => isCount(g?.n)))
      return false;
    if (a.reserva != null && !a.reserva.every(chapa)) return false;
  }
  view.hud(m, String);
  view.pause(m);
  return (
    m.enc === ORDER[p?.run?.at] &&
    m.table.every((d) => [0, 1].includes(d.owner))
  );
}

export function repara(p, { d, lost, juega }) {
  const cambia = (k, ok, value) => {
    if (p[k] == null || ok(p[k])) return;
    lost.push("club " + k);
    p[k] = value;
  };
  for (const k of ["attempts", "passed", "best"]) cambia(k, isCount, 0);
  cambia("once", Array.isArray, []);
  cambia("last", isObject, null);
  cambia("member", isObject, socio(d.bag, p));
  cambia("run", isObject, null);
  if (p.run && !intento(p, lost)) {
    lost.push("intento del club");
    p.run = null;
  }
  const r = p.run;
  if (r?.match != null && !juega(r.match)) {
    lost.push("prueba en curso");
    r.match = null;
  }
}
// La membresía, desde su chapa: lleva el número y la fecha.
const chapaSocio = (bag) => bag.find((t) => t.id === MEMBER)?.got;
const premio = (paid) => ({ from: ORDER.at(-1), finish: "eclipse", paid });
function socio(bag, p) {
  const got = chapaSocio(bag);
  return got?.number
    ? {
        ...{ number: got.number, since: got.at, rank: rankOf(p.best) },
        eclipse: premio(true),
      }
    : null;
}
// El intento, o false si no queda con qué seguirlo.
function intento(p, lost) {
  const r = p.run;
  if (!Array.isArray(r.pool)) return false;
  r.pool = rescata(r.pool, lost, " del club");
  if (!r.pool.length) return false;
  const top = Math.max(0, ...r.pool.map((t) => (isCount(t.tid) ? t.tid : 0)));
  if (!isCount(r.next) || r.next <= top) r.next = top + 1;
  for (const t of r.pool) if (!isCount(t.tid)) t.tid = r.next++;
  if (r.revision !== undefined && !isCount(r.revision)) {
    lost.push("club revision");
    r.revision = VERSION_VIDAS;
  }
  if (!Array.isArray(r.log) || !r.log.every((f) => ORDER.includes(f?.enc))) {
    pierde(lost, r.log, "club log");
    r.log = [];
  }
  if (r.done) {
    // La hoja de aprobado cita la última prueba.
    const n = r.pool.length;
    if (!r.log.length)
      r.log.push({ enc: ORDER.at(-1), start: n, end: n, winner: 0 });
    return isObject(p.member);
  }
  if (!isCount(r.at) || r.at >= TOTAL) {
    lost.push("club at");
    r.at = Math.min(r.log.length, TOTAL - 1);
  }
  if (r.lanzador != null && !chapa(r.lanzador)) {
    lost.push("club lanzador");
    delete r.lanzador;
  }
  const mia = (tid) => r.pool.some((t) => t.tid === tid);
  if (
    r.elegidos != null &&
    !(Array.isArray(r.elegidos) && r.elegidos.every(mia))
  ) {
    lost.push("club elegidos");
    delete r.elegidos;
  }
  // Las que no se apostaron: se vuelven a apartar al armar otra vez la mesa.
  if (r.banca != null && !(Array.isArray(r.banca) && r.banca.every(chapa))) {
    lost.push("club banca");
    delete r.banca;
    r.match = null;
  }
  return true;
}
