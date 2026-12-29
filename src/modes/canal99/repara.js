// El slot de Canal 99 (save.js) por dentro, campo por campo. Lo que no se lee
// se rehace de lo que sí: la programación se conserva mientras se sepan sus
// programas.
import { chapa, isCount, isObject, pierde } from "../../cuenta/repara.js";
import * as tv from "./canal.js";
import { ultimo } from "./cuenta.js";

const known = (ad) => Object.hasOwn(tv.ads, ad);
const marca = (ad) => ad == null || known(ad);
const programas = (l) =>
  Array.isArray(l) &&
  l.length > 0 &&
  l.every((ep) => Object.hasOwn(tv.shows, ep));

// ¿Se puede seguir este programa? Hace falta su programación: ahí se anota
// quién ganó.
export function partida(m, p) {
  const { ad } = tv.own(m);
  if (!p?.tour || !marca(ad)) return false;
  const { plan } = m.mods.tito ?? {};
  if (plan != null && !plan.every((r) => Object.hasOwn(tv.repaso, r)))
    return false;
  const broke = m.mods.shields?.broke;
  if (broke != null && !m.table[broke]) return false;
  // La copia que el Profesor estaba por poner.
  const spawn = m.mods.copies?.spawn;
  if (spawn != null && !chapa(spawn)) return false;
  tv.host(m);
  tv.nextGirl(m);
  ultimo(m);
  return true;
}

export function repara(p, { d, lost, juega }) {
  const cambia = (k, ok, value) => {
    if (ok(p[k])) return;
    pierde(lost, p[k], "canal99 " + k);
    if (value === undefined) delete p[k];
    else p[k] = value;
  };
  const siHay = (ok) => (x) => x == null || ok(x);
  cambia("tours", isCount, 0);
  cambia("wins", isCount, 0);
  cambia("aired", siHay(isCount));
  cambia("last", siHay(Array.isArray));
  cambia("memento", siHay(isObject));
  cambia("prize", siHay(isObject), null);
  // Los que siguen en el álbum salieron de la bolsa.
  cambia(
    "found",
    (x) => Array.isArray(x) && x.every(isCount),
    tv.SERIES.filter((id) => d.bag.some((t) => t.id === id)),
  );
  if (p.flags?.vistos != null && !Array.isArray(p.flags.vistos)) {
    lost.push("canal99 vistos");
    delete p.flags.vistos;
  }
  cambia(
    "tour",
    siHay((t) => programas(t.eps)),
    null,
  );
  if (p.tour) programacion(p, lost);
  if (p.parked != null && !juega(p.parked)) {
    lost.push("programa en espera");
    p.parked = null;
  }
}
// Una programación con sus programas: su lugar, su número y sus comerciales.
function programacion({ tour: t, tours }, lost) {
  const mal = (k) => pierde(lost, t[k], "programación " + k);
  if (!isCount(t.at) || t.at >= t.eps.length) {
    lost.push("programación at");
    t.at = 0;
  }
  if (!isCount(t.id)) {
    lost.push("programación id");
    t.id = tours;
  }
  if (!marca(t.ad)) {
    mal("ad");
    t.ad = null;
  }
  // Sin él, el mismo sorteo lo vuelve a armar (comerciales.js gift).
  if (t.gift != null && !(isObject(t.gift) && marca(t.gift.held))) {
    mal("gift");
    delete t.gift;
  }
}
