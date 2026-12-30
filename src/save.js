// Guardado (refactor F4): el único camino para leer, migrar, reparar y
// respaldar la partida. Lógica pura, sin DOM: el storage llega como
// argumento (localStorage en el juego, un Map en las pruebas).
//
// Política de datos (ver HANDOFF, «Guardado robusto (refactor F4)»):
// - Una sola clave, KEY ("tazos.v1": el nombre es histórico; la versión del
//   esquema va en `version`, no en la clave).
// - Antes de cambiar lo que hay en KEY (migrar, reparar o empezar de nuevo
//   sobre un guardado dañado), el texto crudo se copia tal cual a
//   BACKUP + fecha ISO. Si el respaldo falla, KEY no se toca y la sesión
//   corre en memoria.
// - Un guardado de una versión más nueva que este código se respalda y no
//   se pisa nunca: se juega en memoria hasta que el juego se actualice.
// - Nada de lo que hay aquí lanza hacia el arranque: cualquier error deja
//   una partida nueva en memoria (modo seguro) y se registra en la consola.
import { crew, fresh, STARTER } from "./collection.js";
import { editions } from "./mastery.js";
import { modes, play } from "./modes/index.js";
import {
  isCount,
  isObject,
  jugable,
  mesa,
  pierde,
  rescata,
} from "./cuenta/repara.js";
import { newcomer, valid, welcomed } from "./welcome.js";

/** @import { ModeSave, Rand, Save, Slot } from "./contratos.d.ts" */
/** @typedef {Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">} Store */
/** @typedef {"nueva" | "ok" | "migrada" | "reparada" | "corrupto" | "futura" | "segura"} Status */

export const KEY = "tazos.v1";
export const VERSION = 6;
export const BACKUP = "tazos.backup.";
// Respaldos que se conservan (los más nuevos). Un mismo texto se respalda
// una sola vez, así que un guardado del futuro no los llena al recargar.
export const KEEP = 5;

// Un paso por versión: steps[v] lleva un guardado de v a v + 1. Cada paso
// hace solo lo que cambió en esa versión; los valores por defecto de cada
// campo los pone normalize(), que corre siempre. `d` es any a propósito:
// cada versión tuvo su forma, y ninguna es la de hoy.
/** @type {Record<number, (d: any, rand?: Rand) => void>} */
const steps = {
  // v1 → v2 (fase 7, 271248a): llegan los rivales; en una partida a medias
  // los tazos de Lola (sin uid) se juegan de a mentís.
  1(d, rand) {
    d.rivals = crew(rand);
    if (isObject(d.active) && Array.isArray(d.active.table))
      d.active.table = d.active.table.map((t) =>
        t?.uid ? t : { ...t, play: true },
      );
  },
  // v2 → v3 (F4). La v2 duró de la fase 7 a la 73 y cambió de forma sin
  // subir de versión; esto la deja en la forma que el juego espera.
  2(d) {
    // Fase 7: un solo rival en `rival`, que era Lola.
    if (isObject(d.rival) && !isObject(d.rivals)) {
      d.rivals = { lola: d.rival };
      delete d.rival;
    }
    // La espera del sobre gratis volvió en 8d9b15e (`timer`). Decisión F4
    // (conservadora, para que la revise el PO): `last` se respeta, así que
    // quien abrió un sobre en las últimas 24 h espera lo que le falta; solo
    // quien nunca abrió uno (sin `last`) lo tiene listo.
    d.timer ??= 1;
  },
  // v3 → v4 (M6, ADR 0005 §3.9): el progreso que lee el bus. Decisión del
  // PO (§6, A7): las rondas ganadas empiezan en 0 para todos; los tazos
  // nuevos cuentan los diseños que ya tienes (sin variantes ni acabados).
  // Los campos (stats, designs, inbox, granted) no existían: los llena
  // progress() en normalize(), desde history() y después de reparar la
  // colección, igual que en una cuenta nueva.
  3() {},
  // v4 → v5 (M8f, ADR 0005 §3.10): una partida de Canal 99 deja m.canal y
  // dice su modo (m.mode, m.enc); los contadores del formato van a m.fmt y
  // el estado de cada modificador a m.mods[id] (el reshape de su modo). La
  // que está en la mesa y la que espera a medio programa.
  4(d) {
    for (const [o, k] of [
      [d, "active"],
      [d.canal, "parked"],
    ])
      if (isObject(o?.[k]))
        try {
          for (const mode of Object.values(modes)) mode.reshape?.(o[k]);
        } catch {
          // Dañada: normalize() la quita y avisa.
          o[k] = "ilegible";
        }
  },
  // v5 → v6 (M11, ADR 0005 §3.10): el progreso de cada modo va a su slot
  // en d.progress (el adopt de su save): state.canal pasa a
  // progress.canal99. Sube la versión global porque cambia de lugar: un
  // código de antes lo vería como un guardado sin Canal 99.
  5(d) {
    for (const mode of Object.values(modes)) mode.save?.adopt?.(d);
  },
};

// El progreso de un guardado que todavía no lo tenía, desde lo que se puede
// verificar en él: `designs` son los diseños que ya pasaron por el álbum, y
// `designs.new` cuenta los que no son de la colección inicial (decisión del
// PO: `STARTER` nunca cuenta, ni en cuentas nuevas ni en perfiles viejos;
// los iniciales que un perfil viejo perdió tampoco se restan de más), ni
// los de los sobres de bienvenida (welcome.js). Los
// iniciales cuentan como vistos en toda cuenta: recuperar uno nunca es
// nuevo. Las programaciones de Canal 99 completas salen de las ganadas en
// su slot (o de la maestría `tours`, la mayor). No se infieren
// rondas ganadas de partidas empezadas: `matches.won` empieza en 0. Corre
// con la colección ya reparada.
/** @param {Save} d */
function history(d) {
  const designs = [...new Set([...STARTER, ...d.bag.map((t) => t.id)])].sort(
    (a, b) => a - b,
  );
  const runs = [
    d.progress?.[modes.canal99.id]?.wins,
    d.mastery?.stats?.tours,
  ].filter(isCount);
  return {
    stats: {
      "matches.won": 0,
      "designs.new": designs.filter(
        (id) => !STARTER.includes(id) && !welcomed(d).includes(id),
      ).length,
      ["runs." + modes.canal99.id]: Math.max(0, ...runs),
    },
    designs,
  };
}

// Valores por defecto seguros, campo por campo, en vez de descartar el
// guardado entero. Lo que se completa (un rival que llegó después, el álbum
// visto, el lanzador) no se reporta; lo que se pierde o se reemplaza va a
// `lost`, que pide avisar al jugador (el original queda en el respaldo).
/**
 * @param {any} d Lo que sea que traía el guardado: aquí se comprueba.
 * @param {Rand} rand
 * @param {string[]} lost
 * @returns {Save}
 */
function normalize(d, rand, lost) {
  d.bag = Array.isArray(d.bag) ? rescata(d.bag, lost) : [];
  // Sin una sola chapa no hay lanzador: vuelve la colección inicial.
  if (!d.bag.length) {
    lost.push("bag");
    d.bag = fresh(rand).bag;
  }
  const { bag } = d;
  for (const t of bag)
    if (t.edition != null && !Object.hasOwn(editions, t.edition)) {
      lost.push("edición");
      delete t.edition;
    }
  const top = Math.max(0, ...bag.map((t) => (isCount(t.uid) ? t.uid : 0)));
  if (!isCount(d.next) || d.next <= top) d.next = top + 1;
  for (const t of bag) if (!isCount(t.uid) || t.uid === 0) t.uid = d.next++;
  if (!bag.some((t) => t.uid === d.launcher))
    d.launcher = (bag.find((t) => t.safe) ?? bag[0])?.uid ?? 1;

  if (!isObject(d.rivals)) {
    if (d.rivals !== undefined) lost.push("rivals");
    d.rivals = {};
  }
  const todos = Object.keys(modes.calle.encounters);
  for (const [who, fallback] of Object.entries(crew(rand, todos))) {
    const r = d.rivals[who];
    if (isObject(r) && Array.isArray(r.bag)) {
      r.bag = rescata(r.bag, lost, " de " + who);
      const top = Math.max(
        0,
        ...r.bag.map((t) => (isCount(t.rid) ? t.rid : 0)),
      );
      if (!isCount(r.next) || r.next <= top) r.next = top + 1;
      // Cada una con su número: la apuesta las distingue por él.
      const rids = new Set();
      for (const t of r.bag) {
        if (!isCount(t.rid) || rids.has(t.rid)) t.rid = r.next++;
        rids.add(t.rid);
      }
      modes.calle.cupo(r, lost, who);
      continue;
    }
    if (r !== undefined) lost.push("rival " + who);
    d.rivals[who] = fallback;
  }

  // Lo que ya tenías cuando llegó el álbum cuenta como visto.
  if (!Array.isArray(d.albumSeen)) d.albumSeen = bag.map((t) => t.uid);
  slots(d, lost);
  // Quitarla no cuesta chapas: cambian de dueño al terminar, no antes.
  if (d.active != null && !juega(d, d.active, lost)) {
    lost.push("partida en curso");
    d.active = null;
  }
  if (d.canal != null && !isObject(d.canal)) {
    lost.push("canal");
    delete d.canal;
  }
  // Los sobres de bienvenida (welcome.js): solo los trae una cuenta nueva.
  if (d.welcome !== undefined && !valid(d.welcome)) {
    lost.push("sobres de bienvenida");
    delete d.welcome;
  }
  modes.calle.gustos(d, lost);
  logros(d, lost);
  progress(d, lost);
  for (const [save, p] of propios(d)) save.fill?.(p, d);
  return d;
}

// ¿Se puede seguir esta partida, sola (cuenta/repara.js jugable) y con lo que su modo
// guarda (mode.partida)?
/** @type {(d: Save, m: any, lost: string[]) => boolean} */
function juega(d, m, lost) {
  mesa(m, lost);
  return jugable(m, (m) => {
    const mode = Object.values(modes).find((x) => x.of(m));
    return mode?.partida(m, d.progress?.[mode.id]) ? play(m) : null;
  });
}

// Los logros (mastery.js progress). Un contador que falta es 0.
/**
 * @param {Save} d
 * @param {string[]} lost
 */
function logros(d, lost) {
  const m = d.mastery;
  if (m == null) return;
  if (!isObject(m)) {
    lost.push("mastery");
    delete d.mastery;
    return;
  }
  const packs = (x) => Array.isArray(x) && x.every((n) => isCount(n) && n);
  for (const [k, ok, value] of /** @type {const} */ ([
    ["stats", isObject, {}],
    ["earned", isObject, {}],
    ["packs", packs, []],
    ["news", Array.isArray, []],
  ])) {
    if (ok(m[k])) continue;
    pierde(lost, m[k], "mastery " + k);
    /** @type {any} */ (m)[k] = value;
  }
  for (const [k, n] of Object.entries(m.stats))
    if (!isCount(n)) {
      lost.push("mastery " + k);
      delete m.stats[k];
    }
}

// El progreso del bus (v4), campo por campo. Lo que falta se completa
// desde el historial; un campo con otra forma se reemplaza y se avisa.
/**
 * @param {Save} d
 * @param {string[]} lost
 */
function progress(d, lost) {
  const h = history(d);
  for (const [
    k,
    ok,
    value,
  ] of /** @type {[string, (x: unknown) => boolean, unknown][]} */ ([
    ["stats", isObject, h.stats],
    ["designs", (x) => Array.isArray(x) && x.every(isCount), h.designs],
    ["inbox", Array.isArray, []],
    ["granted", Array.isArray, []],
  ])) {
    if (ok(d[k])) continue;
    if (d[k] !== undefined) lost.push(k);
    d[k] = value;
  }
  for (const [k, n] of Object.entries(d.stats))
    if (!isCount(n)) {
      lost.push("stats " + k);
      d.stats[k] = h.stats[k] ?? 0;
    }
  // Lo que ya tienes, y la colección inicial, nunca entran como nuevos.
  for (const id of [...STARTER, ...d.bag.map((t) => t.id)])
    if (!d.designs.includes(id)) d.designs.push(id);
}

// Los slots de cada modo en d.progress (ADR 0005 §3.10, C1): cada modo
// con `save` ({ version, init, steps, fill? }) migra el suyo, un paso por
// versión, lo repara por dentro (mode.repara) y al final, con la partida en
// curso ya revisada, lo completa. Un slot que no existe no se crea aquí (lo
// crea su modo al entrar por primera vez: ningún guardado cambia de forma por
// un modo que no se ha jugado); uno del futuro, o de un modo que este código
// no conoce, se conserva intacto. Uno ilegible se quita y se avisa.
/**
 * @param {Save} d
 * @param {string[]} lost
 */
function slots(d, lost) {
  if (d.progress === undefined) return;
  if (!isObject(d.progress)) {
    lost.push("progress");
    delete d.progress;
    return;
  }
  for (const mode of Object.values(modes)) {
    const save = mode.save,
      p = d.progress[mode.id];
    if (!save || p === undefined) continue;
    if (!isObject(p) || !Number.isInteger(p.v) || p.v < 1) {
      lost.push("progreso " + mode.id);
      delete d.progress[mode.id];
      continue;
    }
    if (p.v > save.version) continue;
    for (let at = p.v; at < save.version; at++) {
      save.steps[at](p);
      p.v = at + 1;
    }
    mode.repara?.(p, {
      d,
      lost,
      juega: (m) => !!mode.of?.(m) && juega(d, m, lost),
    });
  }
}
// Los slots de esta versión: [[save, slot]].
/** @type {(d: Save) => [ModeSave, Slot][]} */
const propios = (d) =>
  Object.values(modes).flatMap(({ id, save }) => {
    const p = d.progress?.[id];
    return save && p && p.v <= save.version ? [[save, p]] : [];
  });

// Un error de carga con su motivo: "corrupto" (no es JSON o no tiene forma
// de guardado) o "futura" (version mayor que VERSION).
class SaveError extends Error {
  /**
   * @param {"corrupto" | "futura"} reason
   * @param {string} message
   */
  constructor(reason, message) {
    super(message);
    this.reason = reason;
  }
}

// Lleva un guardado (ya parseado) a VERSION y lo normaliza. Muta y devuelve
// `data`. Idempotente: migrar lo migrado no cambia nada. Lanza SaveError si
// no se puede leer o es de una versión más nueva. Lo que se perdió al
// reparar se agrega a `lost`.
/**
 * @param {any} data
 * @param {Rand} [rand]
 * @param {string[]} [lost]
 * @returns {Save}
 */
export function migrate(data, rand = Math.random, lost = []) {
  if (!isObject(data)) throw new SaveError("corrupto", "No es un guardado");
  const v = data.version;
  if (!Number.isInteger(v) || v < 1)
    throw new SaveError("corrupto", "Versión ilegible: " + v);
  if (v > VERSION) throw new SaveError("futura", "Guardado de la versión " + v);
  for (let at = v; at < VERSION; at++) {
    steps[at](data, rand);
    data.version = at + 1;
  }
  return normalize(data, rand, lost);
}

// Copia el texto crudo a BACKUP + fecha, salvo que ese mismo texto ya esté
// respaldado. Deja solo los KEEP más nuevos. Devuelve la clave o lanza.
/**
 * @param {Store} storage
 * @param {string} raw
 * @param {number} [now]
 * @returns {string}
 */
export function backup(storage, raw, now = Date.now()) {
  const keys = backups(storage);
  const same = keys.find((k) => storage.getItem(k) === raw);
  if (same) return same;
  let key = BACKUP + new Date(now).toISOString();
  for (let i = 2; storage.getItem(key) != null; i++)
    key = BACKUP + new Date(now).toISOString() + "-" + i;
  storage.setItem(key, raw);
  if (storage.getItem(key) !== raw) throw Error("El respaldo no quedó");
  for (const old of [...keys, key].sort(byText).slice(0, -KEEP))
    storage.removeItem(old);
  return key;
}
// Fecha ISO en la clave: el orden de los textos es el orden en el tiempo.
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// Las claves de respaldo, de la más vieja a la más nueva.
/**
 * @param {Store} storage
 * @returns {string[]}
 */
export function backups(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k?.startsWith(BACKUP)) keys.push(k);
  }
  return keys.sort(byText);
}

/** @param {Store} storage */
const repository = (storage) => ({
  // Relee el guardado sin escribir nada (otra pestaña pudo cambiarlo).
  read: () => migrate(JSON.parse(storage.getItem(KEY))),
  /** @param {Save} data */
  write: (data) => storage.setItem(KEY, JSON.stringify(data)),
});

export const WARN = {
  none: "Sin guardado local",
  corrupto: "Tu guardado estaba dañado: quedó una copia y empiezas de nuevo",
  futura:
    "Tu guardado es de una versión más nueva: recarga para actualizar (esta sesión no se guarda)",
  reparado: "Se reparó tu guardado: quedó una copia del original",
};

// El arranque. Nunca lanza. Devuelve { state, store, warning, status }:
// `store` es null cuando la sesión no debe escribir (sin storage, guardado
// del futuro o respaldo imposible). `status`: nueva, ok, migrada, reparada,
// corrupto, futura o segura (algo falló: partida nueva en memoria).
// `storage` puede ser una función: leer `localStorage` lanza en algunos
// modos privados.
/**
 * @param {Store | (() => Store)} storage
 * @param {{ rand?: Rand, now?: number, log?: Partial<Pick<Console, "warn" | "error">> }} [options]
 * @returns {{ state: Save, store: ReturnType<typeof repository> | null, warning: string, status: Status }}
 */
export function loadSave(
  storage,
  { rand = Math.random, now = Date.now(), log = console } = {},
) {
  // Modo seguro: con Math.random, por si lo que falló fue `rand`.
  /** @returns {ReturnType<typeof loadSave>} */
  const safe = (/** @type {Status} */ status, warning = WARN.none) => ({
    state: migrate(fresh()),
    store: null,
    warning,
    status,
  });
  let raw;
  try {
    storage = typeof storage === "function" ? storage() : storage;
    raw = storage.getItem(KEY);
  } catch (e) {
    log.warn?.("Guardado: sin storage", e);
    return safe("segura");
  }
  try {
    const store = repository(storage);
    if (raw == null)
      return {
        state: newcomer(migrate(fresh(rand), rand)),
        store,
        warning: "",
        status: "nueva",
      };
    let data,
      lost = [];
    try {
      data = migrate(JSON.parse(raw), rand, lost);
    } catch (e) {
      if (!(e instanceof SyntaxError || e instanceof SaveError)) throw e;
      const reason = /** @type {SaveError} */ (e).reason ?? "corrupto";
      let key = null;
      try {
        key = backup(storage, raw, now);
      } catch (b) {
        log.error?.("Guardado: no se pudo respaldar", b);
      }
      log.warn?.(`Guardado ${reason} (${e.message}): respaldo ${key}`);
      // Del futuro: nunca se pisa, haya respaldo o no.
      if (reason === "futura") return safe("futura", WARN.futura);
      if (!key) return safe("segura");
      // Dañado: se empieza de nuevo y se guarda ya, con el original a salvo.
      const state = newcomer(migrate(fresh(rand), rand));
      store.write(state);
      return { state, store, warning: WARN.corrupto, status: "corrupto" };
    }
    if (JSON.stringify(data) === JSON.stringify(JSON.parse(raw)))
      return { state: data, store, warning: "", status: "ok" };
    // Migrado o reparado: primero el respaldo, después la forma nueva. Si
    // algo de eso falla, se juega lo migrado en memoria sin tocar KEY.
    try {
      const key = backup(storage, raw, now);
      store.write(data);
      if (lost.length)
        log.warn?.(
          `Guardado reparado (${lost.join(", ")}): original en ${key}`,
        );
    } catch (e) {
      log.error?.("Guardado: no se pudo respaldar ni migrar", e);
      return { state: data, store: null, warning: WARN.none, status: "segura" };
    }
    return lost.length
      ? { state: data, store, warning: WARN.reparado, status: "reparada" }
      : { state: data, store, warning: "", status: "migrada" };
  } catch (e) {
    // Un respaldo imposible o un error inesperado: no se toca nada.
    log.error?.("Guardado: modo seguro", e);
    return safe("segura");
  }
}
