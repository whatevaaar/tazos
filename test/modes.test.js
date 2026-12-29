// ADR 0005, «Verificación», punto 2 (fase M7): el contrato de cada modo del
// registro, en lo que ya existe. Cada encuentro tiene su forma (formato
// conocido, Opponent completo, tema del modo), su partida la reconoce el
// registro y se juega sin render con tres semillas hasta "end". Desde M8a,
// los modificadores: ninguno tiene hooks fuera de la lista de §3.4, cada
// encuentro nombra solo modificadores registrados y corren en su orden.
// Desde M9, cada tema de cada modo cumple la forma Theme y su motivo solo
// escucha eventos de turno o de cierre. El guardado por modo (M11) entra
// aquí con su fase.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ready } from "../src/match/physics.js";
import { open, createMatch, EVENTS } from "../src/match/engine.js";
import { problems } from "../src/match/encounter.js";
import { problems as opponentProblems, speak } from "../src/match/opponent.js";
import { KINDS, makeFormat, slot } from "../src/match/format.js";
import { round } from "../src/match/rules.js";
import { modes, play } from "../src/modes/index.js";
import {
  HOOKS,
  problems as modProblems,
  use,
  stack,
  emitted,
} from "../src/match/modifiers.js";
import {
  problems as themeProblems,
  MOTIF_EVENTS,
} from "../src/present/stage.js";
import { patterns } from "../src/fx/haptic-patterns.js";
import * as tv from "../src/modes/canal99/canal.js";
import { seeded as rng } from "../src/rng.js";

await ready;

const SEEDS = [3, 17, 92];
const withEncounters = Object.values(modes).filter((m) => m.encounters);
const top = (pts) => pts.reduce((a, b) => (b.y > a.y ? b : a));

// A stake: n tazos, half yours and half the rival's, as the street lays
// them (round(): yours and theirs, one and one). owner: whose each one is.
function stake(n, seed) {
  const r = rng(seed),
    side = (o) =>
      Array.from({ length: n / 2 }, () => ({
        id: 1 + Math.floor(r() * 40),
        k: 0,
        owner: o,
      }));
  return round(side(0), side(1)).table;
}
// A match of the encounter, as its mode starts one.
function start(mode, e, seed) {
  if (mode.episode) return mode.episode({ id: 1, seed, eps: [e.id], at: 0 });
  // El Club (C1): una prueba con un pool de dos contra cuatro del
  // examinador (su run pone el doble).
  if (mode.trial) {
    const t = stake(6, seed),
      side = (o) => t.filter((d) => d.owner === o).map(({ owner, ...d }) => d);
    return mode.trial(e.id, {
      seed,
      stake: {
        player: side(0).slice(0, 2),
        rival: [...side(1), ...side(0)].slice(0, 4),
      },
    });
  }
  // La calle: game.js nombra al rival en la partida (start()).
  const m = createMatch(e, { seed, table: stake(e.table.pile.n, seed) });
  m.rival = e.id;
  return m;
}
// Plays it to the end with no render: the player aims at the lip of the
// top piece with a shaky hand, the rival throws its own way (the mods, or
// its Opponent style).
function playOut(m, { encounter, mods }, seed) {
  const r = rng(seed * 7 + 1),
    events = [],
    e = open(m, { encounter, mods, on: (t, d) => events.push([t, d]) });
  let res = null;
  for (let turn = 0; turn < 600; turn++) {
    e.ready();
    let intent;
    if (m.turn === 1) intent = e.cpu({ rand: r });
    else {
      const g = top(e.pieces());
      intent = {
        x: g.x + (r() - 0.5) * 0.4,
        z: g.z + 0.86 * g.r + (r() - 0.5) * 0.4,
        p: 0.5 + 0.3 * r(),
        tilt: 0.6 + 0.3 * r(),
      };
    }
    if (!intent) continue;
    res = e.run(e.throw(intent, m.turn === 0 ? r : null));
    if (res.next === "end") break;
    if (res.next === "refill") e.refill();
  }
  const result = e.result();
  e.close();
  return { res, result, events };
}

test("M7 · cada encuentro tiene la forma de §3.2", () => {
  assert.ok(withEncounters.length >= 2);
  for (const mode of withEncounters)
    for (const [id, e] of Object.entries(mode.encounters)) {
      assert.equal(e.id, id, mode.id);
      assert.deepEqual(
        problems(e, {
          themes: mode.themes ? Object.keys(mode.themes) : null,
          modifiers: mode.modifiers ?? {},
        }),
        [],
        mode.id + "/" + id,
      );
      assert.ok(KINDS.includes(e.format.kind), id);
      assert.deepEqual(opponentProblems(e.opponent), [], id);
      // Un encuentro es dato: se escribe y se lee como JSON.
      assert.doesNotThrow(() => JSON.stringify(e));
    }
});

test("M9 · cada tema tiene la forma Theme y un motivo sin impactos", () => {
  let n = 0;
  for (const mode of Object.values(modes)) {
    if (mode.css != null) assert.equal(typeof mode.css, "string", mode.id);
    for (const [id, t] of Object.entries(mode.themes ?? {})) {
      n++;
      assert.deepEqual(
        themeProblems(t, { feels: patterns }),
        [],
        mode.id + "/" + id,
      );
      for (const type of Object.keys(t.motif?.on ?? {}))
        assert.ok(MOTIF_EVENTS.includes(type), id + ": " + type);
      // Un tema es dato: se escribe y se lee como JSON.
      assert.deepEqual(JSON.parse(JSON.stringify(t)), t, id);
    }
    // Cada encuentro con tema lo encuentra.
    for (const e of Object.values(mode.encounters ?? {}))
      if (e.theme != null) assert.ok(Object.hasOwn(mode.themes, e.theme));
  }
  assert.ok(n >= 8);
  // Ni contact ni capture: el motivo no simula un impacto.
  for (const type of ["contact", "capture", "throw", "miss"])
    assert.ok(!MOTIF_EVENTS.includes(type), type);
});

test("M7 · Opponent: uno solo para la calle y Canal 99, y una sola voz", () => {
  const all = withEncounters.flatMap((mode) =>
    Object.values(mode.encounters).map((e) => e.opponent),
  );
  for (const o of all) {
    for (const ev of ["start", "capture", "miss", "yours", "win", "lose"])
      for (const real of [false, true])
        for (const x of [0, 0.5, 0.99])
          assert.equal(typeof speak(o.lines, ev, () => x, real), "string");
    // Sin línea propia para el evento, la de entrada.
    assert.ok(o.lines.start.includes(speak(o.lines, "nada", () => 0)));
  }
  assert.ok(opponentProblems({ name: "x" }).length > 0);
  assert.deepEqual(opponentProblems(null), ["no es un objeto"]);
});

test("M7 · el registro reconoce la partida de cada encuentro", () => {
  for (const mode of withEncounters)
    for (const e of Object.values(mode.encounters)) {
      const m = start(mode, e, 5),
        p = play(m);
      assert.equal(p.encounter, e, mode.id + "/" + e.id);
      assert.equal(p.format.kind, e.format.kind);
      // Las reglas del modo, los modificadores del encuentro y los extraMods.
      assert.equal(
        p.mods.length,
        (mode.rules ? 1 : 0) +
          e.modifiers.length +
          (mode.extras?.(m) ?? []).length,
      );
      // M9: su tema, el que nombra el encuentro (la calle no tiene).
      assert.equal(
        p.theme,
        e.theme == null ? null : mode.themes[e.theme],
        e.id,
      );
    }
  assert.equal(play(null), null);
});

test("M7 · cada encuentro se juega sin render con tres semillas hasta end", () => {
  for (const mode of withEncounters)
    for (const e of Object.values(mode.encounters))
      for (const seed of SEEDS) {
        const m = start(mode, e, seed),
          p = play(m),
          { res, result, events } = playOut(m, p, seed),
          name = mode.id + "/" + e.id + "/" + seed,
          // Lo que emite el motor, o lo que un mod declara en `emits`.
          heard = [...EVENTS, ...emitted(p.mods)];
        assert.equal(res?.next, "end", name);
        assert.equal(events.at(-1)[0], "end", name);
        for (const [t] of events) assert.ok(heard.includes(t), name + ": " + t);
        // El que gana es el que más tiene; la calle puede empatar, y la
        // muerte súbita sin mesa también (el Club, M7).
        if (e.format.kind !== "street" && !slot(m).draw)
          assert.ok(result.winner === 0 || result.winner === 1, name);
        const [a, b] = result.score;
        if (result.winner != null && !result.tb)
          assert.ok(result.winner ? b > a : a > b, name);
        // Las mangas cierran con su evento; un presupuesto, por rondas.
        const ends = events.filter(([t]) => t === "round-end");
        if (e.format.kind === "mangas")
          assert.ok(
            ends.some(([, d]) => d.manga != null),
            name,
          );
        // Una mesa chica (el Club) puede cerrar antes de la primera ronda:
        // por cierre anticipado o porque se vació.
        if (e.format.kind === "budget")
          assert.ok(
            ends.length ||
              events.some(([t]) => t === "early") ||
              !m.table.length,
            name,
          );
      }
});

test("M7 · la calle: createMatch da lo mismo que round()", () => {
  const e = modes.calle.encounters.lola,
    mine = [
      { id: 1, k: 0 },
      { id: 2, k: 0 },
      { id: 3, k: 1 },
    ],
    theirs = [
      { id: 4, k: 0 },
      { id: 5, k: 0 },
      { id: 6, k: 0 },
    ],
    m = round(mine, theirs, true, 1);
  assert.deepEqual(createMatch(e, { table: m.table, real: true, first: 1 }), m);
});

// El Club (C1) como configuración de budget, sin código suyo: 6 tiros por
// lado, abre siempre el aspirante, muerte súbita sobre la mesa y lo que
// queda vuelve a su dueño.
const club = {
  id: "prueba",
  opponent: modes.calle.encounters.chuy.opponent,
  table: { pile: { from: "stake", n: 6 }, layout: "tower" },
  stake: { player: "all", rival: "match" },
  format: {
    kind: "budget",
    side: 6,
    run: 3,
    tiebreak: "sudden",
    early: true,
    leftover: "owner",
  },
  first: "player",
  modifiers: [],
  theme: null,
};

test("M7 · budget por configuración: el caso del Club", () => {
  assert.deepEqual(problems(club), []);
  for (const seed of [...SEEDS, 4, 5, 6, 7, 8]) {
    const m = createMatch(club, { seed, table: stake(6, seed) });
    // Abre el aspirante; los contadores van en m.fmt, no en m.canal.
    assert.equal(m.turn, 0);
    assert.deepEqual(Object.keys(m), [
      "real",
      "table",
      "won",
      "turn",
      "first",
      "fmt",
      "opening",
    ]);
    assert.deepEqual(m.fmt.shots, [0, 0]);
    const all = [...m.table],
      { res, result } = playOut(m, { encounter: club, mods: [] }, seed);
    assert.equal(res.next, "end", "semilla " + seed);
    // Nadie tira más de 6 turnos (más los tiros que gana al voltear).
    assert.ok(m.fmt.shots.every((n) => n <= 6));
    // Las manos: lo tuyo está en lo que conservas o en lo que perdiste; lo
    // que ganas era del rival.
    const { kept, gained, lost } = result.hands;
    assert.equal(
      kept.length + lost.length,
      all.filter((d) => d.owner === 0).length,
    );
    assert.ok(gained.every((d) => d.owner === 1));
    assert.ok(kept.every((d) => d.owner === 0));
    // Un empate sin mesa para la muerte súbita es empate.
    if (m.fmt.draw) assert.equal(result.winner, null);
    else assert.ok(result.winner === 0 || result.winner === 1);
    // Los contadores del formato son JSON (m.fmt se guarda tal cual).
    assert.deepEqual(JSON.parse(JSON.stringify(m.fmt)), m.fmt);
  }
});

test("M7 · format: muerte súbita, cierre anticipado y HUD", () => {
  const f = makeFormat(club.format),
    events = [],
    emit = (t, d) => events.push([t, d]),
    m = createMatch(club, { seed: 1, table: stake(2, 1) }),
    // Como take() (rules.js): fallar pasa el turno; voltear lo conserva.
    miss = (x) => {
      const who = x.turn;
      x.turn = 1 - who;
      return f.after(x, who, 0, { emit });
    };
  // 6 turnos de cada lado sin voltear nada: empate 0–0 y muerte súbita.
  for (let i = 0; i < 11; i++) assert.equal(miss(m), "go");
  assert.equal(f.hud(m).count, "TIRO 6/6");
  assert.equal(miss(m), "go");
  assert.ok(m.fmt.duel);
  assert.deepEqual(m.fmt.tied, [0, 0]);
  assert.equal(m.turn, 0);
  assert.equal(f.hud(m).count, "EMPATE 0–0 · UNO Y UNO");
  // Uno y uno: tú volteas uno y el rival nada.
  m.won[0].push(m.table.shift());
  assert.equal(f.after(m, 0, 1, { emit }), "go");
  assert.equal(m.turn, 1);
  assert.equal(miss(m), "end");
  assert.equal(f.result(m).winner, 0);
  assert.deepEqual(f.result(m).tb, [1, 0]);
  assert.ok(events.some(([t, d]) => t === "round-end" && d.tiebreak));
  assert.equal(f.hud(m).over, true);
  // Una mesa que nadie alcanza cierra antes del último tiro.
  const n = createMatch(club, { seed: 2, table: stake(2, 2) });
  n.won[0].push(...n.table.splice(0, 2));
  n.table.push({ id: 9, k: 0, owner: 1 });
  assert.equal(miss(n), "end");
  assert.equal(n.fmt.early, 0);
  assert.equal(n.fmt.winner, 0);
  assert.ok(events.some(([t]) => t === "early"));
  // La calle: la mesa y el marcador.
  const s = makeFormat({ kind: "street" });
  assert.deepEqual(s.hud({ table: [{}], won: [[{}], []], turn: 0 }), {
    count: "EN LA MESA 1",
    score: [1, 0],
    over: false,
    duel: false,
  });
  assert.throws(() => makeFormat({ kind: "liga" }), /desconocido/);
});

// ADR 0005, «Verificación», punto 2 (fase M8a): los modificadores.
test("M8a · ningún modificador tiene hooks fuera de la lista de §3.4", () => {
  let seen = 0;
  for (const mode of Object.values(modes)) {
    for (const [id, entry] of Object.entries(mode.modifiers ?? {})) {
      // Una fábrica (con opciones) se revisa con sus opciones por defecto.
      const mod = typeof entry === "function" ? entry({}) : entry;
      assert.equal(mod.id, id, mode.id + "/" + id);
      assert.deepEqual(modProblems(mod), [], mode.id + "/" + id);
      seen++;
    }
    // Las reglas que aún no son modificadores siguen el mismo contrato.
    if (mode.rules)
      assert.deepEqual(modProblems(mode.rules), [], mode.id + " rules");
  }
  assert.ok(seen >= 2);
  // Lo que el test rechaza: un hook que no está en la lista (onStep se
  // partió en onWall y pull, enmienda M4), un valor que no es función,
  // acciones a medias y emits que no son nombres.
  assert.deepEqual(modProblems({ id: "x", onStep() {} }), ["hook onStep"]);
  assert.deepEqual(modProblems({ id: "x", onSettle: 1 }), ["onSettle"]);
  assert.deepEqual(modProblems({ id: "x", actions: { a: { block() {} } } }), [
    "actions.a",
  ]);
  assert.deepEqual(modProblems({ id: "x", emits: "glue" }), ["emits"]);
  assert.deepEqual(modProblems({ onTurn() {} }), ["id"]);
  assert.deepEqual(modProblems(null), ["no es un objeto"]);
  assert.ok(!HOOKS.includes("id") && !HOOKS.includes("emits"));
});

test("M8a · registro: por id, con opciones, en el orden de §3.4", () => {
  const calls = [],
    mark = (id) => ({ id, init: (m) => calls.push(id) }),
    registry = {
      a: mark("a"),
      b: mark("b"),
      // Con opciones: una fábrica.
      lupa: ({ n = 1 } = {}) => ({ id: "lupa", init: () => calls.push(n) }),
    };
  assert.equal(use("a", registry), registry.a);
  assert.throws(() => use("c", registry), /desconocido: c/);
  assert.throws(() => use("toString", registry), /desconocido/);
  assert.throws(() => use("a", { a: mark("z") }), /con id z/);
  const enc = { ...club, modifiers: ["b", { id: "lupa", n: 3 }] },
    rules = { id: "rules", init: () => calls.push("rules") },
    mods = stack(enc, { registry, rules: [rules], extraMods: ["a"] });
  assert.deepEqual(
    mods.map((x) => x.id),
    ["rules", "b", "lupa", "a"],
  );
  // createMatch corre cada init en ese orden: reglas, encuentro, extraMods.
  createMatch(enc, {
    seed: 1,
    table: stake(2, 1),
    mods: [rules],
    registry,
    extraMods: ["a"],
  });
  assert.deepEqual(calls, ["rules", "b", 3, "a"]);
  // Un encuentro que nombra un modificador que el modo no registra.
  assert.deepEqual(problems(enc, { modifiers: { b: registry.b } }), [
    "modifiers.lupa",
  ]);
});

test("M8a · createMatch: stake y extraMods", () => {
  const mine = [
      { id: 1, k: 0, holo: true },
      { id: 2, k: 0 },
      { id: 3, k: 1 },
    ],
    theirs = [
      { id: 4, k: 0 },
      { id: 5, k: 0 },
    ],
    m = createMatch(club, { seed: 3, stake: { player: mine, rival: theirs } });
  // Uno y uno, como round(), y cada pieza dice de quién es (una copia: la
  // apuesta del modo no se toca).
  assert.deepEqual(
    m.table.map((d) => [d.id, d.owner]),
    [
      [1, 0],
      [4, 1],
      [2, 0],
      [5, 1],
      [3, 0],
    ],
  );
  assert.equal(m.table[0].holo, true);
  assert.ok(mine.every((d) => !("owner" in d)));
  // createMatch no guarda la apuesta ni los extraMods: m tiene la forma de
  // siempre.
  assert.deepEqual(Object.keys(m), [
    "real",
    "table",
    "won",
    "turn",
    "first",
    "fmt",
    "opening",
  ]);
  // Una mesa que trae quien llama gana a la apuesta; una pila prestada no
  // se arma con la apuesta.
  const table = stake(2, 1);
  assert.equal(
    createMatch(club, { table, stake: { player: mine } }).table,
    table,
  );
  const borrowed = { ...club, table: { pile: { from: "borrowed", n: 2 } } };
  assert.equal(
    createMatch(borrowed, { stake: { player: mine, rival: theirs } }).table,
    null,
  );
  // Un extraMod juega: el motor oye sus hooks, después de los del encuentro.
  const order = [],
    registry = {
      a: { id: "a", onTurn: () => order.push("a") },
      b: { id: "b", onTurn: () => order.push("b") },
    },
    enc = { ...club, modifiers: ["b"] },
    n = createMatch(enc, {
      seed: 3,
      stake: { player: mine, rival: theirs },
      registry,
      extraMods: ["a"],
    }),
    e = open(n, {
      encounter: enc,
      mods: stack(enc, { registry, extraMods: ["a"] }),
    });
  e.ready();
  e.close();
  assert.deepEqual(order, ["b", "a"]);
});

test("M8a · format: shot → house → counted, cada uno en el orden de los mods", () => {
  const calls = [],
    mod = (id, { worth = (n) => n, house = false } = {}) => ({
      id,
      shot: (m, { n }) => (calls.push("shot " + id + " " + n), worth(n)),
      house: () => (calls.push("house " + id), house),
      counted: (m, { n }) => calls.push("counted " + id + " " + n),
      reach: () => (id === "a" ? { add: 2 } : { add: 1, mult: 2 }),
    }),
    // Los dos dicen algo: el valor del tiro se encadena (a dobla, b suma
    // uno), house corre en los dos y basta uno, y reach suma y multiplica.
    mods = [mod("a", { worth: (n) => 2 * n }), mod("b", { house: true })],
    mods2 = [mod("a", { worth: (n) => 2 * n, house: true }), mod("b")],
    f = makeFormat(club.format, { mods }),
    m = createMatch(club, { seed: 1, table: stake(4, 1) });
  m.won[0].push(m.table.shift());
  const who = m.turn;
  f.after(m, who, 1, {});
  assert.deepEqual(calls, [
    "shot a 1",
    "shot b 2",
    "house a",
    "house b",
    "counted a 2",
    "counted b 2",
  ]);
  // Turno de la casa: no se gastó nada.
  assert.deepEqual(m.fmt.shots, [0, 0]);
  calls.length = 0;
  const g = makeFormat(club.format, { mods: mods2 }),
    n = createMatch(club, { seed: 1, table: stake(4, 1) });
  g.after(n, n.turn, 0, {});
  assert.deepEqual(n.fmt.shots, [0, 0]);
  assert.deepEqual(
    calls.filter((c) => c.startsWith("house")),
    ["house a", "house b"],
  );
  // reach: (mesa + 2 + 1) × 2.
  assert.equal(f.reach(m, 0), (m.table.length + 3) * 2);
});

test("M8a · Canal 99: escudos y Pegatodo son modificadores", () => {
  const c = modes.canal99;
  for (const id of ["pegatodo", "shields"]) assert.ok(c.modifiers[id], id);
  // Los escudos van donde hay escudos (M8f): Mandíbula y Tito, primero.
  for (const e of Object.values(c.encounters))
    assert.equal(
      e.modifiers.includes("shields"),
      ["mandibula", "tito"].includes(e.id),
      e.id,
    );
  assert.equal(c.encounters.mandibula.modifiers[0], "shields");
  // Pegatodo lo inyecta la programación donde puede salir: no con Mandíbula.
  const m = c.episode({ id: 1, seed: 5, eps: ["pancho"], at: 0 }),
    jaw = c.episode({ id: 1, seed: 5, eps: ["mandibula"], at: 0 });
  // (M8d: los cinco comerciales, cada uno donde cabe.)
  assert.deepEqual(
    play(m).mods.map((x) => x.id),
    ["canal99", "host", ...Object.keys(tv.ads)],
  );
  assert.ok(!play(jaw).mods.some((x) => x.id === "pegatodo"));
  // Las reglas ya no rompen escudos ni pegan tazos.
  assert.equal(c.rules.onSettle, undefined);
  assert.deepEqual(emitted(play(m).mods).sort(), [
    "act",
    "gift",
    "glue",
    "rewind",
  ]);
  assert.ok(emitted(play(jaw).mods).includes("shield"));
});

// ADR 0005, «Verificación», punto 2 (§3.10, C1): el guardado por modo.
test("C1 · save: init y fill idempotentes, ida y vuelta por JSON", () => {
  const withSave = Object.values(modes).filter((m) => m.save);
  assert.ok(withSave.length >= 1);
  for (const { id, save } of withSave) {
    assert.ok(Number.isInteger(save.version) && save.version >= 1, id);
    const p = save.init();
    assert.equal(p.v, save.version, id);
    assert.deepEqual(JSON.parse(JSON.stringify(p)), p, id);
    assert.deepEqual(save.init(), p, id + ": init es siempre el mismo");
    const once = save.fill?.(structuredClone(p)) ?? p;
    assert.deepEqual(once, p, id + ": fill sobre init no cambia");
    assert.deepEqual(save.fill?.(structuredClone(once)) ?? once, once, id);
    // Un paso por versión, del 1 a la actual.
    for (let v = 1; v < save.version; v++)
      assert.equal(typeof save.steps[v], "function", id + " paso " + v);
  }
});

// ADR 0005 §5, M8b: el rebote de Rocco, la gravedad, el imán y Vicky.
test("M8b · Canal 99: rebote, gravedad, imán y Vicky son modificadores", () => {
  const c = modes.canal99,
    on = (ep, seed = 5) => c.episode({ id: 1, seed, eps: [ep], at: 0 }),
    ids = (m) =>
      play(m)
        .mods.map((x) => x.id)
        .filter((id) => !(id in tv.ads));
  for (const id of ["bank", "gravity", "magnet", "vicky"])
    assert.ok(c.modifiers[id], id);
  // Cada programa nombra los suyos; Tito, los de las mangas que puede
  // sacar (Vicky se queda en casa).
  assert.deepEqual(ids(on("rocco")), ["canal99", "bank", "host"]);
  assert.deepEqual(ids(on("chicas")), [
    "canal99",
    "gravity",
    "magnet",
    "vicky",
    "host",
  ]);
  assert.deepEqual(ids(on("tito")), [
    "canal99",
    "shields",
    "towers",
    "charge",
    "bank",
    "gravity",
    "magnet",
    "tito",
    "host",
  ]);
  // Las reglas ya no los traen.
  for (const k of ["onWall", "pull", "onTurn", "offers", "holdsOpen", "points"])
    assert.equal(c.rules[k], undefined, k);
  assert.equal(c.rules.actions.vicky, undefined);
  assert.equal(c.rules.world, undefined);
  // Los delegados de canal.js cuentan con la pila entera: el doble de
  // Rocco (bank) entra en el alcance y en el marcador, y Vicky deja abierta
  // la partida mientras manda.
  const r = on("rocco");
  r.turn = 0;
  assert.equal(tv.reach(r, 1), 2 * r.table.length);
  c.modifiers.bank.onWall(r);
  r.won[0].push(r.table.shift());
  tv.resolve(r, 0, 1);
  assert.deepEqual(tv.tally(r).score, [2, 0]);
  const v = on("chicas");
  v.mods.canal99.turns = 2;
  v.won[0].push(...v.table.splice(0, v.table.length - 1));
  assert.equal(tv.settled(v), null, "Vicky manda");
  v.mods.canal99.turns = 4;
  assert.equal(tv.settled(v), 0, "con Nina ya no la alcanzan");
});

// ADR 0005 §5, M8c: las torres de Mugre, las copias del Profesor, la
// carga de Gallo y el tiro del anfitrión.
test("M8c · Canal 99: torres, copias, carga y anfitrión son modificadores", () => {
  const c = modes.canal99,
    on = (ep, seed = 5) => c.episode({ id: 1, seed, eps: [ep], at: 0 }),
    ids = (m) =>
      play(m)
        .mods.map((x) => x.id)
        .filter((id) => !(id in tv.ads));
  for (const id of ["towers", "copies", "charge", "host"])
    assert.ok(c.modifiers[id], id);
  // El anfitrión tira al final de cada programa; antes, quien le gasta el
  // turno en otra cosa (la carga de Gallo).
  for (const e of Object.values(c.encounters))
    assert.equal(e.modifiers.at(-1), "host", e.id);
  assert.deepEqual(ids(on("mugre")), ["canal99", "towers", "host"]);
  assert.deepEqual(ids(on("profesor")).slice(0, 3), [
    "canal99",
    "copies",
    "host",
  ]);
  assert.deepEqual(ids(on("gallo")).slice(0, 3), ["canal99", "charge", "host"]);
  // Las reglas ya no los traen: solo Relámpago, el reloj del programa,
  // Rebobín, Rayos X, Dinamita y el comercial.
  for (const k of ["cpu", "onContact", "onNext", "reach", "shot", "setup"])
    assert.equal(c.rules[k], undefined, k);
  assert.deepEqual(Object.keys(c.rules.actions), ["ad", "quita"]);
  // setup marca la pila (dress): torres, escudos, la primera diana, y la
  // misma pila en cada recarga.
  const mugre = on("mugre"),
    jaw = on("mandibula"),
    prof = on("profesor");
  assert.deepEqual(
    mugre.table.map((d) => d.tower),
    [0, 0, 0, 0, 1, 1, 1, 1],
  );
  assert.equal(jaw.table.filter((d) => d.shield).length, 3);
  assert.equal(prof.table.at(-1).mark, true);
  for (const m of [mugre, jaw, prof])
    assert.deepEqual(tv.refill(m), m.table, m.enc);
  // El reloj de las Chicas sigue corriendo aunque el Profesor ya no esté en
  // las reglas.
  // Un fallo tuyo: take() ya le pasó el turno al rival.
  const v = on("chicas");
  v.turn = 1;
  tv.resolve(v, 0, 0);
  assert.equal(v.mods.canal99.turns, 1);
});

// ADR 0005 §5, M8d: Dinamita, Rayos X, Relámpago y Rebobín.
test("M8d · Canal 99: los cinco comerciales son extraMods", () => {
  const c = modes.canal99,
    on = (ep) => c.episode({ id: 1, seed: 5, eps: [ep], at: 0 }),
    ads = (m) =>
      play(m)
        .mods.map((x) => x.id)
        .filter((id) => id in tv.ads);
  for (const id of Object.keys(tv.ads)) assert.ok(c.modifiers[id], id);
  // Cada programa trae los que caben en él, al final de la pila.
  for (const ep of Object.keys(tv.shows)) {
    const m = on(ep),
      all = play(m).mods.map((x) => x.id);
    assert.deepEqual(
      ads(m),
      Object.keys(tv.ads).filter((ad) => tv.fits(ad, ep)),
      ep,
    );
    assert.deepEqual(all.slice(-ads(m).length), ads(m), ep);
  }
  // Las reglas ya no los traen: solo el reloj, el aviso del comercial al
  // aire y Tito, que oye tu tiro (onThrow).
  for (const k of ["house", "steady", "onAim", "onResolve"])
    assert.equal(c.rules[k], undefined, k);
  // Dinamita y Rayos X se gastan en tu tiro; el anfitrión no los toca.
  const m = on("pancho");
  m.mods.canal99.ad = "dinamita";
  const dyn = c.modifiers.dinamita;
  assert.equal(dyn.onThrow(m, 1), undefined);
  assert.deepEqual(dyn.onThrow(m, 0), { blast: true, spent: "dinamita" });
  assert.equal(m.mods.canal99.ad, null);
  m.mods.canal99.ad = "rayos";
  assert.equal(c.modifiers.rayos.steady(m, 0), true);
  assert.deepEqual(c.modifiers.rayos.onThrow(m, 0), { spent: "rayos" });
  assert.equal(c.modifiers.rayos.steady(m, 0), false);
});

// ADR 0005 §5, M8e: Tito (las mangas y el plan) y las líneas (lines).
test("M8e · Canal 99: Tito es un modificador y lines habla primero", () => {
  const c = modes.canal99,
    on = (ep, seed = 5) => c.episode({ id: 1, seed, eps: [ep], at: 0 });
  assert.ok(c.modifiers.tito);
  assert.ok(c.encounters.tito.modifiers.includes("tito"));
  // Las mangas son del formato (m.fmt.series) y el plan del sábado es de
  // Tito (m.mods.tito); los demás programas no traen ninguno.
  const t = on("tito");
  assert.deepEqual(t.fmt.series, {
    manga: 0,
    shots: [0, 0],
    pts: [0, 0],
    mangas: [0, 0],
  });
  assert.deepEqual(t.mods.tito.plan, tv.plan({ seed: 5, eps: ["tito"] }));
  assert.equal(on("pancho").fmt.series, undefined);
  assert.equal(on("pancho").mods.tito, undefined);
  // Tito comenta tu lado; si no hay qué comentar, habla el programa.
  t.mods.tito.sides = [-1, -1];
  assert.equal(
    tv.say(t, "yours", () => 0),
    "¡Otra vez por la izquierda!",
  );
  t.mods.tito.sides = [];
  assert.equal(
    tv.say(t, "yours", () => 0),
    tv.shows.tito.lines.yours[0],
  );
  // Cada chica habla con su voz mientras manda (Vicky: turnos 2 y 3).
  const v = on("chicas");
  v.mods.canal99.turns = 2;
  assert.equal(
    tv.say(v, "miss", () => 0),
    tv.girls[1].lines.miss[0],
  );
  assert.equal(c.rules.lines, undefined);
});

test("M11 · Canal 99: la programación es un RunDefinition y su cuenta, un slot", () => {
  const c = modes.canal99,
    { run } = c;
  for (const k of ["start", "nodes", "encounter", "between", "commit"])
    assert.equal(typeof run[k], "function", k);
  for (const k of ["rewards", "view", "choose"])
    assert.equal(typeof run[k], "function", k);
  // El slot nace al sintonizar, con su versión (mode.save).
  const s = { bag: [], next: 1 },
    t = run.start(tv.canalOf(s), { s, seed: 7 }),
    p = s.progress.canal99;
  assert.equal(p.v, c.save.version);
  assert.equal(p.tour, t);
  assert.deepEqual(
    run.nodes(t).map((n) => n.state),
    ["now", "next", "next", "next", "next"],
  );
  const { encounter, match, extraMods } = run.encounter(t);
  assert.equal(encounter.id, t.eps[0]);
  assert.equal(match.enc, t.eps[0]);
  assert.deepEqual(extraMods, c.extras(match));
  assert.equal(run.between(t), null);
  // commit delega en canal.js: ganar avanza y abre el corte; perder gasta
  // la revancha y, la segunda vez, apaga la programación.
  assert.equal(run.commit(p, t, { won: true }, { s }), "next");
  assert.ok(run.between(t).offer.length);
  run.choose(t, null);
  assert.equal(run.between(t), null);
  assert.equal(run.commit(p, t, { won: false }, { s }), "retry");
  assert.equal(run.commit(p, t, { won: false }, { s }), "fail");
  assert.equal(p.tour, null);
  // Una programación ganada entera deja su premio, el de award.
  const u = run.start(p, { s, seed: 8 });
  let out;
  for (let k = 0; k < u.eps.length; k++)
    out = run.commit(p, u, { won: true }, { s, now: 1, r: () => 0 });
  assert.equal(out, "complete");
  assert.equal(run.rewards(p)[0].uid, p.prize.uid);
  assert.equal(p.wins, 1);
});
