// Carga de guardados: F1 los caracterizó, F4 (save.js) los arregla.
//
// Cada forma de guardado que existió (fixtures/saves/) pasa por loadSave(),
// el mismo arranque que usa game.js. F1 fijaba aquí el comportamiento malo
// de entonces (sin bag no arrancaba; un v2 de la fase 7 o sin rivals se
// jugaba con una cuenta nueva sin guardar; corrupto y del futuro sin
// respaldo; sin timer el sobre quedaba listo). Ahora fija el correcto.
//
// De dónde sale cada fixture (git log de collection.js y canal.js):
// - v1-fase6: version 1, antes de 271248a (fase 7). Sin rivales; la mesa de
//   round() alterna tuyo / de Lola y los de Lola no tienen uid.
// - v2-fase7-un-rival: 271248a. Un solo rival en `rival`, sin `rivals`.
// - v2-fase12-tres-rivales: 807e0e4. Lola, Toño y Memo (sin Chuy), sin
//   `timer` (PR #44 quitó la espera) y sin `albumSeen`.
// - v2-antes-album: con Chuy y la espera, antes de aa56368 (sin albumSeen).
// - v2-tito-sin-plan: antes de la fase 69 (3c57052): Tito en curso sin plan.
// - actual-fase73: la forma de antes de F4, con Canal 99 a medias.
// - corrupto.txt (JSON cortado), sin-bag, campos-de-mas, campos-de-menos
//   (sin rivals, next ni launcher) y version-futura (version 99).
// - v3-m5-maestrias: la forma de M5 (v3), con maestrías, ediciones,
//   variantes y acabados de un mismo diseño, premios de Canal 99 y la
//   despedida. Fija el paso 3→4 (M6): el progreso del bus.
// - v4-a-medias-*: la forma de v4 (M8e, todo en m.canal), con un programa
//   a medias de cada show (Tito en cada manga), en la mesa o esperando en
//   canal.parked. Los jugó tools/campaign.js (play con stop) sobre M8e;
//   fixtures/a-medias.json dice con qué mano, semilla, comercial y tras
//   cuántos tiros. Fijan el paso 4→5 (M8f).
// - v5-m8f-*: la forma de v5 (M8f), con state.canal: Rocco esperando en
//   parked («Salir y seguir después») y Tito en la mesa con un premio ya
//   abierto; los dos con el canal ya enseñado (told). Fijan el paso 5→6.
// - v6-antes-de-los-cupos: la forma de v6 antes de los cupos por rival y de
//   Rebe (eff72e5). De a devis contra Memo a medio juego, con tres nuevas y
//   acabados que hoy no acepta, y en su bolsa cinco que le ganó al jugador.
// El arranque real en el navegador con estos fixtures está en
// e2e/caracterizacion.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh, pack, packWait, DAY } from "../src/collection.js";
import * as tv from "../src/modes/canal99/canal.js";
import {
  loadSave,
  migrate,
  backup,
  backups,
  KEY,
  BACKUP,
  KEEP,
  VERSION,
  WARN,
} from "../src/save.js";
import { seeded } from "../src/rng.js";

const dir = new URL("./fixtures/saves/", import.meta.url);
const raw = (name) => fs.readFileSync(new URL(name, dir), "utf8");
const json = (name) => JSON.parse(raw(name));
const clone = (x) => JSON.parse(JSON.stringify(x));
const NOW = Date.UTC(2026, 11, 27, 12);
const RIVALES = ["lola", "tono", "memo", "chuy", "rebe"];
// Rebe llegó después de todos estos guardados: los demás no cambian.
const conRebe = (before, { rivals: { rebe } }) => ({ ...before.rivals, rebe });
const HISTORIC = [
  "v1-fase6.json",
  "v2-fase7-un-rival.json",
  "v2-fase12-tres-rivales.json",
  "v2-antes-album.json",
  "v2-tito-sin-plan.json",
  "actual-fase73.json",
  "v3-m5-maestrias.json",
  "campos-de-mas.json",
  "campos-de-menos.json",
];
// M8f: un programa a medias de cada show, en v4 (ver arriba).
const HALF = JSON.parse(
  fs.readFileSync(new URL("./fixtures/a-medias.json", import.meta.url), "utf8"),
);
// M11: v5 (M8f), state.canal todavía fuera de su slot.
// Los cupos por rival y Rebe: v6 de antes, con una de a devis a medias.
const CUPOS = "v6-antes-de-los-cupos.json";
const V5 = ["v5-m8f-salir-y-seguir.json", "v5-m8f-tito.json"];
HISTORIC.push(...Object.keys(HALF), ...V5, CUPOS);

// localStorage en memoria, con la API que usa save.js; `writes` cuenta las
// escrituras de KEY y `fail(k)` decide qué claves no se pueden escribir.
function storage(value, fail = () => false) {
  const m = new Map(value == null ? [] : [[KEY, value]]);
  return {
    writes: 0,
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem(k, v) {
      if (fail(k)) throw Error("QuotaExceededError");
      if (k === KEY) this.writes++;
      m.set(k, String(v));
    },
    removeItem: (k) => m.delete(k),
    keys: () => [...m.keys()],
  };
}
// Arranque como en game.js (loadSave) y su save(), con azar fijo.
function boot(s, now = NOW) {
  const logged = [],
    log = { warn: (...a) => logged.push(a), error: (...a) => logged.push(a) },
    out = loadSave(s, { rand: seeded(99), now, log });
  const save = () => {
    const kept = new Set(out.state.bag.map((d) => d.uid));
    out.state.albumSeen = out.state.albumSeen.filter((uid) => kept.has(uid));
    out.store?.write(out.state);
  };
  return { ...out, save, logged };
}
const load = (name, value = raw(name)) => {
  const s = storage(value);
  return { s, ...boot(s) };
};
const backupOf = (s) => backups(s).map((k) => s.getItem(k));

test("F4 · game.js arranca con loadSave y ya no migra por su cuenta", () => {
  const src = fs.readFileSync(new URL("../game.js", import.meta.url), "utf8");
  // El único camino es cargar() (src/nativo/juego.js): loadSave, con
  // localStorage en la web y el almacén de la app en iOS (ADR 0010).
  assert.match(src, /let \{ state, store, warning \} = cargar\(\);/);
  assert.ok(!/localStorage/.test(src));
  const juego = fs.readFileSync(
    new URL("../src/nativo/juego.js", import.meta.url),
    "utf8",
  );
  assert.match(juego, /loadSave\(almacen\)/);
  for (const gone of ["repository(", "tv.upgrade(", "albumSeen ??="])
    assert.ok(!src.includes(gone), gone);
  const canal = fs.readFileSync(
    new URL("../src/modes/canal99/canal.js", import.meta.url),
    "utf8",
  );
  assert.ok(!/export function upgrade/.test(canal));
  const col = fs.readFileSync(
    new URL("../src/collection.js", import.meta.url),
    "utf8",
  );
  assert.ok(!/export function (migrate|repository)/.test(col));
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
    "v3-m5-maestrias.json",
    ...Object.keys(HALF).sort(),
    ...V5,
    CUPOS,
    "version-futura.json",
  ]);
});

test("sin guardado: cuenta nueva en v4, se guarda en el primer save()", () => {
  const { s, state, store, warning, status, save } = load(null, null);
  assert.equal(status, "nueva");
  assert.equal(warning, "");
  assert.ok(store);
  assert.equal(state.version, VERSION);
  assert.equal(fresh().version, VERSION);
  assert.deepEqual(
    state.bag.map((d) => d.id),
    [0, 1, 2, 4, 9, 1, 2, 4],
  );
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(Object.keys(state.rivals), RIVALES);
  // M6: la colección inicial no cuenta como diseños nuevos (decisión del PO).
  assert.deepEqual(state.stats, {
    "matches.won": 0,
    "designs.new": 0,
    "runs.canal99": 0,
  });
  assert.deepEqual(state.designs, [0, 1, 2, 4, 9]);
  assert.deepEqual([state.inbox, state.granted], [[], []]);
  assert.equal(s.writes, 0, "leer no escribe");
  save();
  assert.equal(s.writes, 1);
  assert.deepEqual(s.keys(), [KEY], "sin respaldo: no había nada");
});

test("v1 (fase 6): sube a v4, rivales nuevos, la mesa de Lola queda de a mentís", () => {
  const before = json("v1-fase6.json");
  const { s, state, store, warning, status } = load("v1-fase6.json");
  assert.equal(status, "migrada");
  assert.equal(warning, "");
  assert.ok(store);
  assert.equal(state.version, VERSION);
  assert.deepEqual(state.bag, before.bag, "la colección no cambia");
  assert.deepEqual(Object.keys(state.rivals), RIVALES);
  // Decisión F4: sin `timer` se respeta el último sobre.
  assert.equal(state.timer, 1);
  assert.equal(state.last, before.last);
  // Los tazos de Lola (sin uid) se juegan de a mentís; los tuyos no.
  assert.deepEqual(
    state.active.table.map((d) => !!d.play),
    [false, true, false, true, false, true],
  );
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 7, 8]);
  // Respaldo del original y la forma nueva ya escrita.
  assert.deepEqual(backupOf(s), [raw("v1-fase6.json")]);
  assert.deepEqual(JSON.parse(s.getItem(KEY)), state);
});

test("v2 fase 7 (`rival` sin `rivals`): su colección carga y se guarda", () => {
  const before = json("v2-fase7-un-rival.json");
  const { s, state, store, warning, status } = load("v2-fase7-un-rival.json");
  assert.equal(status, "migrada");
  assert.equal(warning, "");
  assert.ok(store);
  assert.deepEqual(state.bag, before.bag, "su colección, con su tazo 5");
  assert.ok(state.bag.some((d) => d.id === 5));
  assert.deepEqual(state.rivals.lola, before.rival, "el único rival es Lola");
  assert.equal(state.rival, undefined);
  assert.deepEqual(Object.keys(state.rivals), RIVALES);
  assert.equal(state.next, before.next);
  assert.equal(state.last, before.last);
  // Persistido: la siguiente carga ya es un v4 sin cambios.
  assert.deepEqual(backupOf(s), [raw("v2-fase7-un-rival.json")]);
  const again = boot(s);
  assert.equal(again.status, "ok");
  assert.deepEqual(again.state, state);
  assert.equal(backups(s).length, 1);
});

test("v2 fase 12 (tres rivales, sin timer ni albumSeen): llega Chuy, los demás no cambian", () => {
  const before = json("v2-fase12-tres-rivales.json");
  const { state, store, warning, status } = load("v2-fase12-tres-rivales.json");
  assert.equal(status, "migrada");
  assert.equal(warning, "");
  assert.ok(store);
  for (const who of ["lola", "tono", "memo"])
    assert.deepEqual(state.rivals[who], before.rivals[who]);
  assert.equal(state.rivals.chuy.bag.length, 8);
  assert.equal(state.timer, 1);
  assert.equal(state.last, before.last, "abrió un sobre: se respeta");
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 8, 9]);
  assert.equal(state.foe, "tono", "los campos que no migra pasan tal cual");
  assert.equal(state.launcher, 8);
});

test("decisión del timer: sin `last` (nunca abrió un sobre) lo tiene listo; con `last`, espera lo que falta", () => {
  const base = json("v2-fase12-tres-rivales.json");
  delete base.last;
  const never = migrate(clone(base), seeded(1));
  assert.equal(packWait(never, NOW), 0);
  assert.equal(pack(never, NOW).length, 3);
  const recent = migrate({ ...clone(base), last: NOW - 3600000 }, seeded(1));
  assert.equal(packWait(recent, NOW), DAY - 3600000);
  assert.equal(pack(recent, NOW).length, 0);
});

test("v2 antes del álbum: todo lo que tiene cuenta como visto", () => {
  const before = json("v2-antes-album.json");
  const { state, warning } = load("v2-antes-album.json");
  assert.equal(warning, "");
  assert.equal(state.last, before.last, "con timer, la espera se respeta");
  assert.deepEqual(
    state.albumSeen,
    before.bag.map((d) => d.uid),
  );
  assert.deepEqual(state.rivals, conRebe(before, state));
});

test("v2 Tito sin plan (antes de la fase 69): recibe plan y la partida sigue", () => {
  const before = json("v2-tito-sin-plan.json");
  assert.equal(before.active.canal.tito.plan, undefined);
  const { s, state, warning } = load("v2-tito-sin-plan.json");
  assert.equal(warning, "");
  const tito = state.active.mods.tito;
  assert.equal(tito.plan.length, 3);
  assert.deepEqual(tito.plan, tv.plan(before.canal.tour));
  assert.deepEqual(state.active.table, before.active.table, "la mesa sigue");
  assert.equal(JSON.parse(s.getItem(KEY)).active.mods.tito.plan.length, 3);
});

// Lo que M6 (v4) agrega a un guardado de antes, que no tenía progreso.
// designs.new: los diseños del álbum menos los iniciales (0, 1, 2, 4, 9).
const progressOf = (designs, runs = 0) => ({
  stats: {
    "matches.won": 0,
    "designs.new": designs.filter((id) => ![0, 1, 2, 4, 9].includes(id)).length,
    "runs.canal99": runs,
  },
  designs,
  inbox: [],
  granted: [],
});

// M11 (v6): state.canal pasa a su slot, progress.canal99, con versión y
// told en flags (el adopt de src/modes/canal99/save.js).
function slotted({ canal, ...rest }) {
  if (!canal) return rest;
  const { told, ...c } = canal;
  return {
    ...rest,
    progress: { canal99: { v: 1, ...c, flags: told ? { told } : {} } },
  };
}

test("actual (fase 73): sube la versión y llega el progreso; ida y vuelta sin cambios", () => {
  const before = json("actual-fase73.json");
  const { state, warning, status, s, save } = load("actual-fase73.json");
  assert.equal(status, "migrada");
  assert.equal(warning, "");
  assert.deepEqual(state, {
    ...slotted(before),
    rivals: conRebe(before, state),
    version: VERSION,
    ...progressOf([0, 1, 2, 4, 9, 33, 48], 1),
  });
  save();
  assert.deepEqual(JSON.parse(s.getItem(KEY)), state, "save → load");
  const again = boot(s);
  assert.equal(again.status, "ok");
  assert.deepEqual(again.state, state);
});

test("campos de más: se conservan tal cual", () => {
  const before = json("campos-de-mas.json");
  const { state, warning, s, save } = load("campos-de-mas.json");
  assert.equal(warning, "");
  const after = {
    ...slotted(before),
    rivals: conRebe(before, state),
    version: VERSION,
    ...progressOf([0, 1, 2, 4, 9, 33, 48], 1),
  };
  assert.deepEqual(state, after);
  assert.equal(state.bag[0].firma, "Emi");
  assert.deepEqual(state.progress.canal99.extra, [1, 2, 3]);
  save();
  assert.deepEqual(JSON.parse(s.getItem(KEY)), after);
});

test("campos de menos (sin rivals, next ni launcher): se completan y la colección carga", () => {
  const before = json("campos-de-menos.json");
  const { s, state, store, warning, status } = load("campos-de-menos.json");
  assert.equal(status, "migrada", "completar no es perder: sin aviso");
  assert.equal(warning, "");
  assert.ok(store);
  assert.deepEqual(state.bag, before.bag);
  assert.equal(state.next, 9);
  assert.equal(state.launcher, 1);
  assert.deepEqual(Object.keys(state.rivals), RIVALES);
  assert.deepEqual(JSON.parse(s.getItem(KEY)), state);
});

test("versión futura: se respalda y no se pisa nunca", () => {
  const { s, state, store, warning, status, save, logged } = load(
    "version-futura.json",
  );
  assert.equal(status, "futura");
  assert.equal(warning, WARN.futura);
  assert.equal(store, null);
  assert.equal(state.version, VERSION, "se juega una cuenta nueva en memoria");
  assert.deepEqual(backupOf(s), [raw("version-futura.json")]);
  assert.ok(logged.length);
  save();
  assert.equal(s.writes, 0);
  assert.equal(s.getItem(KEY), raw("version-futura.json"));
  // Recargar no amontona respaldos del mismo texto.
  boot(s, NOW + 1000);
  assert.equal(backups(s).length, 1);
  // Y sin poder respaldar, tampoco se pisa.
  const full = storage(raw("version-futura.json"), (k) => k !== KEY);
  const r = boot(full);
  assert.equal(r.status, "futura");
  assert.equal(r.store, null);
  assert.equal(full.getItem(KEY), raw("version-futura.json"));
});

test("JSON corrupto: se respalda el texto, se empieza de nuevo y se guarda", () => {
  const { s, store, warning, status, state } = load("corrupto.txt");
  assert.equal(status, "corrupto");
  assert.equal(warning, WARN.corrupto);
  assert.ok(store);
  assert.equal(state.bag.length, 8);
  const [key] = backups(s);
  assert.ok(key.startsWith(BACKUP + "2026-12-27T12:00:00"));
  assert.equal(s.getItem(key), raw("corrupto.txt"));
  assert.deepEqual(JSON.parse(s.getItem(KEY)), state);
  assert.equal(boot(s).status, "ok");
  // Si el respaldo no se puede escribir, el original no se toca.
  const full = storage(raw("corrupto.txt"), (k) => k !== KEY);
  const r = boot(full);
  assert.equal(r.status, "segura");
  assert.equal(r.store, null);
  assert.equal(full.getItem(KEY), raw("corrupto.txt"));
});

test("sin bag: arranca con la colección inicial, conserva los rivales y avisa", () => {
  const before = json("sin-bag.json");
  const { s, state, store, warning, status, logged } = load("sin-bag.json");
  assert.equal(status, "reparada");
  assert.equal(warning, WARN.reparado);
  assert.ok(store);
  assert.deepEqual(
    state.bag.map((d) => d.id),
    [0, 1, 2, 4, 9, 1, 2, 4],
  );
  assert.deepEqual(state.rivals, conRebe(before, state));
  assert.deepEqual(state.albumSeen, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(backupOf(s), [raw("sin-bag.json")]);
  assert.match(String(logged[0]), /bag/);
});

test("todos los históricos conservan colección, progreso de Canal 99 y partida", () => {
  for (const name of HISTORIC) {
    const before = json(name),
      { state, store, status } = load(name);
    assert.ok(store, name);
    assert.equal(status, "migrada", name);
    assert.equal(state.version, VERSION, name);
    assert.deepEqual(state.bag, before.bag, name);
    assert.ok(state.next >= (before.next ?? 0), name);
    if (before.canal) {
      // M11: el slot es state.canal con su versión, y told va a flags.
      const { parked, v, flags, ...canal } = state.progress.canal99;
      const { parked: was, told, ...old } = before.canal;
      assert.equal(v, 1, name);
      assert.deepEqual(flags, told ? { told } : {}, name);
      assert.deepEqual(canal, old, name);
      assert.equal(!!parked, !!was, name);
    }
    if (before.active)
      assert.deepEqual(
        state.active.won,
        before.active.won,
        name + ": la partida a medias sigue",
      );
    for (const who of Object.keys(before.rivals ?? {}))
      assert.deepEqual(state.rivals[who], before.rivals[who], name);
  }
});

test("migrate es idempotente: migrar dos veces da lo mismo que una", () => {
  for (const name of [...HISTORIC, "sin-bag.json"]) {
    const once = migrate(json(name), seeded(5)),
      twice = migrate(clone(once), seeded(6));
    assert.deepEqual(twice, once, name);
  }
  const f = migrate(fresh(seeded(3)));
  assert.deepEqual(migrate(clone(f)), f);
});

test("migrate: versiones ilegibles o del futuro lanzan con su motivo", () => {
  for (const bad of [null, [], "x", {}, { version: "2" }, { version: 0 }])
    assert.throws(
      () => migrate(clone(bad)),
      (e) => e.reason === "corrupto",
    );
  assert.throws(
    () => migrate({ version: VERSION + 1 }),
    (e) => e.reason === "futura",
  );
});

test("reparar campo por campo: tazos ilegibles fuera, uid y next coherentes", () => {
  const data = {
    version: 3,
    timer: 1,
    next: 2,
    launcher: 99,
    bag: [
      { id: 0, k: 0, uid: 1, safe: true },
      5,
      { id: "x" },
      { id: 999, k: 0, uid: 7 },
      { id: 3, k: 1 },
      { id: 4, k: 0, uid: 4 },
    ],
    rivals: { lola: "roto", tono: { bag: [{ id: 1, k: 0, rid: 12 }] } },
    albumSeen: [1],
    active: { table: "no" },
    canal: 7,
  };
  const text = JSON.stringify(data),
    lost = [],
    d = migrate(data, seeded(2), lost);
  assert.deepEqual(
    d.bag.map((t) => [t.id, t.uid]),
    [
      [0, 1],
      [3, 5],
      [4, 4],
    ],
  );
  assert.equal(d.next, 6);
  assert.equal(d.launcher, 1, "el lanzador vuelve a uno que tienes");
  assert.equal(d.rivals.lola.bag.length, 8);
  assert.equal(d.rivals.tono.next, 13);
  assert.equal(d.active, null);
  assert.equal(d.canal, undefined);
  assert.deepEqual(d.albumSeen, [1], "lo visto se respeta");
  assert.deepEqual(lost, [
    "tazos ilegibles",
    "rival lola",
    "partida en curso",
    "canal",
  ]);
  // Por loadSave: aviso y respaldo.
  const s = storage(text);
  const r = boot(s);
  assert.equal(r.status, "reparada");
  assert.deepEqual(backupOf(s), [text]);
});

test("respaldos: un mismo texto una vez, solo los KEEP más nuevos", () => {
  const s = storage(null);
  const keys = [];
  for (let i = 0; i < KEEP + 2; i++)
    keys.push(backup(s, "guardado " + i, NOW + i * 1000));
  assert.equal(backup(s, "guardado 6", NOW + 99999), keys.at(-1));
  assert.deepEqual(backups(s), keys.slice(-KEEP));
  // Dos en el mismo milisegundo no se pisan.
  const t = storage(null);
  const a = backup(t, "a", NOW),
    b = backup(t, "b", NOW);
  assert.notEqual(a, b);
  assert.deepEqual(backupOf(t), ["a", "b"]);
});

test("sin storage o con un error inesperado: modo seguro en memoria", () => {
  const log = { warn() {}, error() {} };
  const none = loadSave(
    () => {
      throw Error("SecurityError");
    },
    { log },
  );
  assert.equal(none.status, "segura");
  assert.equal(none.store, null);
  assert.equal(none.warning, WARN.none);
  assert.equal(none.state.bag.length, 8);
  // Un fallo dentro de la carga (aquí, el azar) tampoco sale del arranque.
  const s = storage(null);
  const odd = loadSave(s, {
    rand: () => {
      throw Error("rand");
    },
    log,
  });
  assert.equal(odd.status, "segura");
  assert.equal(odd.store, null);
  // Migrar sin poder respaldar: se juega lo migrado, sin tocar el original.
  const full = storage(raw("v2-fase7-un-rival.json"), (k) => k !== KEY);
  const r = boot(full);
  assert.equal(r.status, "segura");
  assert.equal(r.store, null);
  assert.ok(
    r.state.bag.some((d) => d.id === 5),
    "su colección, en memoria",
  );
  assert.equal(full.getItem(KEY), raw("v2-fase7-un-rival.json"));
});

test("store.read() relee sin escribir (otra pestaña) y la clave sigue siendo tazos.v1", () => {
  assert.equal(KEY, "tazos.v1");
  const s = storage(raw("actual-fase73.json"));
  const { store } = boot(s);
  const writes = s.writes,
    n = backups(s).length;
  assert.equal(store.read().last, json("actual-fase73.json").last);
  assert.equal(s.writes, writes);
  assert.equal(backups(s).length, n);
});

test("v3 (M5) → v4 (M6): rondas en 0, diseños del álbum sin variantes, programaciones completas", () => {
  const before = json("v3-m5-maestrias.json");
  const { s, state, status, warning } = load("v3-m5-maestrias.json");
  assert.equal(status, "migrada");
  assert.equal(warning, "");
  // Decisión del PO (ADR 0005, §6, A7): las rondas ganadas empiezan en 0
  // aunque haya 12 victorias de calle y 9 programas en las maestrías; los
  // tazos nuevos son los diseños que ya tiene (Kraken en tres acabados y el
  // Chupacabra holo de edición cuentan una vez cada uno, los exclusivos sí
  // cuentan); las programaciones completas, de canal.wins (3 > tours 2).
  assert.deepEqual(state, {
    ...slotted(before),
    rivals: conRebe(before, state),
    version: VERSION,
    ...progressOf([0, 1, 2, 4, 9, 33, 48, 52, 56], 3),
  });
  assert.deepEqual(backupOf(s), [raw("v3-m5-maestrias.json")]);
  // Ya en v4 no se reinterpreta: lo contado se queda como está.
  state.stats["matches.won"] = 7;
  state.stats["designs.new"] = 11;
  state.inbox.push({ id: "prueba", state: "pending", at: 1 });
  state.granted.push("mastery:edition:1");
  s.setItem(KEY, JSON.stringify(state));
  const again = boot(s);
  assert.equal(again.status, "ok");
  assert.deepEqual(again.state, state);
});

test("v4 con el progreso dañado: se completa desde el historial y se avisa", () => {
  const base = migrate(json("v3-m5-maestrias.json"), seeded(1));
  const lost = [],
    d = migrate(
      {
        ...clone(base),
        stats: { "matches.won": -2, "designs.new": 4, otro: "x" },
        designs: "no",
        inbox: null,
        granted: undefined,
      },
      seeded(1),
      lost,
    );
  assert.deepEqual(lost, [
    "designs",
    "inbox",
    "stats matches.won",
    "stats otro",
  ]);
  assert.deepEqual(d.stats, { "matches.won": 0, "designs.new": 4, otro: 0 });
  assert.deepEqual(d.designs, base.designs, "desde la colección");
  assert.deepEqual([d.inbox, d.granted], [[], []]);
  // Un diseño que está en el álbum nunca entra como nuevo.
  const e = migrate({ ...clone(base), designs: [0] }, seeded(1));
  assert.deepEqual(
    [...e.designs].sort((a, b) => a - b),
    [0, 1, 2, 4, 9, 33, 48, 52, 56],
  );
  assert.equal(e.stats["designs.new"], 4, "completar no cuenta");
});

test("designs.new: la colección inicial no cuenta, y no se resta de más", () => {
  // Cuenta nueva: 0.
  assert.equal(migrate(fresh(seeded(1)), seeded(1)).stats["designs.new"], 0);
  // Perfil viejo con 9 diseños, los 5 iniciales presentes: 9 − 5 = 4.
  const old = migrate(json("v3-m5-maestrias.json"), seeded(1));
  assert.equal(old.stats["designs.new"], 4);
  // Perfil viejo que perdió dos iniciales (2 y 4): 7 diseños, 3 iniciales
  // presentes, 7 − 3 = 4; los perdidos quedan vistos y no cuentan al volver.
  const lost = json("v3-m5-maestrias.json");
  lost.bag = lost.bag.filter((t) => t.id !== 2 && t.id !== 4);
  lost.launcher = 1;
  const d = migrate(lost, seeded(1));
  assert.equal(d.stats["designs.new"], 4);
  assert.ok([2, 4].every((id) => d.designs.includes(id)));
});

// Estados completos de play() en 09f55ab, con las semillas y paradas de
// a-medias.json. La migración debe conservar las posiciones históricas
// aunque cambie la física de los nuevos tiros.
const historical = JSON.parse(
  fs.readFileSync(
    new URL("./fixtures/golden/m8f.json", import.meta.url),
    "utf8",
  ),
);
test("v4 → v5 (M8f): un programa a medias de cada show sigue igual", () => {
  const shows = new Set();
  for (const [name, c] of Object.entries(HALF)) {
    const { state, warning, status } = load(name);
    assert.equal(status, "migrada", name);
    assert.equal(warning, "", name);
    const m =
      c.where === "parked" ? state.progress.canal99.parked : state.active;
    assert.equal(
      c.where === "parked" ? state.active : state.progress.canal99.parked,
      null,
    );
    assert.equal(m.canal, undefined, name);
    assert.equal(m.mode, "canal99", name);
    shows.add(m.enc);
    const again = historical[name];
    assert.equal(again.fmt.winner ?? null, null, name + ": a medias");
    assert.deepEqual(m, again, name);
    if (m.enc === "tito")
      assert.equal(m.fmt.series.manga, +name.at(-6) - 1, name + ": su manga");
  }
  assert.deepEqual([...shows].sort(), Object.keys(tv.shows).sort());
});

// M11 (v5 → v6): state.canal pasa a progress.canal99 tal cual, con su
// versión y told en flags; la partida en la mesa y la que espera no cambian
// (ya tenían la forma de M8f), y vuelven a cargar igual.
test("v5 → v6 (M11): el canal pasa a su slot y la partida sigue", () => {
  for (const name of V5) {
    const before = json(name),
      { state, warning, status, s, save } = load(name);
    assert.equal(status, "migrada", name);
    assert.equal(warning, "", name);
    assert.equal(state.canal, undefined, name);
    assert.deepEqual(state.progress.canal99, slotted(before).progress.canal99);
    assert.equal(state.progress.canal99.flags.told, true, name);
    assert.deepEqual(state.active, before.active, name);
    save();
    assert.equal(boot(s).status, "ok", name);
    assert.deepEqual(boot(s).state, state, name);
  }
});
