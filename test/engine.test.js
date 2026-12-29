// Fase M4 · el motor de partida headless (src/match/engine.js) con las
// reglas de Canal 99 (src/modes/canal99/match.js): eventos, determinismo con
// la misma semilla, el estado `m` serializable entre turnos y las piezas
// sueltas (uncovered, burst, acciones, fire con yaw y mano). La igualdad con
// la copia vieja de tools/campaign.js la fija golden.test.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lab, ready, types, SETTLE } from "../src/match/physics.js";
import * as tv from "../src/modes/canal99/canal.js";
import { seeded as rng } from "../src/rng.js";
import {
  open,
  uncovered,
  burst,
  where,
  EVENTS,
  LIMIT,
} from "../src/match/engine.js";
import { episode } from "../src/modes/canal99/encounters.js";
import { play } from "../src/modes/index.js";

await ready;

const top = (pts) => pts.reduce((a, b) => (b.y > a.y ? b : a));
const show = (ep, seed = 7, ad = null) => ({
  id: 1,
  seed,
  eps: [ep],
  at: 0,
  ad,
});
// A small driver: the player aims at the top piece's lip with some error,
// takes the commercial when it can and Vicky on a miss. at(turn, e, m) runs
// before each turn (the serialization test swaps the engine there).
function drive(t, seed, { at, log } = {}) {
  const r = rng(seed),
    m = episode(t),
    events = [];
  const on = (type, d) => events.push([type, JSON.parse(JSON.stringify(d))]);
  let e = open(m, { ...play(m), on });
  for (let turn = 0; turn < 400; turn++) {
    if (at) e = at(turn, e, m, on) ?? e;
    e.ready();
    if (m.turn === 0 && t.ad && !e.block("ad", t)) e.act("ad", t);
    let intent;
    if (m.turn === 1) {
      intent = e.cpu();
      if (!intent) continue;
    } else {
      const g = top(e.pieces());
      intent = {
        x: g.x + (r() - 0.5) * 0.4,
        z: g.z + 0.86 * g.r + (r() - 0.5) * 0.4,
        p: 0.5 + 0.3 * r(),
        tilt: 0.6 + 0.3 * r(),
      };
    }
    const res = e.run(e.throw(intent, m.turn === 0 ? r : null));
    // Each piece of the world has its tazo, also once the match closes (a
    // mod that rewrites the table rebuilds it; ADR 0005, enmienda C4).
    assert.equal(e.world.pieces.length, m.table.length, t.eps[0] + " " + turn);
    if (res.offers.includes("vicky") && (res.who === 1 || res.n === 0))
      e.act("vicky", res.who);
    if (res.next === "end") break;
    if (res.next === "refill") e.refill();
  }
  const result = e.result();
  e.close();
  if (log) log.push(...events);
  return { m, events, result };
}

test("M4 · motor: una partida emite turno, tiro, resultado y fin, en orden", () => {
  const { events, result, m } = drive(show("pancho"), 3);
  const types_ = events.map(([t]) => t);
  for (const t of ["turn", "throw", "contact", "settle", "end"])
    assert.ok(types_.includes(t), "falta el evento " + t);
  assert.ok(types_.includes("capture") || types_.includes("miss"));
  assert.equal(types_.filter((t) => t === "end").length, 1);
  // El fin llega justo después del último settle, con el resultado.
  assert.equal(types_.at(-1), "end");
  assert.equal(types_.at(-2), "settle");
  assert.deepEqual(events.at(-1)[1], result);
  assert.equal(result.winner, m.fmt.winner);
  assert.ok(result.winner === 0 || result.winner === 1);
  // Cada tiro: un "throw" y luego su "settle"; ningún tipo fuera de la lista
  // del motor salvo los que emite el modo.
  const throws = types_.filter((t) => t === "throw").length,
    settles = types_.filter((t) => t === "settle").length;
  assert.equal(throws, settles);
  const own = ["act", "rewind", "shield", "glue", "gift", "spawn"];
  for (const t of types_)
    assert.ok(EVENTS.includes(t) || own.includes(t) || t === "charge-blast");
  // turn dice quién tira, y el throw siguiente es de ese lado.
  for (let i = 0; i < events.length; i++)
    if (events[i][0] === "throw") {
      const turn = events.slice(0, i).findLast(([t]) => t === "turn");
      assert.equal(events[i][1].who, turn[1].who);
    }
});

test("M4 · motor: misma semilla, misma partida (eventos y estado)", () => {
  for (const [ep, ad] of [
    ["rocco", "dinamita"],
    ["chicas", "rayos"],
    ["gallo", null],
    ["profesor", "pegatodo"],
  ]) {
    const a = drive(show(ep, 21, ad), 5),
      b = drive(show(ep, 21, ad), 5);
    assert.deepEqual(a.events, b.events, ep);
    assert.equal(JSON.stringify(a.m), JSON.stringify(b.m), ep);
  }
  // Otra semilla del jugador, otra partida.
  const c = drive(show("rocco", 21, "dinamita"), 6),
    d = drive(show("rocco", 21, "dinamita"), 5);
  assert.notDeepEqual(c.events, d.events);
});

test("M4 · motor: el estado entre turnos es JSON y se reabre igual", () => {
  for (const ep of ["mandibula", "mugre", "tito"]) {
    // A: el mismo motor reconstruye su mundo en el turno 4 (como game.js
    // antes de cada tiro). B: en el turno 4 se guarda m como texto y se
    // abre un motor nuevo con lo leído.
    const a = drive(show(ep, 9, "rebobin"), 13, {
      at: (turn, e, m) => {
        if (turn !== 4) return;
        m.positions = e.snap();
        e.rebuild();
      },
    });
    let saved = null;
    const b = drive(show(ep, 9, "rebobin"), 13, {
      at: (turn, e, m, on) => {
        if (turn !== 4) return;
        // El turno anterior dejó m.positions al día con ready(); el motor
        // nuevo arma la mesa desde ahí.
        m.positions = e.snap();
        saved = JSON.stringify(m);
        e.close();
        const back = JSON.parse(saved);
        assert.deepEqual(back, JSON.parse(JSON.stringify(m)));
        for (const k of Object.keys(m)) delete m[k];
        Object.assign(m, back);
        return open(m, {
          ...play(m),
          on,
        });
      },
    });
    assert.ok(saved, ep);
    assert.equal(JSON.stringify(b.m), JSON.stringify(a.m), ep);
    assert.deepEqual(b.result, a.result, ep);
  }
});

test("M4 · motor: el motor no agrega campos a m", () => {
  const t = show("pancho", 4),
    fresh = Object.keys(episode(t)),
    { m } = drive(t, 2);
  assert.deepEqual(
    Object.keys(m).filter((k) => !fresh.includes(k)),
    // positions: la foto del turno; dry: la racha seca de take() (rules.js).
    ["positions", "dry"],
  );
});

test("M4 · motor: uncovered, burst y where sobre piezas sueltas", () => {
  const body = (x, y, z, kind = 0) => {
    const b = {
      kind,
      p: { x, y, z },
      imp: null,
      translation: () => b.p,
      applyImpulse: (f) => (b.imp = f),
    };
    return b;
  };
  const low = body(0, 0.1, 0),
    high = body(0.2, 0.3, 0),
    far = body(5, 0.1, 0);
  assert.deepEqual(uncovered([low, high, far]), [1, 2]);
  assert.deepEqual(where([far]), [{ x: 5, y: 0.1, z: 0, r: types[0][0] }]);
  burst([low, high, far], { x: 0, z: 0 }, { r: 1.7, s: 5 });
  assert.ok(low.imp && high.imp);
  assert.equal(far.imp, null);
  // Justo encima: la distancia mínima es 0.3, nunca divide entre cero.
  assert.ok(Number.isFinite(low.imp.x) && low.imp.y === 2.5);
});

test("M4 · motor: acciones, cpu con carga, fire con mano y yaw, refill", () => {
  const events = [];
  const m = episode(show("gallo", 2));
  m.turn = 0;
  const e = open(m, {
    ...play(m),
    on: (t, d) => events.push([t, d]),
  });
  e.ready();
  assert.match(e.block("nada"), /no action/);
  assert.equal(e.act("nada"), false);
  assert.equal(e.block("ad", { ad: null }), "Sin comercial");
  assert.ok(e.block("vicky", 0));
  // Cargar en Gallo: pasa el turno sin tirar.
  assert.equal(e.block("charge"), null);
  assert.equal(e.act("charge"), true);
  assert.equal(m.turn, 1);
  assert.ok(events.some(([t, d]) => t === "act" && d.name === "charge"));
  // El rival tira (o carga: entonces cpu() da null).
  e.ready();
  const plan = e.cpu();
  if (plan) assert.ok(Number.isFinite(plan.x) && Number.isFinite(plan.tilt));
  // fire con la pieza en la mano y el giro de cámara (lo que pasa game.js).
  m.turn = 0;
  e.ready();
  const params = e.throw(
    {
      x: 0,
      z: 0.5,
      p: 0.6,
      tilt: 0.7,
      yaw: 0.4,
      side: 1,
      pos: { x: 0, y: 12, z: 15 },
      rot: { x: 0, y: 0, z: 0, w: 1 },
    },
    null,
  );
  assert.equal(params.yaw, 0.4);
  assert.deepEqual(JSON.parse(JSON.stringify(params)), params);
  e.fire(params);
  assert.equal(e.pending, params);
  assert.ok(e.shot);
  let steps = 0;
  while (!e.step()) steps++;
  assert.ok(steps > 0 && steps <= LIMIT * 240);
  const res = e.settle();
  assert.equal(e.pending, null);
  assert.equal(res.who, 0);
  e.refill();
  assert.equal(m.positions, null);
  assert.equal(e.world.pieces.length, m.table.length);
  assert.ok(events.some(([t]) => t === "refill"));
  e.close();
  assert.equal(e.world, null);
  e.close();
});

test("M4 · motor: sin modos, la mesa básica y el resultado vacío", () => {
  const m = {
    table: [{ k: 0 }, { k: 0 }, { k: 0 }],
    won: [[], []],
    turn: 0,
  };
  const e = open(m);
  e.ready();
  assert.equal(e.cpu(), null);
  const res = e.run(e.throw({ x: 0, z: 0.86, p: 0.7, tilt: 0.7 }, rng(1)));
  assert.equal(res.next, "go");
  assert.deepEqual(res.offers, []);
  assert.deepEqual(e.result(), { winner: null });
  assert.equal(m.table.length + m.won[0].length, 3);
  e.close();
});

test("M4 · Canal 99 sobre el motor: los ocho programas terminan", () => {
  const ads = { chicas: "dinamita", tito: "rayos", mandibula: "rebobin" };
  for (const ep of Object.keys(tv.shows)) {
    const { result } = drive(show(ep, 31, ads[ep] ?? "pegatodo"), 8);
    assert.ok(result.winner === 0 || result.winner === 1, ep);
    assert.equal(result.mangas, ep === "tito", ep);
  }
});

// M5 · game.js sobre el motor: las cuatro diferencias de la copia se
// resolvieron hacia lo que hacía game.js (ADR 0005, enmienda M5).
test("M5 · fire reconstruye desde la foto del turno: vivo = recargado", () => {
  const params = { kind: 0, x: 0.1, z: 0.6, p: 0.8, angle: 0, tilt: 0.7 };
  const shot = (reopen) => {
    const m = episode(show("pancho", 5));
    m.turn = 0;
    let e = open(m, { ...play(m) });
    e.ready();
    // Un tiro de calentamiento deja contactos y sueños en el mundo.
    e.run(e.throw({ x: 0, z: 0.8, p: 0.5, tilt: 0.6 }, null));
    m.turn = 0;
    e.ready();
    if (reopen) {
      const back = JSON.parse(JSON.stringify(m));
      e.close();
      for (const k of Object.keys(m)) delete m[k];
      Object.assign(m, back);
      e = open(m, { ...play(m) });
    }
    const res = e.run(params),
      snap = e.snap();
    e.close();
    return JSON.stringify({ res, snap, m });
  };
  assert.equal(shot(false), shot(true));
});

test("M5 · throw: el intento llega en el marco de la cámara (yaw)", () => {
  const m = { table: [{ k: 0 }], won: [[], []], turn: 0 };
  const e = open(m);
  e.ready();
  const yaw = 0.5,
    p = e.throw({ x: 1, z: 2, p: 0.6, angle: 0.2, tilt: 0.7, yaw }, null);
  assert.ok(Math.abs(p.x - (Math.cos(yaw) - 2 * Math.sin(yaw))) < 1e-12);
  assert.ok(Math.abs(p.z - (2 * Math.cos(yaw) + Math.sin(yaw))) < 1e-12);
  assert.ok(Math.abs(p.angle - 0.7) < 1e-12);
  assert.equal(p.yaw, yaw);
  e.close();
});

// Enmienda C4: un mod que reescribe la mesa en onNext ("rebuild") la arma
// de nuevo aunque la partida cierre, y no cambia lo que dijo el formato.
test('C4 · onNext "rebuild" arma la mesa y respeta "end" del formato', () => {
  const seen = [];
  const drop = {
    id: "drop",
    onNext(m, next, { snap }) {
      seen.push(next);
      m.won[1].push(m.table.pop());
      m.positions = snap().slice(0, -1);
      return "rebuild";
    },
  };
  const m = {
    table: [{ k: 0 }, { k: 0 }, { k: 0 }, { k: 0 }],
    won: [[{ k: 0 }, { k: 0 }], []],
    turn: 0,
    fmt: { shots: [0, 1], duel: null },
  };
  const e = open(m, {
    encounter: { format: { kind: "budget", side: 1 } },
    mods: [drop],
  });
  e.ready();
  const res = e.run(e.throw({ x: 3, z: 3, p: 0.3, tilt: 0.5 }));
  assert.equal(res.n, 0);
  assert.deepEqual(seen, ["end"]);
  assert.equal(res.next, "end", "el formato cerró: sigue cerrada");
  assert.deepEqual(res.offers, []);
  assert.equal(m.table.length, 3);
  assert.equal(e.world.pieces.length, m.table.length, "el mundo sin la pieza");
  e.close();
});

test("M5 · capture trae dónde estaban las piezas; refill(false) no reconstruye", () => {
  const m = episode(show("pancho", 5)),
    seen = [];
  m.turn = 0;
  const e = open(m, {
    ...play(m),
    on: (t, d) => (t === "capture" || t === "miss") && seen.push(d),
  });
  for (let i = 0; i < 40 && !seen.some((d) => d.n); i++) {
    e.ready();
    const g = top(e.pieces());
    e.run(e.throw({ x: g.x, z: g.z + 0.86 * g.r, p: 0.7, tilt: 0.75 }, null));
  }
  const hit = seen.find((d) => d.n);
  assert.ok(hit, "algún tiro voltea");
  assert.equal(hit.from.length, hit.n);
  assert.equal(hit.tazos.length, hit.n);
  assert.ok(hit.from.every((q) => Number.isFinite(q.x + q.y + q.z)));
  const world = e.world;
  e.refill(false);
  assert.equal(e.world, world);
  assert.equal(m.positions, null);
  e.rebuild();
  assert.equal(e.world.pieces.length, m.table.length);
  e.close();
});

// Rendimiento en iPhone: el mundo del tiro se asienta por partes mientras se
// apunta. Tiene que dar el mismo tiro, bit por bit, entero, a medias o sin
// preparar, y al soltar no puede quedar trabajo pendiente.
test("preparar el mundo del tiro no cambia el tiro", () => {
  const shot = (seed, parts) => {
    const r = rng(seed),
      m = {
        table: Array.from({ length: 6 }, () => ({ k: Math.floor(r() * 3) })),
        won: [[], []],
        turn: 0,
      },
      trace = [];
    const e = open(m, { on: (type, d) => trace.push([type, d]) });
    for (let turn = 0; turn < 3 && m.table.length; turn++) {
      e.ready();
      for (let i = 0; i < parts; i++) e.prepare(16);
      const g = top(e.pieces());
      e.fire({
        ...{ kind: 0, x: g.x + (r() - 0.5) * 0.4, z: g.z + 0.86 * g.r },
        ...{ p: 0.5 + 0.5 * r(), angle: 0, tilt: 0.7, blast: false },
      });
      do trace.push(e.snap(), e.shot.translation());
      while (!e.step());
      e.settle();
      trace.push(e.snap());
    }
    e.close();
    return JSON.stringify(trace);
  };
  for (let seed = 1; seed <= 12; seed++) {
    const plain = shot(seed, 0);
    assert.equal(shot(seed, 4), plain, "a medias, semilla " + seed);
    assert.equal(shot(seed, 20), plain, "entero, semilla " + seed);
  }
});
test("al soltar no queda nada que asentar", () => {
  const taken = [];
  const physics = (...args) => {
    const g = lab(...args),
      { settle } = g;
    // Los pasos que faltaban cuando rebuild() lo pidió completo.
    g.settle = (most) => {
      if (most == null) taken.push(settle(0));
      return settle(most);
    };
    return g;
  };
  const m = { table: [{ k: 0 }, { k: 0 }], won: [[], []], turn: 0 },
    e = open(m, { physics });
  assert.equal(e.prepare(1), true, "sin posiciones no hay nada que preparar");
  e.ready();
  let parts = 1;
  while (!e.prepare(10)) parts++;
  assert.equal(parts, SETTLE / 10);
  e.fire({ kind: 0, x: 0, z: 1, p: 0.6, angle: 0, tilt: 0.7 });
  assert.deepEqual(taken, [true]);
  // Con otra mesa, lo preparado no sirve y se vuelve a hacer.
  while (!e.step());
  e.settle();
  m.table = [{ k: 1 }];
  m.positions = [{ p: { x: 0, y: 0.1, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 } }];
  assert.equal(e.prepare(10), false);
  e.rebuild();
  assert.equal(e.world.pieces[0].kind, 1);
  e.close();
});
