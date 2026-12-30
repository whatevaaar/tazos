// C2 (ADR 0005 §3.9): la invitación al Club. Las condiciones y el buzón
// (src/progress/conditions.js), la invitación del Club (unlock.js), su
// entrega desde el shell (hub.js mail, con una mesa de mentira) y la carta
// (carta.js: la página y el gesto sobre un DOM falso).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh, STARTER, names } from "../src/collection.js";
import { migrate, loadSave, KEY } from "../src/save.js";
import { emit, grant, stat } from "../src/progress/bus.js";
import * as conditions from "../src/progress/conditions.js";
import { settleProgress } from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
import { seeded } from "../src/rng.js";

const club = modes.club,
  { run } = club,
  { INVITE } = club.config,
  ID = club.unlock.id;
const clone = (x) => JSON.parse(JSON.stringify(x));
const account = () => migrate(fresh(seeded(1)), seeded(1));
const entries = (s) => s.inbox.filter((e) => e.id === ID);
const status = (s) => conditions.status(s, ID);
// Diseños que la cuenta nunca tuvo, en orden.
const unseen = (s, n) =>
  names
    .map((_, id) => id)
    .filter((id) => id < 48 && !s.designs.includes(id))
    .slice(0, n)
    .map((id) => ({ id, k: 0, got: { how: "sobre" } }));
const won = (s, n) => {
  for (let i = 0; i < n; i++)
    emit(s, { type: "match:end", mode: "x", won: true, at: i });
};

test("C2 · la condición: los tres umbrales en config y en el registro", () => {
  assert.deepEqual(INVITE, {
    "runs.canal99": 1,
    "matches.won": 10,
    "designs.new": 10,
  });
  assert.deepEqual(
    club.unlock.any,
    Object.entries(INVITE).map(([stat, gte]) => ({ stat, gte })),
  );
  assert.equal(ID, "club:invite");
});

test("C2 · 9/10 rondas ganadas: la décima trae la carta", () => {
  const s = account();
  won(s, 9);
  assert.equal(stat(s, "matches.won"), 9);
  assert.deepEqual(entries(s), [], "con 9 no llega");
  won(s, 1);
  assert.deepEqual(entries(s), [{ id: ID, state: "pending", at: 0 }]);
  won(s, 5);
  assert.equal(entries(s).length, 1, "nunca otra");
});

test("C2 · las mangas de Tito cuentan como rondas en la misma partida", () => {
  const s = account();
  won(s, 8);
  emit(s, { type: "match:end", mode: "x", won: false, rounds: 2, at: 7 });
  assert.equal(stat(s, "matches.won"), 10);
  assert.equal(status(s), "pending");
});

test("C2 · 9/10 tazos nuevos: el décimo diseño trae la carta", () => {
  const s = account();
  assert.equal(stat(s, "designs.new"), 0);
  grant(s, unseen(s, 9));
  assert.equal(stat(s, "designs.new"), 9);
  assert.equal(status(s), null);
  grant(s, unseen(s, 1));
  assert.equal(status(s), "pending");
  assert.equal(entries(s).length, 1);
});

test("C2 · completar Canal 99: 0 → 1 programación trae la carta", () => {
  const s = account();
  assert.equal(stat(s, "runs.canal99"), 0);
  emit(s, { type: "run:complete", mode: "otro", run: {}, at: 1 });
  assert.equal(status(s), null, "otro modo no cuenta");
  emit(s, { type: "run:complete", mode: modes.canal99.id, run: {}, at: 2 });
  assert.deepEqual(entries(s), [{ id: ID, state: "pending", at: 2 }]);
});

test("C2 · las tres condiciones a la vez dan una sola carta", () => {
  const s = account();
  s.stats["matches.won"] = 9;
  s.stats["designs.new"] = 9;
  emit(s, { type: "run:complete", mode: modes.canal99.id, run: {}, at: 3 });
  emit(s, { type: "match:end", mode: "x", won: true, at: 4 });
  grant(s, unseen(s, 3));
  assert.equal(stat(s, "runs.canal99"), 1);
  assert.ok(stat(s, "matches.won") >= 10 && stat(s, "designs.new") >= 10);
  assert.deepEqual(entries(s), [{ id: ID, state: "pending", at: 3 }]);
  // Y a mano, con las tres ya cumplidas: nada nuevo.
  assert.equal(club.unlock && conditions.check(s, club.unlock, 9), null);
  assert.equal(s.inbox.length, 1);
});

test("C2 · una recompensa de varias piezas que cruza el umbral: una carta", () => {
  const s = account();
  grant(s, unseen(s, 8));
  // Un sobre de tres diseños nuevos: 8 → 11.
  const added = grant(s, unseen(s, 3));
  assert.equal(added.length, 3);
  assert.equal(stat(s, "designs.new"), 11);
  assert.equal(entries(s).length, 1);
});

test("C2 · los repetidos y la colección inicial no suman", () => {
  const s = account();
  const nine = unseen(s, 9);
  grant(s, nine);
  // Otra copia de cada uno, en otro acabado, y la colección inicial.
  grant(
    s,
    nine.map((d) => ({ ...d, k: 2 })),
  );
  grant(
    s,
    STARTER.map((id) => ({ id, k: 0, got: { how: "sobre" } })),
  );
  assert.equal(stat(s, "designs.new"), 9);
  assert.equal(status(s), null);
});

test("C2 · no se infieren rondas ganadas de partidas iniciadas", () => {
  // Un perfil viejo con maestrías (partidas jugadas, ganadas en la
  // maestría) y una partida a medias: matches.won empieza en 0.
  const v3 = JSON.parse(
    fs.readFileSync("test/fixtures/saves/v3-m5-maestrias.json", "utf8"),
  );
  const s = migrate(clone(v3), seeded(1));
  assert.equal(stat(s, "matches.won"), 0);
  // Una partida que termina perdida (o la reta local) no cuenta.
  const t = account();
  const m = { won: [[], [{ uid: 2 }]], real: false, skill: {} };
  settleProgress(t, m, modes.calle, 0);
  settleProgress(
    t,
    { ...m, duo: true, won: [[{ uid: 1 }], []] },
    modes.calle,
    1,
  );
  assert.equal(stat(t, "matches.won"), 0);
  // Diez partidas empezadas sin terminar: ningún evento, ninguna carta.
  for (let i = 0; i < 10; i++) t.active = { table: [], won: [[], []] };
  assert.equal(status(t), null);
});

test("C2 · el buzón no crea campos ni encola sin progreso (campaign.js)", () => {
  const s = { bag: [], next: 1 };
  won(s, 12);
  assert.deepEqual(s, { bag: [], next: 1 });
  assert.equal(conditions.check(s, club.unlock, 1), null);
});

test("C2 · un socio no recibe la invitación", () => {
  const s = account();
  run.slot(s).member = { number: "0001" };
  won(s, 10);
  assert.equal(status(s), null);
});

test("C2 · estados: pendiente → entregada → abierta, y uno raro se reentrega", () => {
  const s = account();
  won(s, 10);
  conditions.deliver(s, ID, 20);
  assert.equal(status(s), "delivered");
  conditions.deliver(s, ID, 21);
  assert.equal(entries(s)[0].delivered, 20, "entregar dos veces no cambia");
  conditions.open(s, ID, 30);
  assert.equal(status(s), "opened");
  conditions.deliver(s, ID, 40);
  assert.equal(status(s), "opened", "abierta no vuelve atrás");
  // Reintentar el Club (intentos nuevos) nunca repite la invitación.
  run.begin(s, { seed: 1, now: 50 });
  run.quit(s, { now: 51 });
  run.begin(s, { seed: 2, now: 52 });
  won(s, 10);
  assert.equal(entries(s).length, 1);
  const t = account();
  t.inbox.push({ id: ID, state: "??" }, null, 7);
  assert.equal(status(t), "pending");
});

// ── Perfiles anteriores ────────────────────────────────────────────────────
const fixture = (f) =>
  JSON.parse(fs.readFileSync("test/fixtures/saves/" + f, "utf8"));
// Fixtures viejos (v3, v4 y v5) que ya cumplen una condición: el de v3
// trae Canal 99 completo (del historial); al de v4 (Pancho a medias) se le
// suman diez diseños nuevos; al de v5 una programación ganada (con sus
// contadores, como los dejó el bus).
function viejos() {
  const v3 = fixture("v3-m5-maestrias.json");
  const v4 = fixture("v4-a-medias-pancho.json");
  const extra = names
    .map((_, id) => id)
    .filter((id) => id < 48 && !STARTER.includes(id))
    .filter((id) => !v4.bag.some((d) => d.id === id))
    .slice(0, 10);
  let uid = Math.max(...v4.bag.map((d) => d.uid)) + 1;
  for (const id of extra) v4.bag.push({ id, k: 0, uid: uid++ });
  v4.next = uid;
  // v4 ya guarda sus contadores: el bus los movió al entrar cada diseño.
  v4.designs = [...new Set([...v4.designs, ...extra])];
  v4.stats["designs.new"] += extra.length;
  const v5 = fixture("v5-m8f-salir-y-seguir.json");
  v5.canal.wins = 1;
  v5.stats["runs.canal99"] = 1;
  return { v3, v4, v5 };
}

test("C2 · perfiles anteriores: la carga no encola; el inicio, una vez", () => {
  for (const [v, save] of Object.entries(viejos())) {
    const storage = new Map([[KEY, JSON.stringify(save)]]);
    const st = {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, x) => storage.set(k, x),
      removeItem: (k) => storage.delete(k),
      key: (i) => [...storage.keys()][i],
      get length() {
        return storage.size;
      },
    };
    const { state, status: how } = loadSave(st, { log: {} });
    assert.equal(how, "migrada", v);
    assert.deepEqual(state.inbox, [], v + ": la carga no entrega nada");
    assert.ok(conditions.met(state, club.unlock), v + ": ya cumple");
    // El inicio (hub.js mail) la encola una vez y la muestra con el paquete.
    const { h, log, last } = host(state, { ready: true });
    const shell = club.shell(h);
    assert.equal(shell.mail(), true, v);
    assert.equal(last().page.title, "Una carta para ti");
    assert.equal(status(state), "delivered", v);
    assert.equal(shell.mail(), false, v + ": una vez por sesión");
    assert.equal(entries(state).length, 1, v);
    assert.ok(log.some(([k]) => k === "save"));
  }
});

// ── El shell: mail, la carta y el menú ────────────────────────────────────
const kit = {
  url: () => "",
  token: () => "",
  lenti: () => "",
  icon: () => "",
  art: (key) => "art:" + key,
};
function host(s, { ready = false } = {}) {
  const log = [],
    pages = [],
    carta = fakeCarta(),
    doc = {
      documentElement: { style: { setProperty() {} } },
      getElementById: () => null,
    },
    panel = {
      ownerDocument: doc,
      hidden: false,
      querySelectorAll: () => [],
      querySelector: (q) =>
        q === ".carta" ? carta : q === ".lacre" ? carta.lacre : null,
      contains: (el) => el === carta,
    };
  const con = Object.assign(
    (fn) =>
      (...a) => (log.push(["puerta"]), fn(...a)),
    {
      ready: () => ready,
      precarga: () => (log.push(["precarga"]), new Promise(() => {})),
    },
  );
  const h = {
    state: () => s,
    save: () => log.push(["save", clone(s)]),
    paint: (page, on) => {
      log.push(["paint", page.title, page.body]);
      pages.push({ page, on });
    },
    panel,
    kit,
    table: () => {},
    turnReady: () => {},
    notice: () => {},
    say: () => {},
    feel: (cue) => log.push(["feel", cue]),
    sound: () => log.push(["sound"]),
    home: () => log.push(["home"]),
    back: () => {},
    con: { [club.id]: con },
  };
  return { h, log, last: () => pages.at(-1), setReady: (r) => (ready = r) };
}
// Un DOM mínimo para wire(): la carta y su lacre.
function fakeCarta() {
  const vars = {},
    classes = new Set();
  const lacre = { disabled: false, setPointerCapture() {} };
  return {
    dataset: { estado: "cerrada" },
    style: {
      setProperty: (k, v) => (vars[k] = v),
      removeProperty: (k) => delete vars[k],
    },
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
    },
    vars,
    classes,
    lacre,
  };
}

test("C2 · mail: sin el paquete del Club la carta espera (y lo pide)", () => {
  const s = account();
  won(s, 10);
  const { h, log, setReady, last } = host(s);
  const shell = club.shell(h);
  assert.equal(shell.mail(), false);
  assert.equal(status(s), "pending", "sin entregar");
  assert.ok(log.some(([k]) => k === "precarga"));
  assert.equal(shell.entry(), null, "ni tarjeta ni renglón todavía");
  setReady(true);
  assert.equal(shell.mail(), true);
  assert.equal(last().page.tone, club.carta.TONE);
});

test("C2 · sin carta ni socio, el paquete del Club no se pide", () => {
  const s = account(),
    { h, log } = host(s);
  const shell = club.shell(h);
  assert.equal(shell.mail(), false);
  assert.ok(!log.some(([k]) => k === "precarga"));
  assert.equal(shell.visible(), false);
  assert.equal(shell.entry(), null);
  run.begin(s, { seed: 1 });
  shell.mail();
  assert.equal(log.filter(([k]) => k === "precarga").length, 1, "a medias, sí");
  log.length = 0;
  s.progress.club.run = null;
  run.slot(s).member = { number: "0001" };
  shell.mail();
  assert.ok(
    log.some(([k]) => k === "precarga"),
    "un socio sí",
  );
});

test("C2 · la carta: entregada antes de pintar, abierta antes de animar", () => {
  const s = account();
  won(s, 10);
  const { h, log, last } = host(s, { ready: true }),
    shell = club.shell(h);
  // Para el gesto: wire busca .carta y .lacre en el panel.
  const el = h.panel.querySelector(".carta");
  h.panel.querySelector = (q) =>
    q === ".carta" ? el : q === ".lacre" ? el.lacre : null;
  assert.equal(shell.mail(), true);
  const saved = log.findIndex(
    ([k, v]) => k === "save" && v.inbox[0].state === "delivered",
  );
  const painted = log.findIndex(([k, t]) => k === "paint" && t);
  assert.ok(saved >= 0 && saved < painted, "delivered antes de pintar");
  assert.match(last().page.body, /data-estado="cerrada"/);
  assert.match(last().page.body, /<div class="hoja" aria-hidden="true">/);
  assert.deepEqual(
    last().page.actions.map(([t, id]) => [t, id]),
    [
      ["Abrir la carta", "open"],
      ["Más tarde", "later"],
    ],
  );
  // El gesto: subir el lacre menos del umbral lo regresa.
  const { lacre } = el;
  lacre.onpointerdown({ clientY: 300, pointerId: 1 });
  lacre.onpointermove({ clientY: 300 - club.carta.UMBRAL / 2 });
  assert.equal(el.vars["--t"], "0.500");
  lacre.onpointerup();
  assert.equal(el.vars["--t"], undefined);
  lacre.onclick();
  // Un arrastre que no llegó no cuenta como toque.
  assert.equal(status(s), "delivered");
  // Cruzar el umbral lo rompe: se guarda abierta antes de la animación.
  const before = log.length;
  lacre.onpointerdown({ clientY: 300, pointerId: 1 });
  lacre.onpointermove({ clientY: 300 - club.carta.UMBRAL });
  assert.equal(el.dataset.estado, "abierta");
  assert.equal(status(s), "opened");
  const after = log.slice(before);
  assert.deepEqual(after.map(([k]) => k).slice(0, 3), [
    "save",
    "sound",
    "feel",
  ]);
  assert.equal(after[0][1].inbox[0].state, "opened");
  // Romperlo otra vez (el clic que sigue al arrastre) no hace nada.
  lacre.onclick();
  assert.equal(log.filter(([k]) => k === "sound").length, 1);
  // El Club queda en «Jugar».
  assert.equal(shell.visible(), true);
  assert.equal(shell.entry().rows[0][0], "El Club de la Última Chapa");
});

test("C2 · la alternativa: «Abrir la carta» y «Presentarse» al expediente", async () => {
  const s = account();
  won(s, 10);
  const { h, log, last } = host(s, { ready: true }),
    shell = club.shell(h);
  shell.mail();
  last().on.open();
  assert.equal(status(s), "opened");
  // La hoja desplegada llega al terminar la animación (o al instante con
  // movimiento reducido): quieta, con sus acciones.
  await new Promise((ok) => setTimeout(ok, club.carta.ABRE + 50));
  assert.match(last().page.body, /data-estado="leida"/);
  assert.doesNotMatch(last().page.body, /class="lacre"/);
  assert.match(last().page.body, /Hemos estado observando tus partidas\./);
  assert.match(last().page.body, /Trae una sola chapa\./);
  assert.match(last().page.body, /Ven solo\./);
  assert.match(last().page.body, /El Club de la Última Chapa/);
  last().on.enter();
  assert.ok(
    log.some(([k]) => k === "puerta"),
    "por la puerta del Club",
  );
  assert.equal(last().page.title, "Expediente");
});

test("C2 · «Más tarde»: entregada, en «Jugar» y no vuelve sola en la sesión", () => {
  const s = account();
  won(s, 10);
  const { h, log, last } = host(s, { ready: true }),
    shell = club.shell(h);
  shell.mail();
  last().on.later();
  assert.deepEqual(log.at(-1), ["home"]);
  assert.equal(shell.mail(), false);
  const [[label, fn]] = shell.entry().rows;
  assert.equal(label, "Una carta para ti");
  assert.equal(shell.visible(), false, "el Club todavía no");
  fn();
  assert.equal(last().page.title, "Una carta para ti");
  // Otra sesión (recargar): vuelve sola una vez.
  const again = host(s, { ready: true });
  assert.equal(club.shell(again.h).mail(), true);
});

test("C2 · ?club sigue siendo el flag de desarrollo", () => {
  const s = account(),
    { h } = host(s),
    was = globalThis.location;
  globalThis.location = { search: "?prueba&club" };
  try {
    const shell = club.shell(h);
    assert.equal(shell.visible(), true);
    assert.equal(shell.entry().rows[0][0], "El Club de la Última Chapa");
  } finally {
    globalThis.location = was;
  }
});

test("C2 · al abrirse, los golpes caen en su momento y solo con movimiento", () => {
  const { COMPAS, ABRE, UMBRAL, wire } = club.carta;
  const abre = (reduced) => {
    const el = fakeCarta(),
      log = [];
    const root = {
      querySelector: (q) =>
        q === ".carta" ? el : q === ".lacre" ? el.lacre : null,
    };
    wire(root, {
      reduced,
      broke: () => log.push(["broke"]),
      creak: () => log.push(["creak"]),
      beat: (id) => log.push([id]),
      shown: () => log.push(["shown"]),
      wait: (fn, ms) => (fn(), log.at(-1).push(ms)),
    });
    el.lacre.onpointerdown({ clientY: 100 });
    // La cera cruje una vez, aunque el dedo dude.
    for (const t of [0.7, 0.5, 0.8, 1])
      el.lacre.onpointermove({ clientY: 100 - UMBRAL * t });
    return log;
  };
  assert.deepEqual(abre(false), [
    ["creak"],
    ["broke"],
    ...Object.entries(COMPAS),
    ["shown", ABRE],
  ]);
  assert.deepEqual(abre(true), [["broke"], ["shown", 0]]);
});

test("C2 · la página de la carta: arte entregado y movimiento reducido", () => {
  const p = club.carta.page(kit);
  for (const key of Object.values(club.carta.ART)) {
    assert.ok(fs.existsSync(key), key);
    assert.ok(p.body.includes("art:" + key), key);
  }
  assert.match(
    p.body,
    /<button class="lacre" type="button" aria-label="Romper el lacre y abrir la carta">/,
  );
  // Toda animación va dentro de no-preference: sin ella queda el estado final.
  const css = (f) => fs.readFileSync("src/modes/club/" + f + ".css", "utf8");
  for (const f of ["carta", "carta-lacre", "carta-hoja"])
    assert.doesNotMatch(css(f), /animation/, f);
  const [antes, resto] = css("carta-abre").split(
    "@media (prefers-reduced-motion: no-preference)",
  );
  assert.doesNotMatch(antes, /animation:/);
  assert.match(
    resto.split("@media (prefers-reduced-motion: reduce)")[1],
    /transition: none !important/,
  );
  // El gesto con movimiento reducido no mueve nada, pero rompe igual.
  const el = fakeCarta();
  const root = {
    querySelector: (q) =>
      q === ".carta" ? el : q === ".lacre" ? el.lacre : null,
  };
  let broke = 0,
    shown = null;
  club.carta.wire(root, {
    reduced: true,
    broke: () => broke++,
    shown: () => {},
    wait: (fn, ms) => (shown = ms),
  });
  el.lacre.onpointerdown({ clientY: 100 });
  el.lacre.onpointermove({ clientY: 80 });
  assert.equal(el.vars["--t"], undefined);
  el.lacre.onpointermove({ clientY: 100 - club.carta.UMBRAL });
  assert.equal(broke, 1);
  assert.equal(shown, 0, "abierta al instante");
});
