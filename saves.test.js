// Refactor F1 · caracterización de la carga de guardados.
//
// Fija lo que pasa HOY al abrir el juego con cada forma de guardado que
// existió (fixtures/saves/), incluido lo que está mal. F4 (save.js) va a
// cambiar varios de estos resultados a propósito: los tests que dicen
// «comportamiento actual (F4 lo arregla)» son los que se espera reescribir,
// no los que hay que mantener verdes a toda costa.
//
// De dónde sale cada fixture (git log de collection.js y canal.js):
// - v1-fase6: version 1, antes de 271248a (fase 7). Sin rivales; la mesa de
//   round() alterna tuyo / de Lola y los de Lola no tienen uid.
// - v2-fase7-un-rival: 271248a. Un solo rival en `rival`, sin `rivals`.
// - v2-fase12-tres-rivales: 807e0e4. Lola, Toño y Memo (sin Chuy), sin
//   `timer` (PR #44 quitó la espera) y sin `albumSeen`.
// - v2-antes-album: con Chuy y la espera, antes de aa56368 (sin albumSeen).
// - v2-tito-sin-plan: antes de la fase 69 (3c57052): Tito en curso sin plan.
// - actual-fase73: la forma de hoy, con Canal 99 a medias.
// - corrupto.txt (JSON cortado), sin-bag, campos-de-mas, campos-de-menos
//   (sin rivals, next ni launcher) y version-3 (una versión del futuro).
//
// game.js arranca en el nivel superior del módulo (no se puede importar en
// Node), así que `boot` es un espejo de esas líneas; el primer test verifica
// que el espejo sigue siendo idéntico al código del juego. El arranque real
// en el navegador con estos mismos fixtures está en e2e/caracterizacion.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { repository, fresh, migrate } from "./collection.js";
import * as tv from "./canal.js";

const dir = new URL("./fixtures/saves/", import.meta.url);
const raw = (name) => fs.readFileSync(new URL(name, dir), "utf8");
const json = (name) => JSON.parse(raw(name));

// mulberry32: migrate() y fresh() sortean las bolsas de los rivales con
// Math.random; con la semilla fija el resultado es reproducible.
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function withRandom(fn, seed = 99) {
  const real = Math.random;
  Math.random = seeded(seed);
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}
// localStorage en memoria; `writes` cuenta las escrituras.
function storage(value) {
  const m = new Map(value == null ? [] : [["tazos.v1", value]]);
  return {
    writes: 0,
    getItem: (k) => m.get(k) ?? null,
    setItem(k, v) {
      this.writes++;
      m.set(k, String(v));
    },
    keys: () => [...m.keys()],
  };
}

// Espejo de game.js (arranque, líneas 2313-2328 en F0) y de save().
const BOOT = `try {
  store = repository(localStorage);
  state = store.read();
} catch {
  state = fresh();
  store = null;
  warning = "Sin guardado local";
}
// Existing saves start with their current copies already seen.
state.albumSeen ??= state.bag.map((d) => d.uid);
// Fase 69: a Tito match saved before the review of the Saturday gets its
// three rules (saved with the next write).
tv.upgrade(state);`;
const SAVE = `function save() {
  const kept = new Set(state.bag.map((d) => d.uid));
  state.albumSeen = state.albumSeen.filter((uid) => kept.has(uid));
  try {
    store?.write(state);`;
function boot(localStorage) {
  let state,
    store,
    warning = "";
  try {
    store = repository(localStorage);
    state = store.read();
  } catch {
    state = fresh();
    store = null;
    warning = "Sin guardado local";
  }
  state.albumSeen ??= state.bag.map((d) => d.uid);
  tv.upgrade(state);
  const save = () => {
    const kept = new Set(state.bag.map((d) => d.uid));
    state.albumSeen = state.albumSeen.filter((uid) => kept.has(uid));
    store?.write(state);
  };
  return { state, store, warning, save };
}
const load = (name, value = raw(name)) => {
  const s = storage(value);
  return { s, ...withRandom(() => boot(s)) };
};

test("F1 · el espejo del arranque es idéntico a game.js", () => {
  const src = fs
    .readFileSync(new URL("./game.js", import.meta.url), "utf8")
    .replaceAll("\r\n", "\n");
  assert.ok(
    src.includes(BOOT),
    "cambió el arranque de game.js: actualiza boot()",
  );
  assert.ok(src.includes(SAVE), "cambió save() de game.js: actualiza boot()");
});

test("F1 · los fixtures están todos cubiertos", () => {
  assert.deepEqual(fs.readdirSync(dir).sort(), [
    "actual-fase73.json",
    "campos-de-mas.json",
    "campos-de-menos.json",
    "corrupto.txt",
    "sin-bag.json",
    "v1-fase6.json",
    "v2-antes-album.json",
    "v2-fase12-tres-rivales.json",
    "v2-fase7-un-rival.json",
    "v2-tito-sin-plan.json",
    "version-3.json",
  ]);
});

test("F1 · sin guardado: cuenta nueva y se guarda en el primer save()", () => {
  const { s, state, store, warning, save } = load(null, null);
  assert.equal(warning, "");
  assert.ok(store);
  assert.equal(state.version, 2);
  assert.deepEqual(
    state.bag.map((d) => d.id),
    [0, 1, 2, 4, 9, 1, 2, 4],
  );
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(Object.keys(state.rivals), ["lola", "tono", "memo", "chuy"]);
  assert.equal(s.writes, 0, "leer no escribe");
  save();
  assert.equal(s.writes, 1);
});

test("F1 · v1 (fase 6): sube a v2, rivales nuevos, la mesa de Lola queda de a mentís", () => {
  const before = json("v1-fase6.json");
  const { state, store, warning } = load("v1-fase6.json");
  assert.equal(warning, "");
  assert.ok(store);
  assert.equal(state.version, 2);
  assert.deepEqual(state.bag, before.bag, "la colección no cambia");
  assert.deepEqual(Object.keys(state.rivals), ["lola", "tono", "memo", "chuy"]);
  // Sin `timer`: el sobre gratis queda listo (last = null).
  assert.equal(state.timer, 1);
  assert.equal(state.last, null);
  // Los tazos de Lola (sin uid) se juegan de a mentís; los tuyos no.
  assert.deepEqual(
    state.active.table.map((d) => !!d.play),
    [false, true, false, true, false, true],
  );
  assert.deepEqual(
    state.active.table.filter((d) => d.uid).map((d) => d.uid),
    [6, 7, 8],
  );
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("F1 · v2 fase 7 (`rival` sin `rivals`): comportamiento actual (F4 lo arregla) — la colección se ignora y nada se guarda", () => {
  const { s, state, store, warning, save } = load("v2-fase7-un-rival.json");
  // migrate() lee data.rivals[who] con rivals undefined: TypeError, cae en
  // el catch del arranque y se juega con una cuenta nueva en memoria.
  assert.equal(warning, "Sin guardado local");
  assert.equal(store, null);
  assert.equal(state.bag.length, 8, "cuenta nueva, no la del jugador");
  assert.ok(!state.bag.some((d) => d.id === 5), "su tazo 5 no aparece");
  save();
  assert.equal(s.writes, 0, "store = null: no se guarda nada de la sesión");
  assert.equal(s.getItem("tazos.v1"), raw("v2-fase7-un-rival.json"));
  assert.throws(
    () => migrate(json("v2-fase7-un-rival.json"), seeded(1)),
    TypeError,
  );
});

test("F1 · v2 fase 12 (tres rivales, sin timer ni albumSeen): llega Chuy, los demás no cambian", () => {
  const before = json("v2-fase12-tres-rivales.json");
  const { state, store, warning } = load("v2-fase12-tres-rivales.json");
  assert.equal(warning, "");
  assert.ok(store);
  for (const who of ["lola", "tono", "memo"])
    assert.deepEqual(state.rivals[who], before.rivals[who]);
  assert.equal(state.rivals.chuy.bag.length, 8);
  assert.equal(state.timer, 1);
  assert.equal(state.last, null, "sin timer: el sobre queda esperando");
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 8, 9]);
  assert.equal(state.foe, "tono", "los campos que no migra pasan tal cual");
});

test("F1 · v2 antes del álbum: todo lo que tiene cuenta como visto", () => {
  const before = json("v2-antes-album.json");
  const { state, warning } = load("v2-antes-album.json");
  assert.equal(warning, "");
  assert.equal(state.last, before.last, "con timer, la espera se respeta");
  assert.deepEqual(
    state.albumSeen,
    before.bag.map((d) => d.uid),
  );
  assert.deepEqual(state.rivals, before.rivals);
});

test("F1 · v2 Tito sin plan (antes de la fase 69): upgrade le da plan y la partida sigue", () => {
  const before = json("v2-tito-sin-plan.json");
  assert.equal(before.active.canal.tito.plan, undefined);
  const { state, warning } = load("v2-tito-sin-plan.json");
  assert.equal(warning, "");
  const tito = state.active.canal.tito;
  assert.equal(tito.plan.length, 3);
  assert.deepEqual(tito.plan, tv.plan(before.canal.tour));
  assert.deepEqual(state.active.table, before.active.table, "la mesa sigue");
});

test("F1 · actual (fase 73): carga sin cambios", () => {
  const before = json("actual-fase73.json");
  const { state, warning, s, save } = load("actual-fase73.json");
  assert.equal(warning, "");
  assert.deepEqual(state, before);
  save();
  assert.deepEqual(JSON.parse(s.getItem("tazos.v1")), before, "ida y vuelta");
});

test("F1 · campos de más: se conservan tal cual", () => {
  const before = json("campos-de-mas.json");
  const { state, warning, s, save } = load("campos-de-mas.json");
  assert.equal(warning, "");
  assert.deepEqual(state.futuro, before.futuro);
  assert.equal(state.bag[0].firma, "Emi");
  assert.deepEqual(state.canal.extra, [1, 2, 3]);
  save();
  assert.deepEqual(JSON.parse(s.getItem("tazos.v1")), before);
});

test("F1 · campos de menos (sin rivals, next ni launcher): comportamiento actual (F4 lo arregla) — se ignora el guardado", () => {
  const { s, state, store, warning, save } = load("campos-de-menos.json");
  assert.equal(warning, "Sin guardado local");
  assert.equal(store, null);
  assert.equal(state.next, 9, "cuenta nueva en memoria");
  save();
  assert.equal(s.writes, 0);
});

test("F1 · version 3 (del futuro): en memoria, sin sobreescribir", () => {
  const { s, store, warning, save } = load("version-3.json");
  assert.equal(warning, "Sin guardado local");
  assert.equal(store, null);
  save();
  assert.equal(s.getItem("tazos.v1"), raw("version-3.json"));
});

test("F1 · JSON corrupto: comportamiento actual (F4 lo arregla) — en memoria, sin respaldo del blob", () => {
  const { s, store, warning, state, save } = load("corrupto.txt");
  assert.equal(warning, "Sin guardado local");
  assert.equal(store, null);
  assert.equal(state.bag.length, 8);
  save();
  assert.equal(s.writes, 0, "no lo pisa");
  assert.equal(s.getItem("tazos.v1"), raw("corrupto.txt"));
  // No hay copia de respaldo: la única copia es la que está en tazos.v1.
  assert.deepEqual(s.keys(), ["tazos.v1"]);
});

test("F1 · sin bag: comportamiento actual (F4 lo arregla) — el arranque revienta fuera del try", () => {
  // migrate() no valida la forma: lee bien y el TypeError sale después, en
  // state.bag.map (albumSeen), fuera del try. En el navegador el módulo no
  // termina de cargar (ver e2e/caracterizacion.js).
  const s = storage(raw("sin-bag.json"));
  assert.throws(
    () => withRandom(() => boot(s)),
    (e) => e instanceof TypeError && /reading 'map'/.test(e.message),
  );
  assert.equal(s.writes, 0);
  assert.doesNotThrow(() =>
    withRandom(() => repository(storage(raw("sin-bag.json"))).read()),
  );
});

test("F1 · leer nunca escribe y la clave sigue siendo tazos.v1 con version 2", () => {
  for (const name of fs.readdirSync(dir)) {
    const s = storage(raw(name));
    try {
      withRandom(() => boot(s));
    } catch {
      // sin-bag: ya cubierto arriba.
    }
    assert.equal(s.writes, 0, name);
    assert.deepEqual(s.keys(), ["tazos.v1"], name);
  }
  assert.equal(fresh().version, 2);
});
