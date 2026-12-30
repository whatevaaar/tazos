// Guardados con la forma correcta por fuera y rotos por dentro: la carga los
// repara campo por campo, avisa y deja el original respaldado, y nada de lo
// primero que hace el jugador (primeras.js) lanza. Los fixtures y su migración
// están en saves.test.js; cómo se daña cada campo, en danos.js.
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { clone, dana, DANOS, fixture, nombre, rutas, sanos } from "./danos.js";
import { primeras } from "./primeras.js";
import { offer, stock } from "../src/modes/calle/apuesta.js";
import { open } from "../src/match/engine.js";
import { play } from "../src/modes/index.js";
import { seeded } from "../src/rng.js";
import { BACKUP, KEY, loadSave } from "../src/save.js";

// Las pantallas dejan temporizadores; aquí no corre ninguno.
mock.timers.enable({ apis: ["setTimeout", "setInterval"] });

function carga(d) {
  const texto = typeof d === "string" ? d : JSON.stringify(d),
    datos = new Map([[KEY, texto]]);
  const storage = {
    get length() {
      return datos.size;
    },
    key: (i) => [...datos.keys()][i] ?? null,
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => datos.set(k, v),
    removeItem: (k) => datos.delete(k),
  };
  const avisos = [],
    log = {
      warn: (t) => avisos.push(t),
      error: (_, e) => avisos.push(e?.stack ?? String(e)),
    };
  const { state, status } = loadSave(storage, { rand: seeded(1), now: 5, log });
  const respaldo = [...datos].find(([k]) => k.startsWith(BACKUP))?.[1];
  return { state, status, avisos, respaldo, texto };
}
// Lo que repara y avisa, con el original a salvo.
function repara(d, aviso) {
  const r = carga(d);
  assert.equal(r.status, "reparada", r.avisos.join("\n"));
  assert.equal(r.respaldo, r.texto, "el original, respaldado");
  assert.match(r.avisos.join("\n"), aviso);
  return r.state;
}
const DE_A_DEVIS = "calle, de a devis y un tiro en el aire";
const calle = sanos[DE_A_DEVIS];

test("un tazo ilegible en la bolsa de un rival: pierde ese, no su colección", () => {
  for (const malo of [null, "x", {}, { id: 999, k: 0 }]) {
    const d = calle(),
      { bag } = d.rivals.tono,
      quedan = clone(bag.toSpliced(1, 1));
    bag[1] = malo;
    const s = repara(d, /tazos ilegibles de tono/);
    assert.deepEqual(s.rivals.tono.bag, quedan);
    assert.deepEqual(s.bag, d.bag);
    assert.deepEqual(s.active, clone(d.active), "la partida sigue");
    stock(s, "tono", seeded(2));
    assert.ok(offer(s, s.bag.slice(1, 4), "tono").every((t) => t.id >= 0));
  }
  // Solo ese: tampoco se repone la colección del rival.
  const d = calle();
  d.rivals.tono.bag = [null];
  assert.deepEqual(repara(d, /ilegibles de tono/).rivals.tono.bag, []);
});

test("una partida en curso que no se puede jugar se quita; la colección no", () => {
  const rotas = {
    won: [[], [null], [[]], [[], [null]]],
    turn: ["x", 2],
    positions: [[null], "x"],
    pending: ["x", {}, [null]],
    rival: ["nadie"],
  };
  for (const [k, valores] of Object.entries(rotas))
    for (const v of valores) {
      const d = calle();
      d.active[k] = v;
      const s = repara(d, /partida en curso/);
      assert.equal(s.active, null, k + " " + nombre(v));
      assert.deepEqual(s.bag, d.bag);
      assert.deepEqual(s.rivals, d.rivals);
    }
});

test("Canal 99: se quita el programa roto, no la programación", () => {
  const d = sanos["canal final"](),
    tour = clone(d.progress.canal99.tour);
  d.active.mods.tito = null;
  const s = repara(d, /partida en curso/);
  assert.equal(s.active, null);
  assert.deepEqual(s.progress.canal99.tour, tour);
  // El que espera a medias, lo mismo.
  const e = sanos["canal vicky"]();
  e.progress.canal99.parked = { ...e.active, won: [] };
  e.active = null;
  const t = repara(e, /programa en espera/);
  assert.equal(t.progress.canal99.parked, null);
  assert.deepEqual(t.progress.canal99.tour, e.progress.canal99.tour);
});

test("el Club: se quita la prueba rota o la chapa ilegible, no el intento", () => {
  const d = sanos["club r3, prueba 3, mesa"](),
    { pool } = clone(d.progress.club.run);
  d.progress.club.run.match.won = [];
  let { run } = repara(d, /prueba en curso/).progress.club;
  assert.equal(run.match, null);
  assert.deepEqual(run.pool, pool);
  assert.equal(run.at, 2);
  const e = sanos["club r3, prueba 3, hoja"]();
  e.progress.club.run.pool[1] = null;
  ({ run } = repara(e, /ilegibles del club/).progress.club);
  assert.deepEqual(run.pool, pool.toSpliced(1, 1));
});

test("una mesa guardada entre el tiro y el turno se retoma", () => {
  // Quedó con una pose por cada chapa de antes del tiro: abrirla lanzaba.
  const { state } = carga(fixture("v4-a-medias-gallo.json")),
    m = state.active;
  assert.ok(m.positions.length > m.table.length);
  const eng = open(m, play(m));
  eng.ready();
  assert.equal(eng.world.pieces.length, m.table.length);
  assert.equal(m.positions.length, m.table.length);
  eng.close();
});

// Lo mismo se repara igual muchas veces: cada estado se juega una.
const jugados = new Map();
function juega(state, solo) {
  const llave = JSON.stringify([state, solo]);
  if (!jugados.has(llave)) jugados.set(llave, primeras(state, solo));
  return jugados.get(llave);
}

test("un guardado sano no cambia y se puede jugar", () => {
  for (const [que, hace] of Object.entries(sanos)) {
    const d = hace(),
      { state, status, avisos } = carga(d);
    assert.equal(status, "ok", que + ": " + avisos);
    assert.deepEqual(state, clone(d), que);
    assert.deepEqual(juega(state), [], que);
  }
});

// Cada campo, con cada daño: que no se pierda la cuenta y que nada lance.
function siembra(que, base, donde, solo) {
  const fallas = [];
  for (const ruta of rutas(base)) {
    if (!donde.test(ruta.join("."))) continue;
    for (const valor of DANOS) {
      const { state, status, avisos } = carga(dana(base, ruta, valor)),
        caso = `${que} · ${ruta.join(".")} = ${nombre(valor)}`;
      if (status === "segura") fallas.push(caso + " · carga: " + avisos);
      else
        for (const [op, e] of juega(state, solo))
          fallas.push(`${caso} · ${op}: ${e.message}`);
    }
  }
  assert.deepEqual(fallas, []);
}
// Una muestra de cada forma: la cuenta entera una vez y, de lo demás, solo lo
// que cambia y lo que se juega con ello.
const CUENTA = ["inicio", "album", "sobres", "apostar", "reta"],
  MESA = ["retomar", "rendirse"],
  CANAL = [...MESA, "canal", "canal, programación nueva"];
const SIEMBRA = [
  [DE_A_DEVIS, /^(?!rivals\.(?!tono)|bag\.\d+\.|active|progress)/, CUENTA],
  [DE_A_DEVIS, /^bag\.0\.|^active\.(?!table\.[1-9]|positions\.[1-9])/, MESA],
  ["canal final", /^active\.(turn|mods|fmt|won)|^progress\.canal99/, CANAL],
  ["canal, regalo por elegir", /^progress\.canal99\.(tour|flags)/, CANAL],
  ["canal, premio sin abrir", /^progress\.canal99\.(prize|memento)/, CANAL],
  [
    "club r3, prueba 3, mesa",
    /^progress\.club(?!.*(table|positions)\.[1-9])/,
    ["club"],
  ],
  ["club, socio", /^progress\.club/, ["club"]],
];
for (const [que, donde, solo] of SIEMBRA)
  test(`daños · ${que} · ${donde.source}`, () =>
    siembra(que, sanos[que](), donde, solo));
test("daños · una partida vieja, antes de migrar", () =>
  siembra(
    "v4",
    fixture("v4-a-medias-rocco.json"),
    /^(active|canal)(?!.*(table|positions|won\.\d)\.[1-9])/,
    CANAL,
  ));
