import { count as maskCount, data as maskData } from "./masks.js";
import { updateLens, finish as visualFinish } from "./finishes.js";
import test from "node:test";
import assert from "node:assert/strict";
import { lab, normal, ready, quality, depth, RING } from "./physics.js";
import { scatter, wobble } from "./rules.js";
await ready;
function run(n, k, z, x = 0, p = 0.7) {
  const { w, pieces, shoot, advance } = lab(n);
  shoot(k, x, z, p);
  for (let i = 0; i < 720; i++) advance();
  for (const b of pieces)
    assert.ok(b.translation().y > 0.03 && b.translation().y < 2);
  const flipped = pieces.filter((b) => normal(b) < -0.8).length;
  w.free();
  return flipped;
}
for (let k = 0; k < 3; k++) {
  test("torre " + k, () =>
    assert.ok([0.25, 0, 0.75, 0.5, -0.25, -0.5].some((z) => run(5, k, z) > 0)),
  );
  test("aislado " + k, () =>
    assert.ok([0, 0.25, 0.5, -0.25, 0.75, 1].some((z) => run(1, k, z) > 0)),
  );
  test("fallo " + k, () => assert.equal(run(5, k, 0, 6), 0));
}
import { aim } from "./gesture.js";
test("Tap, regreso al origen y gesto hacia abajo cancelan", () => {
  for (const d of [0, 12, -100]) assert.equal(aim(30, d, 100, 390, 844), null);
});
test("El gesto conserva puntería y distingue velocidad", () => {
  const a = aim(0, 160, 100, 400, 800),
    b = aim(0, 160, 500, 400, 800);
  assert.ok(a.power > b.power && a.x === b.x && a.y === b.y);
  assert.equal(
    aim(50, 160, 100, 400, 800).angle,
    -aim(-50, 160, 100, 400, 800).angle,
  );
});
test("no impulso sin contacto en la pieza separada", () => {
  const { w, pieces, shoot, advance } = lab(2),
    d = pieces[1];
  d.setTranslation({ x: 2.6, y: 0.091, z: 0 }, true);
  for (let i = 0; i < 150; i++) advance();
  const b = shoot(0, 0.4, 0, 0.81);
  let hit = false;
  for (let i = 0; i < 100 && !hit; i++) {
    advance();
    w.contactPair(pieces[0].collider(0), b.collider(0), (m) => {
      if (m.numSolverContacts()) hit = true;
    });
  }
  assert.ok(hit);
  assert.ok(Math.abs(d.linvel().x) < 0.01);
  w.free();
});
test("mismo cuerpo y avance continuo desde la mano", () => {
  const { w, hold, shoot, advance } = lab();
  const b = hold(0, { x: 0, y: 12, z: 15 });
  assert.equal(shoot(0, 0, 0, 0.7, 0, 0.54, b), b);
  let last = 4.8;
  for (let i = 0; i < 35; i++) {
    advance();
    const q = b.translation(),
      y = q.z * 0.8 - q.y * 0.6;
    assert.ok(y < last && last - y < 0.3);
    last = y;
  }
  w.free();
});
import { release, grip } from "./gesture.js";
test("origen, inclinación y fuerza independientes", () => {
  const t = { x: 195, y: 320 },
    fire = (x, y, v) => release(t, grip(x, y, 390, 844), v, 390, 844);
  const a = fire(95, 620, 0.5),
    b = fire(295, 620, 0.5),
    d = fire(95, 550, 2);
  assert.equal(a.angle, -b.angle);
  assert.equal(a.power, b.power);
  assert.equal(a.angle, d.angle);
  assert.ok(d.tilt < a.tilt && d.power > a.power);
});
test("torre mixta estable con masas reales", () => {
  const { w, pieces, advance } = lab(5, [1, 0, 2, 0, 0]);
  for (let i = 0; i < 260; i++) advance();
  assert.ok(
    pieces[2].mass() > pieces[0].mass() && pieces[0].mass() > pieces[1].mass(),
  );
  assert.ok(pieces.every((b) => normal(b) > 0.99));
  w.free();
});
import { turn } from "./camera.js";
test("la mira conserva su objetivo al girar", () => {
  const p = { x: 2, y: 1, z: -4 };
  for (let a of [0.1, 1.2, Math.PI]) {
    const q = turn(turn(p, a), -a);
    assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 1e-8);
  }
});
test("un tiro fuera de la torre no dispara sonido de captura", () => {
  const events = [];
  const { shoot, advance, w } = lab(5, [], (e) => events.push(e));
  shoot(2, 7, 0);
  for (let i = 0; i < 150; i++) advance();
  assert.ok(events.includes("floor"));
  assert.ok(!events.includes("hit"));
  w.free();
});
test("la torre mixta permite un golpe doble repetible", () => {
  const flips = (z) => {
    const { w, pieces, shoot, advance } = lab(5, [1, 0, 2, 0, 0]);
    shoot(0, 0, z, 0.8, 0, 0.75);
    for (let j = 0; j < 600; j++) advance();
    const n = pieces.filter((b) => normal(b) < 0).length;
    w.free();
    return n;
  };
  const lip = flips(0.86);
  assert.ok(lip >= 2);
  assert.equal(flips(0.86), lip);
  assert.equal(flips(0.3), 0);
});
test("calidad: borde, medio canto y fuerza; el centro nunca", () => {
  assert.equal(quality(0.1, 0.75, 1), 0);
  assert.equal(quality(0.85, 0.75, 1), 1);
  assert.equal(quality(0.85, 0.14, 1), 0);
  assert.equal(quality(0.85, 1.24, 1), 0);
  assert.equal(quality(0.85, 0.75, 0.25), 0);
  assert.ok(quality(0.6, 0.75, 1) < quality(0.8, 0.75, 1));
  assert.ok(depth(1) > depth(0.6));
});
test("la fuerza cuesta precisión", () => {
  assert.ok(wobble(1) > 3 * wobble(0.5));
  let seed = 3;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const miss = (p) => {
    let sum = 0;
    for (let i = 0; i < 400; i++) sum += Math.hypot(...scatter(0, 0, p, rand));
    return sum / 400;
  };
  assert.ok(miss(1) > 2 * miss(0.5));
});
test("feedback de impacto único", () => {
  let hits = 0;
  const { w, shoot, advance } = lab(5, [], (e) => {
    if (e === "hit") hits++;
  });
  shoot(0, 0, 0);
  for (let i = 0; i < 400; i++) advance();
  assert.equal(hits, 1);
  w.free();
});
import { still } from "./flight.js";
test("36 tiros consecutivos sin bloqueo ni caída bajo el piso", () => {
  for (let k = 0; k < 3; k++) {
    const { shoot, pieces, w, advance } = lab(5, [1, 0, 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const q = pieces[i % 5].translation();
      const b = shoot(
        k,
        q.x + 0.47,
        q.z + 0.3,
        0.4 + (i % 4) * 0.16,
        i * 0.4,
        0.25 + i * 0.07,
      );
      let disabled = 0;
      for (let j = 0; j < 1920; j++) {
        advance();
        if (j > 100 && !disabled && still(b)) {
          b.setEnabled(false);
          disabled = j;
        }
        if (disabled && j - disabled > 39 && pieces.every(still)) {
          break;
        }
        assert.ok(j < 1919, "No alcanzó reposo");
        assert.ok(pieces.every((d) => d.translation().y > 0));
      }
      w.removeRigidBody(b);
    }
    w.free();
  }
});
import { flick } from "./gesture.js";
test("velocidad consistente y pausa al soltar", () => {
  for (const hz of [60, 120]) {
    const s = [];
    let v;
    for (let i = 0; i <= hz; i++)
      v = flick(
        s,
        { clientY: 800 - (i * 800) / hz, timeStamp: (i * 1000) / hz },
        800,
      );
    assert.ok(Math.abs(v - 1) < 0.001);
    assert.equal(flick(s, { clientY: 0, timeStamp: 1200 }, 800), 0);
  }
});
test("la respuesta recibe el impulso del contacto", () => {
  const forces = [];
  for (const power of [0.24, 1]) {
    const g = lab(5, [], (e, f) => {
      if (e === "hit") forces.push(f);
    });
    g.shoot(0, 0, 0, power);
    for (let i = 0; i < 120; i++) g.advance();
    g.w.free();
  }
  assert.equal(forces.length, 2);
  assert.ok(forces.every((v) => v > 0) && forces[0] !== forces[1]);
});
test("la cámara conserva el lado visible y el módulo", () => {
  for (let a of [0, 1, 2, 3]) {
    const q = rotateFace({ x: 1, y: 0, z: 0, w: 0 }, a);
    assert.ok(Math.abs(q.x ** 2 + q.z ** 2 - 1) < 1e-9);
  }
});
import { rotateFace } from "./camera.js";
import { follow } from "./camera.js";
test("encuadre fijo al impacto y recuperación independiente de fps", () => {
  assert.equal(follow(0.016, 0.09), 0);
  assert.ok(
    Math.abs(1 - follow(0.032, 1) - (1 - follow(0.016, 1)) ** 2) < 1e-8,
  );
});
import { cue } from "./effects.js";
test("metal, plástico, piso, arrastre y rodada tienen muestras propias", () => {
  assert.equal(
    new Set([
      cue("hit", 2),
      cue("hit", 0),
      cue("floor", 2),
      cue("floor", 1),
      cue("roll"),
      cue("slide"),
    ]).size,
    6,
  );
});
for (const n of [1, 3, 5, 10])
  test("ángulos y apoyo en torre de " + n, () => {
    for (const k of [0, 1, 2]) {
      const g = lab(
        n,
        Array.from({ length: n }, (_, i) => i % 3),
      );
      const b = g.shoot(k, 0, 0.2, 0.24 + 0.38 * k, 0, [0.14, 0.55, 1.24][k]);
      for (let j = 0; j < 1200; j++) g.advance();
      assert.ok(g.pieces.every((d) => d.translation().y > 0 && still(d)));
      assert.ok(still(b));
      g.w.free();
    }
  });
import { round, take, cpu } from "./rules.js";
test("solo los volteados salen, repetir al capturar, cambiar al fallar", () => {
  const m = round([1, 2], [3, 4]);
  assert.deepEqual(take(m, [1, 2]), [3, 2]);
  assert.equal(m.turn, 0);
  take(m, []);
  assert.equal(m.turn, 1);
  take(m, [0, 1]);
  assert.deepEqual(m.won, [
    [3, 2],
    [1, 4],
  ]);
  assert.equal(m.table.length, 0);
});
test("la rival tira desde su lado al borde de la pieza más alta", () => {
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const table = [
    { x: 0, y: 0, z: 0 },
    { x: 6, y: 1, z: 2 },
  ];
  let x = 0,
    z = 0;
  for (let i = 0; i < 300; i++) {
    const s = cpu(table, rand);
    x += s[0] / 300;
    z += s[1] / 300;
  }
  assert.ok(Math.abs(x - 6) < 0.1 && Math.abs(z - 1.14) < 0.1);
  assert.equal(cpu(table, rand)[3], Math.PI);
});
import { fresh, pack, finish, repository } from "./collection.js";
test("protección por ejemplar, lanzador, pérdidas y liquidación única", () => {
  const s = fresh();
  const cards = pack(s, 0);
  assert.equal(pack(s, 86399999).length, 0);
  assert.equal(pack(s, 86400000).length, 3);
  s.launcher = cards[0].uid;
  const prize = s.rivals.lola.bag[0];
  s.active = {
    real: true,
    won: [
      [prize, s.bag[1]],
      [...cards, s.bag[0]],
    ],
    table: [],
  };
  finish(s);
  finish(s);
  assert.equal(s.bag.length, 14 - 2 + 1);
  assert.ok(s.bag.includes(cards[0]));
  assert.equal(s.bag.filter((d) => d.safe).length, 5);
  assert.ok(!s.rivals.lola.bag.includes(prize));
  assert.equal(s.rivals.lola.bag.filter((d) => d.from === "you").length, 2);
});
test("la liquidación separa ganados, perdidos, recuperados y a salvo", () => {
  const s = fresh();
  const risky = { id: 3, k: 0, uid: 40 },
    prize = s.rivals.lola.bag[2];
  s.bag.push(risky);
  s.active = {
    real: true,
    won: [
      [prize, s.bag[2]],
      [risky, s.bag[3]],
    ],
    table: [],
  };
  const r = finish(s);
  assert.deepEqual(
    [r.gained.length, r.lost.length, r.recovered.length, r.safe.length],
    [1, 1, 1, 1],
  );
  assert.ok(r.gained[0].uid && !r.gained[0].rid);
});
import { offer, stock, migrate } from "./collection.js";
test("apostar solo protegidos no puede ganar nada", () => {
  const s = fresh();
  stock(s);
  const stake = s.bag.slice(1, 4),
    theirs = offer(s, stake);
  assert.ok(theirs.every((d) => d.play));
  s.active = round(stake, theirs, true);
  s.active.won[0].push(...s.active.table);
  const r = finish(s);
  assert.equal(r.gained.length, 0);
  assert.equal(s.bag.length, 8);
});
test("Lola iguala material y prefiere lo que te falta", () => {
  const s = fresh();
  stock(s);
  const metal = { id: 3, k: 2, uid: 50 },
    holo = { id: 5, k: 0, holo: true, uid: 51 },
    plain = { id: 6, k: 0, uid: 52 };
  s.bag.push(metal, holo, plain);
  const theirs = offer(s, [metal, holo, plain]);
  assert.deepEqual(
    theirs.map((d) => [d.k, !!d.holo]),
    [
      [2, false],
      [0, true],
      [0, false],
    ],
  );
  assert.equal(new Set(theirs.map((d) => d.rid)).size, 3);
  const owned = new Set(s.bag.map((d) => d.id));
  const missing = s.rivals.lola.bag.filter(
    (d) => d.k === 2 && !owned.has(d.id),
  );
  if (missing.length) assert.ok(!owned.has(theirs[0].id));
});
test("lo que pierdes vuelve en la oferta de revancha", () => {
  const s = fresh();
  const mine = { id: 7, k: 1, uid: 60 };
  s.bag.push(mine);
  s.active = { real: true, won: [[], [mine]], table: [] };
  finish(s);
  stock(s);
  const back = offer(s, [{ id: 2, k: 1, uid: 61 }])[0];
  assert.equal(back.id, 7);
  assert.equal(back.from, "you");
});
test("guardado v1 migra a v2 sin perder colección", () => {
  const old = {
    version: 1,
    next: 9,
    launcher: 1,
    bag: [{ id: 0, k: 0, uid: 1, safe: true }],
    active: {
      real: true,
      table: [
        { id: 0, uid: 1 },
        { id: 3, k: 0 },
      ],
      won: [[], []],
      turn: 0,
    },
  };
  const s = migrate(old);
  assert.equal(s.version, 2);
  assert.equal(s.rivals.lola.bag.length, 8);
  assert.ok(s.active.table[1].play && !s.active.table[0].play);
  assert.throws(() => migrate({ version: 9 }));
});
import { toss } from "./rules.js";
test("el volado decide quién abre", () => {
  assert.equal(
    toss(() => 0.2),
    0,
  );
  assert.equal(
    toss(() => 0.8),
    1,
  );
  assert.equal(round([1], [2], false, 1).turn, 1);
});
test("un tiro comprometido se repite idéntico desde la foto guardada", () => {
  const snap = (() => {
    const g = lab(6, [0, 1, 2, 0, 0, 1]);
    g.shoot(0, 0.2, 0.3, 0.8);
    for (let i = 0; i < 900; i++) g.advance();
    const p = g.pieces.map((b) => ({ p: b.translation(), q: b.rotation() }));
    g.w.free();
    return JSON.parse(JSON.stringify(p));
  })();
  const play = () => {
    const g = lab(6, [0, 1, 2, 0, 0, 1]);
    snap.forEach(({ p, q }, i) => {
      g.pieces[i].setTranslation(p, true);
      g.pieces[i].setRotation(q, true);
    });
    const h = g.hold(2, { x: 0.4, y: 12, z: 15 });
    h.setRotation({ x: 0.1, y: 0, z: 0, w: Math.sqrt(0.99) }, true);
    g.shoot(2, 0.4, 0.1, 0.9, 0.05, 0.6, h);
    for (let i = 0; i < 1200; i++) g.advance();
    const out = g.pieces.map((b) => [b.translation(), b.rotation()]);
    g.w.free();
    return JSON.stringify(out);
  };
  assert.equal(play(), play());
});
test("mentís no cambia inventario y la partida sobrevive recarga", () => {
  const s = fresh();
  s.active = round(s.bag.slice(1, 4), [{}, {}, {}]);
  let raw;
  const db = repository({ getItem: () => raw, setItem: (_, v) => (raw = v) });
  db.write(s);
  assert.deepEqual(db.read(), s);
  finish(s, true);
  assert.equal(s.bag.length, 8);
});
import { names, roll } from "./collection.js";
test("57 diseños únicos, el Yeti holográfico es excepcional", () => {
  assert.equal(new Set(names).size, 57);
  const sample = (a, v) => {
    let rolls = [a, 0.8, v];
    return roll(() => rolls.shift());
  };
  assert.equal(sample(0, 0.009).holo, false);
  assert.equal(sample(0, 0.007).holo, true);
  assert.equal(sample(0.5, 0.009).holo, true);
});
test("partida completa con Rapier y dos turnos, sin apilar ni duplicar", () => {
  const s = fresh(),
    m = (s.active = round(s.bag.slice(1, 4), [{}, {}, {}], true));
  const g = lab(6);
  let seed = 72;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 80 && g.pieces.length; i++) {
    const coords = g.pieces.map((d) => d.translation());
    const shot = g.shoot(0, ...(i ? cpu(coords, random) : [6, 0, 0.5]));
    let j = 0;
    for (; j < 1920; j++) {
      g.advance();
      if (j > 240 && still(shot) && g.pieces.every(still)) break;
    }
    assert.ok(j < 1920, "bloqueo " + i);
    g.w.removeRigidBody(shot);
    const ids = g.pieces.flatMap((d, k) => (normal(d) < 0 ? [k] : []));
    take(m, ids);
    for (const id of ids.reverse())
      g.w.removeRigidBody(g.pieces.splice(id, 1)[0]);
  }
  assert.equal(m.table.length, 0);
  assert.equal(m.won.flat().length, 6);
  finish(s);
  assert.ok(s.bag.length >= 5);
  g.w.free();
});

import { family, members, label, finish4 } from "./collection.js";
test("Gen I: tres familias de ocho, IDs antiguos intactos", () => {
  assert.deepEqual(
    [0, 4, 8, 12, 16, 20, 23].map(family),
    [0, 1, 2, 0, 1, 2, 2],
  );
  assert.equal(new Set([0, 1, 2].flatMap(members)).size, 24);
  assert.equal(names[0], "Yeti");
  assert.equal(names[11], "Cerbero");
});
test("repes, únicos y cuatro acabados", () => {
  const a = { id: 3, k: 0 },
    b = { id: 3, k: 0 },
    c = { id: 3, k: 2 },
    d = { id: 5, k: 1 };
  const bag = [a, b, c, d];
  assert.equal(label(bag, a), "repe");
  assert.equal(label(bag, c), "");
  assert.equal(label(bag, d), "unico");
  assert.deepEqual([a, { holo: true, k: 0 }, d, c].map(finish4), [0, 1, 2, 3]);
});

test("un sobre cada 24 horas salvo en prueba", () => {
  const s = fresh();
  assert.equal(pack(s, 1000).length, 3);
  assert.equal(pack(s, 2000).length, 0);
  assert.equal(pack(s, 2000, true).length, 3);
  assert.equal(pack(s, 2000 + 86400000).length, 3);
});

import { rivals, restack, line } from "./rivals.js";
test("tres rivales con estilo propio, mismo motor", () => {
  const table = [{ x: 0, y: 1, z: 0 }];
  // Memo misses most; Lola aims as well as Toño, but Toño hits hardest.
  assert.ok(rivals.memo.aim > rivals.lola.aim);
  assert.ok(rivals.lola.aim >= rivals.tono.aim);
  assert.ok(rivals.tono.power[0] > rivals.lola.power[1]);
  const hard = cpu(table, () => 0.99, rivals.tono)[2],
    soft = cpu(table, () => 0.99, rivals.memo)[2];
  assert.ok(hard > soft);
  for (const who in rivals)
    for (const e in rivals.lola.lines)
      for (const real of [false, true])
        for (const r of [0, 0.5, 0.99])
          assert.equal(typeof line(who, e, () => r, real), "string");
  // De a mentís nobody keeps anything: no line may claim otherwise.
  for (const r of [0, 0.5, 0.99])
    assert.doesNotMatch(
      line("lola", "capture", () => r),
      /colección/,
    );
  assert.equal(
    line("lola", "capture", () => 0.99, true),
    "¡Ándale! Pa' mi colección.",
  );
});
test("reapilar depende de la personalidad, no de una moneda", () => {
  assert.equal(restack("memo", [0, 3]), true);
  assert.equal(restack("tono", [3, 0]), false);
  assert.equal(restack("lola", [2, 1]), true);
  assert.equal(restack("lola", [1, 2]), false);
});
test("cada rival tiene su propia colección", () => {
  const s = fresh();
  stock(s, "tono");
  const mine = { id: 4, k: 2, uid: 70 };
  s.bag.push(mine);
  s.active = { real: true, rival: "tono", won: [[], [mine]], table: [] };
  finish(s);
  assert.ok(s.rivals.tono.bag.some((d) => d.from === "you"));
  assert.ok(!s.rivals.lola.bag.some((d) => d.from === "you"));
});

import { zone, tilt, force, tip, describe } from "./read.js";
import { factors, GLANCE } from "./physics.js";
test("la palabra del medio es justo lo que muerde completo", () => {
  for (let v = 0; v <= 1.5; v += 0.005) {
    const f = factors(v, v, v);
    assert.equal(zone(v) === "Borde", f.edge === 1, "palanca " + v);
    assert.equal(tilt(v) === "Medio canto", f.angle === 1, "canto " + v);
    if (v <= 1)
      assert.equal(force(v) !== "suave", f.force === 1, "fuerza " + v);
  }
});
test("sin volteo, el consejo nunca contradice la lectura", () => {
  const ideal = { edge: "Borde", angle: "Medio canto" };
  for (let lever = 0; lever <= 1.5; lever += 0.03)
    for (let t = 0.14; t <= 1.24; t += 0.03)
      for (let p = 0.24; p <= 1; p += 0.04) {
        const f = factors(lever, t, p);
        if (f.edge * f.angle * f.force >= 0.5) continue;
        const advice = tip(lever, t, p),
          line = describe({ lever, t, p, touched: true, flipped: 0 });
        if (/borde/.test(advice))
          assert.notEqual(zone(lever), ideal.edge, line);
        if (/canto/.test(advice)) assert.notEqual(tilt(t), ideal.angle, line);
        if (/fuerza/.test(advice)) assert.equal(force(p), "suave", line);
      }
});
test("sin volteo, la lectura dice qué cambiar", () => {
  assert.equal(tip(0.3, 0.75, 1), "pega más al borde");
  assert.equal(tip(1.2, 0.75, 1), "te pasaste del borde");
  assert.equal(tip(0.85, 0.2, 1), "dale más canto");
  assert.equal(tip(0.85, 1.2, 1), "menos canto");
  assert.equal(tip(0.85, 0.75, 0.3), "más fuerza");
  assert.equal(tip(0.85, 0.75, 0.7), "pégale al de hasta arriba");
  const mine = describe({
    who: "TÚ",
    lever: 0.85,
    t: 0.2,
    p: 0.8,
    touched: true,
    flipped: 0,
  });
  assert.match(mine, /Borde · Plano · fuerte · sin volteo: dale más canto/);
  const hers = describe({
    who: "LOLA",
    lever: 0.3,
    t: 0.75,
    p: 0.8,
    touched: true,
    flipped: 0,
  });
  assert.doesNotMatch(hers, /:/);
  assert.match(
    describe({
      lever: 1.3,
      t: 0.75,
      p: 0.8,
      touched: true,
      flipped: 1,
      rebound: true,
    }),
    /Muy pasado · Medio canto · fuerte · 1 volteado ¡de carambola!/,
  );
  // Fase 65: a hit never reads "Fuera"; a side swipe says so.
  for (const lever of [1.3, 2, 8.9, GLANCE])
    assert.notEqual(zone(lever), "Fuera");
  assert.equal(zone(GLANCE), "De lado");
  assert.equal(tip(GLANCE, 0.75, 0.7), "apunta al borde, no de lado");
  // Rocco's bank is read off the wall and says what it is worth.
  assert.equal(
    describe({
      who: "TÚ",
      lever: GLANCE,
      t: 0.75,
      p: 0.7,
      touched: true,
      flipped: 2,
      bank: true,
      plain: true,
    }),
    "TÚ · Rebote · Medio canto · medio · 2 volteados ¡valen doble!",
  );
  // Gallo: the charge a shot carried, gone off or wasted.
  assert.match(
    describe({ t: 0.75, p: 0.7, touched: false, charge: "perdida" }),
    /no tocó la torre · carga perdida$/,
  );
});

test("en partida la lectura describe el tiro pero nunca da el consejo", () => {
  for (const lever of [0.3, 0.85, 1.1, 1.3])
    for (const t of [0.2, 0.75, 1.1])
      for (const p of [0.3, 0.7, 0.9]) {
        const said = describe({
          who: "TÚ",
          lever,
          t,
          p,
          touched: true,
          flipped: 0,
          plain: true,
        });
        assert.equal(
          said,
          ["TÚ", zone(lever), tilt(t), force(p), "sin volteo"].join(" · "),
        );
      }
  assert.equal(
    describe({
      who: "LOLA",
      t: 1,
      p: 1,
      touched: true,
      flipped: 2,
      plain: true,
    }),
    "LOLA · De canto · fuerte · 2 volteados",
  );
});

test("una partida guardada recibe a Chuy sin tocar a los demás", async () => {
  const { fresh } = await import("./collection.js");
  const s = fresh(() => 0.4);
  delete s.rivals.chuy;
  const lola = JSON.stringify(s.rivals.lola);
  const m = migrate(JSON.parse(JSON.stringify(s)), () => 0.4);
  assert.equal(m.rivals.chuy.bag.length, 8);
  assert.equal(JSON.stringify(m.rivals.lola), lola);
});

test("Gen II y Canal 99: siete familias de ocho (Canal 99 con su despedida) y los de Gen I no se mueven", async () => {
  const { roster, family, members, names, families } =
    await import("./collection.js");
  assert.equal(names.length, 57);
  assert.equal(families.length, 7);
  const all = roster.flat().sort((a, b) => a - b);
  assert.deepEqual(all, [...Array(57).keys()]);
  for (let f = 0; f < 6; f++) assert.equal(members(f).length, 8);
  // Canal 99: the eight prizes and the farewell piece.
  assert.equal(members(6).length, 9);
  for (let id = 48; id < 57; id++) assert.equal(family(id), 6);
  // The old formula, frozen: a saved Gen I tazo stays on its page.
  for (let id = 0; id < 24; id++) assert.equal(family(id), (id % 12) >> 2);
  for (let id = 24; id < 48; id++)
    assert.equal(family(id), 3 + ((id - 24) >> 3));
  assert.equal(new Set(names).size, 57);
  // Printed on the art itself; Gen I keeps the plain Medusa.
  assert.ok(names.includes("Medusa") && names.includes("Medusa Abisal"));
});

test("cada tazo recuerda de dónde salió", async () => {
  const { fresh, pack, finish, provenance } = await import("./collection.js");
  const s = fresh(() => 0.4);
  assert.equal(provenance(s.bag[0], rivals), "De los primeros cinco");
  const [card] = pack(s, Date.UTC(2026, 11, 24, 18), true);
  assert.match(provenance(card, rivals), /^Salió en un sobre · 24 dic/);
  // A tazo Lola had taken from you comes back as recovered.
  s.active = {
    real: true,
    rival: "lola",
    won: [
      [
        { id: 3, k: 0, rid: 1, from: "you" },
        { id: 5, k: 1, rid: 2 },
      ],
      [],
    ],
    table: [],
  };
  s.rivals.lola.bag.push(...s.active.won[0]);
  const r = finish(s, false, Date.UTC(2026, 11, 24, 18));
  assert.match(provenance(r.gained[0], rivals), /^Se lo recuperaste a Lola/);
  assert.match(
    provenance(r.gained[1], rivals),
    /^Se lo ganaste a Lola · 24 dic/,
  );
  assert.equal(provenance({ id: 1, k: 0 }, rivals), "De tu colección");
});

test("desde el inicio hay qué arriesgar de a devis", async () => {
  const { fresh, risk } = await import("./collection.js");
  const s = fresh(() => 0.4);
  const risky = s.bag.filter((d) => risk(s, d));
  assert.equal(risky.length, 3);
  // Repes of starters: losing one never empties a page of the album.
  for (const d of risky) assert.ok(s.bag.some((o) => o !== d && o.id === d.id));
  assert.equal(new Set(s.bag.map((d) => d.uid)).size, s.bag.length);
  assert.ok(s.next > Math.max(...s.bag.map((d) => d.uid)));
});

test("si nadie voltea, se juntan; el último solo regresa a su dueño", async () => {
  const { regroup, stranded, DRY } = await import("./rules.js");
  const m = round([{ uid: 1 }, { uid: 2 }], [{ rid: 1 }, { rid: 2 }]);
  for (let i = 0; i < DRY - 1; i++) take(m, []);
  assert.ok(!regroup(m));
  take(m, []);
  assert.ok(regroup(m));
  take(m, [0]);
  assert.equal(m.dry, 0);
  m.table = [m.table[0]];
  for (let i = 0; i < DRY; i++) take(m, []);
  assert.ok(!stranded(m) && !regroup(m));
  take(m, []);
  assert.ok(stranded(m));
});

test("el sobre vacía sus tazos al piso y un toque los voltea", async () => {
  const { tumble, normal, ready } = await import("./physics.js");
  await ready;
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let flipped = 0,
    hops = 0;
  for (let g = 0; g < 12; g++) {
    const world = tumble([0, 1, 2], 2.9, 2.9, rand);
    for (let i = 0; i < 240 * 5; i++) world.step();
    for (const b of world.pieces) {
      const q = b.translation();
      assert.ok(Math.abs(q.x) < 3 && Math.abs(q.z) < 3 && q.y < 1, "dentro");
    }
    for (const b of world.pieces) {
      if (Math.abs(normal(b)) < 0.8) continue;
      const before = Math.sign(normal(b));
      world.hop(b);
      for (let i = 0; i < 240 * 3; i++) world.step();
      hops++;
      if (Math.sign(normal(b)) !== before) flipped++;
    }
    world.w.free();
  }
  assert.ok(flipped / hops >= 0.8, flipped + "/" + hops);
});

test("lo que sale del círculo regresa adentro, sin encimarse", async () => {
  await ready;
  const g = lab(3, [0, 0, 0]);
  g.pieces[0].setTranslation({ x: 5, y: 0.1, z: 0 }, true);
  g.pieces[1].setTranslation({ x: 0, y: 0.1, z: 0 }, true);
  g.pieces[2].setTranslation({ x: 0, y: 0.1, z: 2.2 }, true);
  assert.equal(g.corral(), 1);
  const at = g.pieces.map((d) => d.translation());
  assert.ok(Math.hypot(at[0].x, at[0].z) <= RING);
  for (const o of [at[1], at[2]])
    assert.ok(Math.hypot(at[0].x - o.x, at[0].z - o.z) > 1.9);
  assert.equal(g.corral(), 0);
  g.w.free();
});
import { platform } from "./install.js";
test("instalar: diálogo nativo, pasos en iPhone/iPad, nada si ya es app", () => {
  const iphone =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
  const ipad =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";
  const android =
    "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
  assert.equal(
    platform({ ua: iphone, touch: 5, standalone: false, prompt: false }),
    "ios",
  );
  assert.equal(
    platform({ ua: ipad, touch: 5, standalone: false, prompt: false }),
    "ios",
  );
  assert.equal(
    platform({ ua: ipad, touch: 0, standalone: false, prompt: false }),
    null,
  );
  assert.equal(
    platform({ ua: android, touch: 5, standalone: false, prompt: false }),
    null,
  );
  assert.equal(
    platform({ ua: android, touch: 5, standalone: false, prompt: true }),
    "prompt",
  );
  assert.equal(
    platform({ ua: iphone, touch: 5, standalone: true, prompt: false }),
    "app",
  );
  assert.equal(
    platform({ ua: android, touch: 5, standalone: true, prompt: true }),
    "app",
  );
});
import { reach } from "./gesture.js";
test("cualquier deslizamiento natural cae en la torre; lo lejano sigue al alcance", () => {
  for (const H of [568, 664, 844, 932]) {
    const at = (dy) => H * 0.69 - reach(dy, H),
      tower = H * 0.45,
      radius = H * 0.075;
    // 0.15–0.33 H is what a thumb does without thinking.
    for (let dy = 0.15 * H; dy <= 0.33 * H; dy += 4)
      assert.ok(Math.abs(at(dy) - tower) <= radius, `H=${H} dy=${dy}`);
    // Monotonic: longer always goes farther.
    for (let dy = 0; dy < 0.6 * H; dy += 2)
      assert.ok(reach(dy + 2, H) > reach(dy, H));
    // The far edge of the framed table is still reachable by the thumb.
    assert.ok(at(0.6 * H) <= H * 0.23, `H=${H} lejos`);
  }
});

// ——— Canal 99 ———
import * as tv from "./canal.js";
import { edge } from "./finishes.js";
const freshState = async () =>
  (await import("./collection.js")).fresh(() => 0.4);
// A match on the given show, as the game builds it.
const onAir = (ep, seed = 7) => {
  const t = { id: 1, seed, eps: [ep], at: 0, rematch: true };
  return tv.episode(t);
};
// Resolves a shot the way game.js does: take() first, then the canal.
const shoot = (m, n) => {
  const who = m.turn;
  take(m, [...Array(Math.min(n, m.table.length)).keys()]);
  const next = tv.resolve(m, who, n);
  if (next === "refill") m.table = tv.refill(m);
  return next;
};

test("Canal 99: sus tazos nunca salen en sobres ni en la bolsa de un rival", async () => {
  const { roll, rollAs, pack, stock, fresh, exclusive, PACKED } =
    await import("./collection.js");
  let x = 0;
  const sweep = () => (x = (x + 0.6180339887) % 1);
  for (let i = 0; i < 4000; i++) {
    assert.ok(!exclusive(roll(sweep).id));
    assert.ok(rollAs(0, true, sweep).id < PACKED);
  }
  // The very top of the range still lands on a packable tazo.
  assert.equal(roll(() => 0.999999).id, PACKED - 1);
  const s = fresh(sweep);
  for (let i = 0; i < 300; i++) pack(s, 0, true);
  for (const who in s.rivals) stock(s, who, sweep);
  assert.ok(s.bag.every((d) => !exclusive(d.id)));
  assert.ok(
    Object.values(s.rivals).every((r) => r.bag.every((d) => !exclusive(d.id))),
  );
  assert.ok(fresh().bag.every((d) => !exclusive(d.id)));
});

test("Canal 99: el lenticular cambia de toma con la inclinación real del tazo", () => {
  const about = (axis, deg) => {
    const h = (deg * Math.PI) / 360;
    return { x: 0, y: 0, z: 0, [axis]: Math.sin(h), w: Math.cos(h) };
  };
  // Flat, however it is turned: take A.
  assert.equal(tv.lens({ x: 0, y: 0, z: 0, w: 1 }), 0);
  assert.equal(tv.lens(about("y", 70)), 0);
  assert.equal(tv.lens(about("x", 3)), 0);
  // A little tilt starts the stripes; on its edge it is all take B.
  const some = tv.lens(about("z", 10));
  assert.ok(some > 0 && some < 1, "a medio cambio: " + some);
  for (const axis of ["x", "z"]) {
    assert.equal(tv.lens(about(axis, 30)), 1);
    assert.equal(tv.lens(about(axis, -30)), 1);
    assert.equal(tv.lens(about(axis, 90)), 1);
  }
  // It only grows with the tilt.
  let last = 0;
  for (let deg = 0; deg <= 40; deg += 2) {
    const k = tv.lens(about("x", deg));
    assert.ok(k >= last);
    last = k;
  }
});

test("Canal 99: la programación fija pila y volado", () => {
  const a = onAir("pancho", 99),
    b = onAir("pancho", 99);
  assert.deepEqual(a.table, b.table);
  assert.equal(a.turn, b.turn);
  assert.equal(a.table.length, tv.shows.pancho.discs);
  // Borrowed: nothing on the table belongs to anyone.
  assert.ok(a.table.every((d) => d.play && !d.uid && !d.rid && d.id < 48));
  assert.notDeepEqual(onAir("pancho", 100).table, a.table);
  // Tito always lets you open.
  for (let seed = 0; seed < 20; seed++)
    assert.equal(onAir("tito", seed).turn, 0);
  // The seeded stream picks up where it left off after a save.
  const box = { s: 5 },
    first = [tv.draw(box), tv.draw(box)],
    saved = JSON.parse(JSON.stringify(box));
  assert.equal(tv.draw(saved), tv.draw({ ...box }));
  assert.ok(first.every((v) => v >= 0 && v < 1));
});

test("Canal 99: seis tiros por lado, alternados, y gana quien volteó más", () => {
  const m = onAir("pancho");
  m.turn = 0;
  const thrown = [0, 0];
  const go = (n) => {
    thrown[m.turn]++;
    return shoot(m, n);
  };
  // You flip one and repeat: the repeat is free, your turn is still one.
  assert.equal(go(1), "go");
  assert.equal(m.turn, 0);
  // The HUD says which free shot it is: EXTRA 1/2.
  assert.deepEqual(tv.turnOf(m), { n: 1, free: true, extra: 1 });
  assert.deepEqual(m.canal.shots, [1, 0]);
  // A miss passes the turn; the free shot spent nothing.
  assert.equal(go(0), "go");
  assert.equal(m.turn, 1);
  assert.deepEqual(m.canal.shots, [1, 0]);
  assert.deepEqual(tv.turnOf(m), { n: 1, free: false, extra: 0 });
  // Misses from here on: strictly one turn each, six a side.
  let next = "go";
  while (next === "go") {
    const who = m.turn;
    next = go(0);
    if (next === "go") assert.equal(m.turn, 1 - who, "alternados");
  }
  assert.equal(next, "end");
  assert.deepEqual(m.canal.shots, [tv.SIDE, tv.SIDE]);
  assert.deepEqual(thrown, [tv.SIDE + 1, tv.SIDE]);
  assert.equal(m.canal.winner, 0);
  assert.equal(m.canal.early, null, "se jugó completo");
  // Clearing the table ends it before the limit.
  const n = onAir("pancho");
  n.turn = 1;
  assert.equal(shoot(n, n.table.length), "end");
  assert.equal(n.canal.winner, 1);
});

test("Canal 99: la racha llega a tres tiros, no gasta tus turnos ni se come los del rival", () => {
  const m = onAir("mandibula");
  m.turn = 1;
  // Three flips in a row: the third passes the turn anyway.
  assert.equal(shoot(m, 1), "go");
  assert.equal(m.turn, 1);
  assert.equal(tv.turnOf(m).extra, 1);
  assert.equal(shoot(m, 1), "go");
  assert.equal(m.turn, 1);
  // The HUD counts the streak: the last free shot is EXTRA 2/2.
  assert.deepEqual(tv.turnOf(m), { n: 1, free: true, extra: tv.RUN - 1 });
  assert.equal(shoot(m, 1), "go");
  assert.equal(m.turn, 0);
  assert.ok(m.canal.capped);
  // The streak cost the rival one turn, and you still have all six.
  assert.deepEqual(m.canal.shots, [0, 1]);
  assert.equal(tv.left(m, 0), tv.SIDE);
  // Your own streak starts at one.
  assert.equal(shoot(m, 1), "go");
  assert.equal(m.turn, 0);
  assert.ok(!m.canal.capped);
  // A miss ends a streak; the next one counts from scratch.
  assert.equal(shoot(m, 0), "go");
  assert.deepEqual(m.canal.shots, [1, 1]);
  m.won = [[], []];
  m.table = onAir("mandibula").table;
  assert.equal(shoot(m, 1), "go");
  assert.equal(shoot(m, 1), "go");
  assert.equal(m.turn, 1);
  // A flip on your very last turn still earns its free shots.
  const last = onAir("pancho");
  last.turn = 0;
  last.canal.shots = [tv.SIDE - 1, tv.SIDE - 1];
  assert.equal(shoot(last, 1), "go");
  assert.equal(last.turn, 0);
  assert.equal(tv.left(last, 0), 0);
  assert.equal(shoot(last, 1), "go");
  assert.equal(shoot(last, 1), "go", "la racha topa: el rival tira su último");
  assert.equal(last.turn, 1);
  assert.deepEqual(last.canal.shots, [tv.SIDE, tv.SIDE - 1]);
  // Charging (Ultra Gallo Z) also hands the turn over and ends the streak.
  const g = onAir("gallo");
  g.turn = 0;
  shoot(g, 1);
  shoot(g, 0);
  tv.charge(g);
  assert.equal(g.turn, 0);
  assert.equal(shoot(g, 1), "go");
  assert.equal(g.turn, 0);
  assert.ok(!g.canal.capped, "la racha empezó de nuevo");
});

test("Canal 99: una partida guardada con los doce tiros compartidos sigue", () => {
  const m = onAir("pancho");
  m.first = 1;
  m.canal.shots = 7;
  delete m.canal.free;
  // Seven shared shots, the rival opened: four of its turns, three of yours.
  assert.deepEqual(tv.spent(m), [3, 4]);
  m.turn = 0;
  assert.equal(shoot(m, 0), "go");
  assert.deepEqual(m.canal.shots, [4, 4]);
});

test("Canal 99: el partido se cierra en cuanto ya no alcanza", () => {
  const ahead = (ep, mine, table) => {
    const m = onAir(ep);
    m.won = [Array(mine).fill({ id: 1 }), []];
    m.table = m.table.slice(0, table);
    m.turn = 1;
    return m;
  };
  // 5–0 with three on the table: even flipping them all, Pancho is short.
  let m = ahead("pancho", 5, 3);
  assert.equal(shoot(m, 0), "end");
  assert.equal(m.canal.winner, 0);
  assert.equal(m.canal.early, 0);
  assert.ok(tv.left(m, 0) > 0, "te quedaban tiros");
  // 3–0 with three: a tie is still possible, so it goes on.
  m = ahead("pancho", 3, 3);
  assert.equal(shoot(m, 0), "go");
  assert.equal(tv.settled(m), null);
  // Rocco: every flip might be a double.
  m = ahead("rocco", 5, 3);
  assert.equal(tv.reach(m, 1), 6);
  assert.equal(shoot(m, 0), "go");
  // Profesor: the copies still to come count.
  m = ahead("profesor", 5, 3);
  assert.equal(tv.reach(m, 1), 6);
  assert.equal(shoot(m, 0), "go");
  m = ahead("profesor", 5, 3);
  m.canal.copies = 3;
  assert.equal(shoot(m, 0), "end");
  // Mandíbula: shielded tazos still count as flippable.
  m = ahead("mandibula", 9, 7);
  assert.ok(m.table.some((d) => d.shield));
  assert.equal(tv.reach(m, 1), 7);
  // Vicky can take a shot back, flips and all: nothing closes under her.
  m = ahead("chicas", 6, 2);
  m.canal.turns = 2;
  assert.equal(tv.girl(m), 1);
  assert.equal(tv.settled(m), null);
  m.canal.turns = 0;
  assert.equal(tv.settled(m), 0);
  // Out of turns: one tazo behind is already too many.
  m = onAir("pancho");
  m.canal.shots = [tv.SIDE - 1, tv.SIDE - 1];
  m.won = [[{ id: 1 }], []];
  m.turn = 1;
  assert.equal(shoot(m, 0), "end");
  assert.equal(m.canal.winner, 0);
  assert.equal(tv.left(m, 0), 1);
  // And the other way: ¡ya no te alcanzan!
  m = onAir("pancho");
  m.canal.shots = [tv.SIDE - 1, tv.SIDE - 1];
  m.won = [[], [{ id: 1 }, { id: 2 }]];
  m.turn = 0;
  assert.equal(shoot(m, 0), "end");
  assert.equal(m.canal.winner, 1);
  assert.equal(m.canal.early, 1);
  // On a free shot you can still throw, even with no turns left.
  m = onAir("pancho");
  m.canal.shots = [tv.SIDE, tv.SIDE - 1];
  m.canal.free = true;
  m.turn = 0;
  assert.equal(tv.reach(m, 0), m.table.length);
  // A tiebreak is never cut short.
  m.canal.duel = { got: [3, null] };
  assert.equal(tv.settled(m), null);
});

test("Canal 99: el empate se rompe con un tiro por lado sobre pilas idénticas", () => {
  const m = onAir("pancho");
  m.turn = 0;
  while (!m.canal.duel) shoot(m, 0);
  assert.equal(m.turn, 0);
  const pile = JSON.stringify(m.table);
  // A pair that ties again: another pair, you first, same pile.
  assert.equal(shoot(m, 1), "refill");
  assert.equal(m.turn, 1);
  assert.equal(JSON.stringify(m.table), pile);
  assert.equal(shoot(m, 1), "refill");
  assert.deepEqual(m.canal.duel.got, [null, null]);
  assert.equal(m.turn, 0);
  // Even a capture does not earn a second shot in the tiebreak.
  assert.equal(shoot(m, 0), "refill");
  assert.equal(m.turn, 1);
  assert.equal(shoot(m, 2), "end");
  assert.equal(m.canal.winner, 1);
  assert.equal(m.canal.duel, null);
  // The results tell the tiebreak apart: 0–0, then 1–3 in the tiebreak.
  assert.deepEqual(tv.tally(m), { score: [0, 0], tb: [1, 3], mangas: false });
  // Without one, the score is the match's, Rocco's doubles in.
  const r = onAir("rocco", 6);
  r.turn = 0;
  tv.bank(r);
  take(r, [0, 1]);
  tv.resolve(r, 0, 2);
  assert.deepEqual(tv.tally(r), { score: [4, 0], tb: null, mangas: false });
});

test("Canal 99: Tito juega al mejor de tres mangas de tres tiros, sin repetir", () => {
  const m = onAir("tito");
  // Strictly one and one; returns how the manga ended.
  const manga = (mine, his) => {
    const next = [0, 0];
    for (;;) {
      const who = m.turn,
        r = shoot(m, (who ? his : mine)[next[who]++]);
      if (r !== "go") return r;
      assert.equal(m.turn, 1 - who);
    }
  };
  // Manga 1: you win 2–1, even though Tito flips and would repeat elsewhere.
  assert.equal(manga([1, 1, 0], [1, 0, 0]), "refill");
  assert.deepEqual(m.canal.tito.mangas, [1, 0]);
  assert.equal(m.canal.tito.manga, 1);
  assert.equal(m.turn, 0);
  // Manga 2 to Tito: 1–1, so the third is played. Your last shot never
  // comes: one behind with none left, the manga is already his.
  m.table = tv.refill(m);
  assert.equal(manga([0, 0, 0], [0, 1, 0]), "refill");
  assert.equal(m.canal.early, 1);
  assert.deepEqual(m.canal.tito.mangas, [1, 1]);
  // Level going into the last one: a volado decides who opens.
  assert.ok([0, 1].includes(m.turn));
  // 2–0 ends it: there is no third manga.
  const w = onAir("tito");
  w.canal.tito = { manga: 1, shots: [2, 2], pts: [1, 0], mangas: [1, 0] };
  w.turn = 0;
  assert.equal(shoot(w, 0), "go");
  assert.equal(shoot(w, 0), "end");
  assert.equal(w.canal.winner, 0);
  assert.deepEqual(w.canal.tito.mangas, [2, 0]);
  const l = onAir("tito");
  l.canal.tito = { manga: 1, shots: [2, 2], pts: [0, 1], mangas: [0, 1] };
  l.turn = 0;
  shoot(l, 0);
  assert.equal(shoot(l, 0), "end");
  assert.equal(l.canal.winner, 1);
  // The third manga decides at 1–1.
  const n = onAir("tito");
  n.canal.tito = { manga: 2, shots: [0, 0], pts: [0, 0], mangas: [1, 1] };
  n.turn = 0;
  const end = (() => {
    for (let i = 0; i < 6; i++) {
      const r = shoot(n, n.turn ? 0 : 1);
      if (r !== "go") return r;
    }
  })();
  assert.equal(end, "end");
  assert.equal(n.canal.winner, 0);
  assert.deepEqual(n.canal.tito.mangas, [2, 1]);
  // An emptied pile is replaced mid-manga.
  const e = onAir("tito");
  assert.equal(shoot(e, e.table.length), "refill");
});

test("Canal 99: una manga de Tito se cierra cuando ya no alcanza", () => {
  // Tito opened this manga and used his three; you lead 2–0 with one left.
  const m = onAir("tito");
  m.canal.tito = { manga: 1, shots: [2, 2], pts: [2, 0], mangas: [1, 0] };
  m.turn = 1;
  assert.equal(shoot(m, 0), "end");
  assert.equal(m.canal.early, 0);
  assert.deepEqual(m.canal.tito.mangas, [2, 0]);
  assert.equal(m.canal.winner, 0);
  // With a shot left, a refilled pile could still turn it around.
  const n = onAir("tito");
  n.canal.tito = { manga: 0, shots: [1, 2], pts: [3, 0], mangas: [0, 0] };
  n.turn = 0;
  assert.equal(shoot(n, 0), "go");
  assert.equal(tv.reach(n, 1), tv.shows.tito.discs);
  // A manga closed early goes on to the next one.
  const o = onAir("tito");
  o.canal.tito = { manga: 0, shots: [2, 2], pts: [0, 3], mangas: [0, 0] };
  o.turn = 0;
  assert.equal(shoot(o, 0), "refill");
  assert.equal(o.canal.early, 1);
  assert.deepEqual(o.canal.tito.mangas, [0, 1]);
  assert.equal(o.canal.tito.manga, 1);
});

test("Canal 99: detrás de manga, abre el que va abajo", () => {
  const m = onAir("tito");
  m.canal.tito = { manga: 1, shots: [2, 3], pts: [0, 1], mangas: [1, 0] };
  m.turn = 0;
  assert.equal(shoot(m, 0), "refill");
  assert.deepEqual(m.canal.tito.mangas, [1, 1]);
  m.canal.tito = { manga: 1, shots: [2, 3], pts: [0, 1], mangas: [0, 0] };
  m.turn = 0;
  shoot(m, 0);
  assert.equal(m.turn, 0, "vas abajo 0–1: abres tú");
  // A tied manga goes to the tiebreak before anyone scores it.
  m.canal.tito = { manga: 0, shots: [2, 3], pts: [0, 1], mangas: [0, 0] };
  m.turn = 0;
  assert.equal(shoot(m, 1), "refill");
  assert.ok(m.canal.duel);
  assert.deepEqual(m.canal.tito.mangas, [0, 0]);
});

// Fase 69: Tito's show is the review of your Saturday.
const saturday = (seed, eps) => ({ id: 3, seed, eps, at: eps.length - 1 });
test("Canal 99: el repaso de Tito sale de la semilla y de los programas que jugaste", () => {
  const eps = ["pancho", "chicas", "rocco", "gallo", "tito"];
  const seen = new Set();
  for (let seed = 1; seed < 300; seed++) {
    const p = tv.plan(saturday(seed, eps));
    // Manga 1 from the morning shows you played, manga 2 from the second
    // block, and the last one always Fin de transmisión.
    assert.equal(p.length, tv.MANGAS);
    assert.ok(["pancho", "chicas"].includes(p[0]), p.join());
    assert.ok(["rocco", "gallo"].includes(p[1]), p.join());
    assert.equal(p[2], tv.FIN);
    // The same seed always draws the same review.
    assert.deepEqual(tv.plan(saturday(seed, eps)), p);
    seen.add(p.join());
  }
  assert.equal(seen.size, 4, "salen las cuatro combinaciones");
  // Profesor is never a manga: with him on the air, the other show of his
  // block is (every schedule airs two of four).
  for (let seed = 1; seed < 100; seed++)
    assert.equal(
      tv.plan(
        saturday(seed, ["mugre", "chicas", "profesor", "gallo", "tito"]),
      )[1],
      "gallo",
    );
  // Every real schedule has a rule for both mangas, from what it aired.
  for (let seed = 1; seed < 400; seed++) {
    const lineup = tv.lineup({ tours: seed % 3 }, seed),
      p = tv.plan(saturday(seed, lineup));
    assert.ok(lineup.includes(p[0]) && lineup.includes(p[1]), lineup + " " + p);
    assert.ok(p.slice(0, 2).every((ep) => tv.repaso[ep] && ep !== "profesor"));
  }
  // The episode carries it; a revancha carries its own (fase 71).
  const t = saturday(41, eps),
    m = tv.episode(t);
  assert.deepEqual(m.canal.tito.plan, tv.plan(t));
  assert.deepEqual(
    tv.episode({ ...t, again: t.at }).canal.tito.plan,
    tv.plan({ ...t, again: t.at }),
  );
  assert.equal(tv.rule(m), m.canal.tito.plan[0]);
  m.canal.tito.manga = 2;
  assert.equal(tv.rule(m), tv.FIN);
  // Other shows keep their own rule.
  assert.equal(tv.rule(onAir("rocco")), "rocco");
});

// Fase 71: losing to Tito and taking the revancha draws a new review.
test("Canal 99: la revancha de Tito sortea un repaso nuevo", () => {
  const eps = ["pancho", "chicas", "rocco", "gallo", "tito"];
  const seen = new Set();
  for (let seed = 1; seed < 300; seed++) {
    const t = saturday(seed, eps),
      first = tv.plan(t),
      rerun = tv.plan({ ...t, again: t.at });
    // Both blocks aired two shows of the review: the revancha plays the
    // other one in each, and Fin de transmisión still closes.
    assert.notEqual(rerun[0], first[0]);
    assert.notEqual(rerun[1], first[1]);
    assert.ok(["pancho", "chicas"].includes(rerun[0]), rerun.join());
    assert.ok(["rocco", "gallo"].includes(rerun[1]), rerun.join());
    assert.equal(rerun[2], tv.FIN);
    // Seeded: the same revancha every time.
    assert.deepEqual(tv.plan({ ...t, again: t.at }), rerun);
    // A revancha spent on an earlier show does not change Tito's.
    assert.deepEqual(tv.plan({ ...t, again: 1 }), first);
    seen.add(rerun.join());
  }
  assert.equal(seen.size, 4);
  // With Profesor on the air his block has one show for the review: the
  // revancha repeats it; the morning still changes.
  for (let seed = 1; seed < 100; seed++) {
    const t = saturday(seed, ["mugre", "chicas", "profesor", "gallo", "tito"]),
      rerun = tv.plan({ ...t, again: t.at });
    assert.equal(rerun[1], "gallo");
    assert.notEqual(rerun[0], tv.plan(t)[0]);
  }
  // Every real schedule: new mangas when the pool allows, never Profesor
  // nor a show that did not air, Fin de transmisión last.
  for (let seed = 1; seed < 400; seed++) {
    const lineup = tv.lineup({ tours: seed % 3 }, seed),
      t = saturday(seed, lineup),
      first = tv.plan(t),
      rerun = tv.plan({ ...t, again: t.at });
    tv.GROUPS.forEach((group, i) => {
      const pool = group.filter((ep) => tv.repaso[ep] && lineup.includes(ep));
      assert.ok(pool.includes(rerun[i]), lineup + " " + rerun);
      if (pool.length > 1) assert.notEqual(rerun[i], first[i]);
    });
    assert.equal(rerun[2], tv.FIN);
  }
  // A Tito alone draws from the whole block and still avoids the first.
  const alone = { id: 1, seed: 9, eps: ["tito"], at: 0 },
    p = tv.plan(alone),
    q = tv.plan({ ...alone, again: 0 });
  assert.notEqual(q[0], p[0]);
  assert.notEqual(q[1], p[1]);
  assert.notEqual(q[1], "profesor");
  // The revancha's match carries it, and it survives a save round trip:
  // a reload mid-revancha never draws again.
  const t = { ...saturday(41, eps), again: 4 },
    m = tv.episode(t),
    s = JSON.parse(
      JSON.stringify({ canal: { tour: t, parked: null }, active: m }),
    );
  assert.deepEqual(m.canal.tito.plan, tv.plan(t));
  assert.equal(tv.upgrade(s), false);
  assert.deepEqual(s.active.canal.tito.plan, tv.plan(t));
  assert.equal(tv.rule(s.active), tv.plan(t)[0]);
});

test("Canal 99: una revancha de Tito guardada antes de la fase 71 sigue igual", () => {
  const eps = ["mugre", "chicas", "mandibula", "rocco", "tito"],
    t = { ...saturday(77, eps), again: 4 },
    first = tv.plan({ ...t, again: undefined }),
    // As fase 69 saved it: the revancha replayed the first review.
    m = tv.episode(t);
  m.canal.tito.plan = first.slice();
  Object.assign(m.canal.tito, { manga: 1, pts: [1, 0], mangas: [1, 0] });
  const s = JSON.parse(
    JSON.stringify({ canal: { tour: t, parked: m }, active: null }),
  );
  // Nothing to migrate: the match in progress keeps its rules.
  assert.equal(tv.upgrade(s), false);
  assert.deepEqual(s.canal.parked.canal.tito.plan, first);
  assert.equal(tv.rule(s.canal.parked), first[1]);
  // A revancha saved before fase 69 (no review at all) gets the new one.
  delete s.canal.parked.canal.tito.plan;
  assert.equal(tv.upgrade(s), true);
  assert.deepEqual(s.canal.parked.canal.tito.plan, tv.plan(t));
  assert.notDeepEqual(tv.plan(t).slice(0, 2), first.slice(0, 2));
});

// Fase 73: the revancha (Tito's above all) is a new match: its own pile and
// its own host draws, from a seed of its own, fixed and kept in the match.
test("Canal 99: la revancha trae pila y azar del anfitrión nuevos", () => {
  const eps = ["pancho", "chicas", "rocco", "gallo", "tito"],
    head = (m, n = 12) => Array.from({ length: n }, () => tv.draw(m.canal.box));
  let pileDiff = 0;
  for (let seed = 1; seed < 200; seed++) {
    const t = saturday(seed, eps),
      first = tv.episode(t),
      rerun = tv.episode({ ...t, again: t.at });
    // The first try is exactly what it always was (pre-fase-73 formula).
    const old = (t.seed + 7919 * (t.at + 1)) | 0;
    assert.equal(first.canal.seed, old);
    assert.equal(tv.seedOf(t), old);
    assert.deepEqual(
      first.table,
      tv.dress("tito", old, first.canal.tito.plan[0]),
    );
    assert.deepEqual(first.canal.box, {
      s: ((old ^ 0x5bd1e995) + 0x6d2b79f5) | 0,
    });
    // The revancha: another seed, another host stream, same size of pile.
    assert.notEqual(rerun.canal.seed, first.canal.seed);
    assert.notDeepEqual(head(rerun), head(first));
    assert.equal(rerun.table.length, first.table.length);
    if (
      JSON.stringify(rerun.table.map((d) => [d.id, d.k])) !==
      JSON.stringify(first.table.map((d) => [d.id, d.k]))
    )
      pileDiff++;
    // Same schedule, same revancha: pile, plan and stream.
    const twice = tv.episode({ ...t, again: t.at });
    assert.deepEqual(twice.table, rerun.table);
    assert.deepEqual(twice.canal.tito.plan, rerun.canal.tito.plan);
    assert.deepEqual(head(twice), head(tv.episode({ ...t, again: t.at })));
    // A revancha spent on an earlier show leaves Tito's first try alone.
    assert.deepEqual(tv.episode({ ...t, again: 1 }).table, first.table);
    assert.equal(tv.episode({ ...t, again: 1 }).canal.seed, old);
    // Tito: same difficulty, only the dice change.
    assert.equal(rerun.turn, 0);
    assert.equal(tv.host(rerun).aim, tv.host(first).aim);
    assert.deepEqual(tv.host(rerun).launcher, tv.host(first).launcher);
  }
  assert.equal(pileDiff, 199, "cada revancha trae otra pila");
  // Every show shares the path: Pancho's revancha is new too.
  const p = { id: 1, seed: 5, eps: ["pancho", "mugre", "tito"], at: 0 };
  assert.notDeepEqual(
    tv.episode({ ...p, again: 0 }).table,
    tv.episode(p).table,
  );
  // A refill (a new manga, a tiebreak) rebuilds the revancha's pile, not
  // the first try's.
  const t = { ...saturday(41, eps), again: 4 },
    m = tv.episode(t);
  assert.deepEqual(tv.refill(m), m.table);
});

test("Canal 99: recargar a media revancha no vuelve a sortear", () => {
  const eps = ["mugre", "chicas", "mandibula", "rocco", "tito"],
    t = { ...saturday(58, eps), again: 4 },
    m = tv.episode(t);
  // Halfway: a few host draws spent, manga 2 on the table.
  for (let k = 0; k < 5; k++) tv.draw(m.canal.box);
  Object.assign(m.canal.tito, { manga: 1, pts: [0, 1], mangas: [1, 0] });
  for (const where of ["active", "parked"]) {
    const s = JSON.parse(
        JSON.stringify({
          canal: { tour: t, parked: where === "parked" ? m : null },
          active: where === "active" ? m : null,
        }),
      ),
      back = s[where] ?? s.canal.parked;
    assert.equal(tv.upgrade(s), false);
    assert.equal(back.canal.seed, m.canal.seed);
    assert.deepEqual(back.canal.box, m.canal.box);
    assert.deepEqual(tv.refill(back), tv.refill(m));
    assert.equal(tv.draw(back.canal.box), tv.draw({ ...m.canal.box }));
  }
});

test("Canal 99: una revancha guardada en las fases 69–72 sigue con su pila", () => {
  const eps = ["pancho", "mugre", "rocco", "gallo", "tito"],
    t = { ...saturday(90, eps), again: 4 },
    // As fases 69–72 saved it: the first try's seed and stream.
    old = (t.seed + 7919 * (t.at + 1)) | 0,
    m = tv.episode(t);
  m.canal.seed = old;
  m.canal.box = { s: 12345 };
  m.table = tv.dress("tito", old, m.canal.tito.plan[0]);
  Object.assign(m.canal.tito, { manga: 1, pts: [1, 1], mangas: [0, 1] });
  const s = JSON.parse(
    JSON.stringify({ canal: { tour: t, parked: m }, active: null }),
  );
  // Nothing to migrate and nothing breaks: the match finishes on its own
  // seed; only a new revancha gets the new one.
  assert.equal(tv.upgrade(s), false);
  const back = s.canal.parked;
  assert.equal(back.canal.seed, old);
  assert.deepEqual(tv.refill(back), tv.dress("tito", old, tv.rule(back)));
  assert.equal(typeof tv.draw(back.canal.box), "number");
  // Older still (fase 69 without a plan): it gets one and keeps its seed.
  delete back.canal.tito.plan;
  assert.equal(tv.upgrade(s), true);
  assert.equal(back.canal.seed, old);
  assert.equal(tv.refill(back).length, back.table.length);
});

test("Canal 99: cada manga de Tito juega la regla de su programa", () => {
  const find = (want) => {
    for (let seed = 1; ; seed++) {
      const t = saturday(seed, [
        "pancho",
        "mugre",
        "mandibula",
        "rocco",
        "tito",
      ]);
      if (tv.plan(t)[0] === want[0] && tv.plan(t)[1] === want[1])
        return tv.episode(t);
    }
  };
  // Mugre y Pelusa: the two towers, on every fresh pile; Tito is one host.
  const mugre = find(["mugre", "rocco"]);
  assert.deepEqual(
    mugre.table.map((d) => d.tower),
    [0, 0, 0, 0, 1, 1, 1],
  );
  assert.equal(tv.spots(mugre).filter((p) => p.x < 0).length, 4);
  assert.equal(tv.host(mugre).name, "Tito");
  // Rocco: the walls stand, a bank shot counts double and the early close
  // counts every shot doubled.
  mugre.canal.tito.manga = 1;
  mugre.table = tv.refill(mugre);
  assert.ok(tv.walled(mugre) && !tv.walled(onAir("pancho")));
  assert.ok(mugre.table.every((d) => d.tower == null));
  mugre.turn = 0;
  tv.bank(mugre);
  tv.touch(mugre);
  take(mugre, [0, 1]);
  assert.equal(tv.resolve(mugre, 0, 2), "go");
  assert.deepEqual(mugre.canal.tito.pts, [4, 0], "de rebote vale doble");
  assert.equal(tv.reach(mugre, 1), 3 * tv.shows.tito.discs * 2);
  // A shot that touched a tazo before the wall is not a bank.
  tv.touch(mugre);
  tv.bank(mugre);
  take(mugre, [0]);
  tv.resolve(mugre, 1, 1);
  assert.deepEqual(mugre.canal.tito.pts, [4, 1]);
  // Capitán Mandíbula: three shields, again on a refill.
  const jaw = find(["pancho", "mandibula"]);
  jaw.canal.tito.manga = 1;
  jaw.table = tv.refill(jaw);
  assert.equal(jaw.table.filter((d) => d.shield).length, 3);
  // Súper Pancho: Tito throws with everything, with his own steady aim.
  const p = find(["pancho", "mandibula"]);
  assert.deepEqual(tv.host(p).power, tv.shows.pancho.style.power);
  assert.equal(tv.host(p).aim, tv.shows.tito.style.aim);
  const coords = p.table.map((_, i) => ({
    x: 0,
    y: 0.1 + i * 0.18,
    z: 0,
    r: 1,
  }));
  assert.ok(tv.hostThrow(p, coords, 0)[2] >= 0.94);
  // Fin de transmisión: his own hand, and nothing on the table.
  p.canal.tito.manga = 2;
  p.table = tv.refill(p);
  assert.deepEqual(tv.host(p).power, tv.shows.tito.style.power);
  assert.ok(p.table.every((d) => !d.shield && d.tower == null && !d.mark));
  assert.ok(!tv.walled(p));
});

test("Canal 99: en el repaso, las Chicas se pasan el poder y Gallo carga todos los tiros", () => {
  const find = (want) => {
    for (let seed = 1; ; seed++) {
      const t = saturday(seed, ["pancho", "chicas", "rocco", "gallo", "tito"]);
      if (tv.plan(t)[0] === want[0] && tv.plan(t)[1] === want[1])
        return tv.episode(t);
    }
  };
  const m = find(["chicas", "gallo"]);
  // Itzel, Nina, Itzel: one round (a shot a side) each; Vicky stays home, so
  // the manga can still close early.
  const girls = [];
  for (let i = 0; i < 6; i++) {
    girls.push(tv.girl(m));
    if (i === 0) assert.deepEqual(tv.nextGirl(m), { girl: 2, in: 2 });
    if (i === 1) assert.deepEqual(tv.nextGirl(m), { girl: 2, in: 1 });
    shoot(m, 0);
  }
  assert.deepEqual(girls, [0, 0, 2, 2, 0, 0]);
  assert.equal(tv.host(m).name, "Tito");
  assert.equal(tv.gravity(onAir("tito")), 1);
  // Gallo: no button; every shot, yours and his, goes out charged1.
  const g = find(["chicas", "gallo"]);
  g.canal.tito.manga = 1;
  for (const who of [0, 1]) {
    g.turn = who;
    tv.arm(g);
    assert.equal(g.canal.armed, 1);
    assert.deepEqual(tv.blast(g), { r: 1.7, s: 5 });
    tv.resolve(g, who, 0);
    assert.equal(g.canal.armed, 0);
  }
  // Dinamita does not stack with it.
  g.turn = 0;
  assert.match(tv.adBlock(g, { ad: "dinamita" }), /Gallo/);
  // Off his manga, no charge.
  g.canal.tito.manga = 2;
  tv.arm(g);
  assert.equal(g.canal.armed, 0);
});

test("Canal 99: una partida de Tito guardada antes del repaso recibe su repaso", () => {
  const eps = ["mugre", "chicas", "mandibula", "rocco", "tito"],
    t = { ...saturday(77, eps) },
    m = tv.episode(t);
  // As fase 68 saved it: no plan, mid manga 2.
  delete m.canal.tito.plan;
  Object.assign(m.canal.tito, {
    manga: 1,
    shots: [1, 1],
    pts: [1, 0],
    mangas: [1, 0],
  });
  const s = { canal: { tour: t, parked: null }, active: m },
    stored = JSON.parse(JSON.stringify(s));
  assert.equal(tv.upgrade(stored), true);
  assert.deepEqual(stored.active.canal.tito.plan, tv.plan(t));
  // The manga keeps its count; the next pile already has the new rule.
  assert.deepEqual(stored.active.canal.tito.pts, [1, 0]);
  assert.equal(tv.rule(stored.active), tv.plan(t)[1]);
  // Already upgraded: nothing changes.
  assert.equal(tv.upgrade(stored), false);
  // Parked ones too (Salir y seguir después), and a parked match from a
  // schedule that is gone still gets a review from its own seed.
  const parked = {
    canal: { tour: null, parked: JSON.parse(JSON.stringify(m)) },
  };
  delete parked.canal.parked.canal.tito.plan;
  assert.equal(tv.upgrade(parked), true);
  assert.equal(parked.canal.parked.canal.tito.plan.length, 3);
  // A save round trip keeps the plan and the rule.
  const again = JSON.parse(JSON.stringify(stored));
  assert.equal(tv.rule(again.active), tv.rule(stored.active));
  assert.equal(tv.upgrade({}), false);
});

test("Canal 99: Tito tira con lanzador metálico y la mejor puntería del canal", () => {
  const m = onAir("tito");
  assert.deepEqual(tv.host(m).launcher, { id: 55, k: 2 });
  for (const ep in tv.shows)
    if (ep !== "tito") {
      assert.ok(tv.shows.tito.style.aim < tv.shows[ep].style.aim, ep);
      assert.equal(tv.host(onAir(ep)).launcher.k, 0, ep);
    }
  // He no longer copies you: his throw is his own.
  const coords = m.table.map((_, i) => ({
    x: 0,
    y: 0.1 + i * 0.18,
    z: 0,
    r: 1,
  }));
  tv.remember(m, 2.5, 2.5, 0.66, 0.1, 0.8, 0, 1);
  const thrown = tv.hostThrow(m, coords, 0);
  assert.ok(Math.hypot(thrown[0], thrown[1]) < 2.4);
  // Pancho never eases off and his angle wanders.
  const p = onAir("pancho"),
    angles = Array.from({ length: 40 }, () => tv.hostThrow(p, coords, 0));
  assert.ok(angles.every((t) => t[2] >= 0.94));
  assert.ok(new Set(angles.map((t) => t[3].toFixed(3))).size > 30);
  assert.equal(tv.host(p).name, "Pancho");
  assert.deepEqual(tv.host(p).launcher, { id: 48, k: 0 });
});

test("Canal 99: Tito solo comenta lo que pasó", () => {
  const m = onAir("tito");
  tv.remember(m, 0, 0, 0.5, 0, 0.7, 0, -1);
  assert.notEqual(
    tv.say(m, "yours", () => 0),
    "¡Otra vez por la izquierda!",
  );
  tv.remember(m, 0, 0, 0.5, 0, 0.7, 0, -1);
  assert.equal(
    tv.say(m, "yours", () => 0),
    "¡Otra vez por la izquierda!",
  );
  tv.remember(m, 0, 0, 0.5, 0, 0.7, 0, 1);
  tv.remember(m, 0, 0, 0.5, 0, 0.7, 0, 1);
  assert.equal(
    tv.say(m, "yours", () => 0),
    "¡Otra vez por la derecha!",
  );
  tv.remember(m, 0, 0, 0.95, 0, 0.7, 0, 0);
  assert.match(
    tv.say(m, "yours", () => 0),
    /con todo/,
  );
  // Every event has a line, and an unknown one falls back to the opener.
  for (const ep of ["pancho", "tito"]) {
    const n = onAir(ep);
    for (const e of [
      "start",
      "throw",
      "capture",
      "miss",
      "yours",
      "win",
      "lose",
      "otro",
    ])
      assert.equal(typeof tv.say(n, e, () => 0.5), "string");
  }
});

test("Canal 99: una revancha por programa; la segunda derrota en el mismo corta la señal", async () => {
  const s = await freshState();
  assert.equal(tv.lose(s), "off", "sin programación no hay revancha");
  const t = tv.tune(s, 3);
  assert.equal(t.id, 1);
  assert.equal(tv.showing(t).name, "Súper Pancho");
  // The revancha: a new pile (fase 73: not a rerun of the one that beat
  // you), and you open it even if the rival won the volado. Only that show;
  // the next ones toss again.
  t.seed = Array.from({ length: 50 }, (_, i) => i).find(
    (seed) => tv.episode({ ...t, seed }).turn === 1,
  );
  const lost = tv.episode(t);
  assert.equal(tv.lose(s), "rematch");
  assert.equal(s.canal.tour, t);
  const again = tv.episode(t);
  assert.notDeepEqual(again.table, lost.table);
  assert.deepEqual(tv.episode(t).table, again.table);
  assert.equal(again.turn, 0);
  assert.equal(again.first, 0);
  t.at = 1;
  t.eps = ["pancho", "mugre", "tito"];
  const next = Array.from({ length: 30 }, (_, seed) =>
    tv.episode({ ...t, seed }),
  );
  assert.ok(
    next.some((m) => m.turn === 1),
    "el siguiente programa sí sortea",
  );
  // Each show has its own revancha: a loss in the next one still gets one.
  t.at = 0;
  assert.ok(!tv.retry(t), "Pancho ya gastó la suya");
  assert.equal(tv.lose({ canal: { tour: { ...t, at: 1 } } }), "rematch");
  // A second loss in the same show cuts the signal.
  assert.equal(tv.lose(s), "off");
  assert.equal(s.canal.tour, null);
  // A new schedule, a new revancha; winning moves on to Tito.
  tv.tune(s, 4);
  assert.equal(s.canal.tour.id, 2);
  for (const ep of s.canal.tour.eps.slice(1))
    assert.equal(tv.advance(s), tv.shows[ep]);
  assert.equal(tv.advance(s), null);
});

test("Canal 99: el premio se decide una vez, entra al álbum y prefiere lo nuevo", async () => {
  const s = await freshState(),
    { provenance } = await import("./collection.js");
  assert.equal(tv.award(s, 0), null, "sin programación no hay premio");
  const got = [];
  for (let i = 0; i < 3; i++) {
    const eps = tv.tune(s, i).eps;
    const p = tv.award(s, Date.UTC(2026, 11, 26, 18), () => 0);
    const d = s.bag.find((o) => o.uid === p.uid);
    got.push(d.id);
    // The prize keeps the schedule it crowns, for the victory screen.
    assert.deepEqual(p, { tour: i + 1, uid: d.uid, opened: false, eps });
    assert.equal(s.canal.tour, null);
    assert.match(provenance(d, rivals), /^Premio de Canal 99 · 26 dic/);
    // Asking again after the write returns the same prize, no second tazo.
    assert.equal(tv.award(s, 0), p);
  }
  // Never a design twice while the shows played still hold a new one, and
  // always one of those shows (fase 66).
  assert.equal(new Set(got).size, 3);
  assert.deepEqual(s.canal.found, got);
  assert.equal(s.canal.wins, 3);
});

test("Canal 99: el premio sale de los programas jugados y prefiere lo nuevo siempre (fase 66)", async () => {
  const eps = ["pancho", "chicas", "rocco", "gallo", "tito"],
    ids = eps.map((ep) => tv.shows[ep].id);
  // Many wins in: a new design among the shows played still comes first.
  const c = { wins: 40, found: [48, 52] };
  for (let i = 0; i < 20; i++) {
    const id = tv.pick(c, () => i / 20, eps);
    assert.ok(ids.includes(id), "solo de lo que se jugó: " + id);
    assert.ok(![48, 52].includes(id), "prefiere lo no descubierto: " + id);
  }
  // A design that did not air never comes out, found or not.
  assert.equal(
    tv.pick({ wins: 0, found: [] }, () => 0.99, eps),
    55,
  );
  // With all the shows played found, any of them, repeats included.
  const all = { wins: 9, found: [...ids] },
    seen = new Set(
      Array.from({ length: 50 }, (_, i) => tv.pick(all, () => i / 50, eps)),
    );
  assert.deepEqual([...seen].sort(), [...ids].sort());
  // Through award(): the schedule it crowns decides, on a real account.
  const s = await freshState();
  for (let k = 0; k < 12; k++) {
    const t = tv.tune(s, 100 + k),
      p = tv.award(s, 0, () => (k * 0.37) % 1),
      d = s.bag.find((o) => o.uid === p.uid);
    assert.ok(
      t.eps.some((ep) => tv.shows[ep].id === d.id),
      t.eps + " → " + d.id,
    );
  }
});

test("Canal 99: los ocho diseños se pueden ganar (cada programa sale en alguna programación)", () => {
  const aired = new Set();
  for (let seed = 0; seed < 200; seed++)
    for (const tours of [0, 3])
      for (const ep of tv.lineup({ tours, last: null }, seed))
        aired.add(tv.shows[ep].id);
  assert.deepEqual([...aired].sort(), [...tv.SERIES].sort());
  // Winning every schedule, the eight come in the fewest wins possible: one
  // new design per win while the lineups allow it, and the farewell after.
  const s = { bag: [], next: 1, canal: tv.canalOf({}) };
  let n = 0;
  while (s.canal.found.length < 8 && n < 60) {
    n++;
    tv.tune(s, 7 * n);
    tv.award(s, 0, () => 0.5);
  }
  assert.ok(n <= 20, n + " programaciones");
  assert.equal(new Set(s.canal.found).size, 8);
  assert.ok(
    s.bag.some((d) => d.id === tv.MEMENTO),
    "despedida",
  );
});

test("Canal 99: dos programas de cada bloque, por hora, y Tito al cierre", async () => {
  for (let seed = 0; seed < 30; seed++) {
    const s = await freshState();
    if (seed % 2)
      s.canal = { tours: 4, wins: 0, found: [], tour: null, prize: null };
    const { eps } = tv.tune(s, seed);
    assert.equal(eps.at(-1), "tito");
    assert.equal(eps.length, 5);
    for (const g of tv.GROUPS)
      assert.equal(eps.filter((ep) => g.includes(ep)).length, 2);
    // Only shows that exist, in clock order.
    assert.ok(eps.every((ep) => tv.shows[ep]));
    const hours = eps.map((ep) => tv.shows[ep].hour);
    assert.deepEqual(hours, [...hours].sort());
    // The very first schedule always opens with Pancho.
    if (!(seed % 2)) assert.equal(eps[0], "pancho");
  }
});

test("Canal 99: cada programa arma su pila y la repone idéntica", () => {
  const mugre = onAir("mugre", 11);
  assert.deepEqual(
    mugre.table.map((d) => d.tower),
    [0, 0, 0, 0, 1, 1, 1, 1],
  );
  assert.deepEqual(
    tv.spots(mugre).map(({ x, level }) => [x, level]),
    [
      [-1.5, 0],
      [-1.5, 1],
      [-1.5, 2],
      [-1.5, 3],
      [1.5, 0],
      [1.5, 1],
      [1.5, 2],
      [1.5, 3],
    ],
  );
  assert.equal(tv.spots(onAir("pancho")), undefined);
  const jaw = onAir("mandibula", 11);
  assert.equal(jaw.table.filter((d) => d.shield).length, 3);
  assert.deepEqual(tv.refill(jaw), jaw.table);
  const prof = onAir("profesor", 11);
  assert.equal(prof.table.filter((d) => d.mark).length, 1);
  assert.match(tv.showing({ eps: ["mugre"], at: 0 }).rule, /torre/);
});

test("Canal 99: dos torres de Mugre y Pelusa se sostienen de pie", async () => {
  await ready;
  const m = onAir("mugre", 5),
    g = lab(
      m.table.length,
      m.table.map((d) => d.k),
      null,
      tv.spots(m),
    );
  for (let i = 0; i < 240; i++) g.advance();
  g.pieces.forEach((b, i) => {
    const p = b.translation();
    assert.ok(
      Math.abs(p.x - (i < 4 ? -1.5 : 1.5)) < 0.3 && Math.abs(p.z) < 0.3,
    );
    assert.ok(normal(b) > 0.95);
  });
  g.w.free();
});

test("Canal 99: Mugre y Pelusa se turnan y cada uno va por su torre", () => {
  const m = onAir("mugre", 3),
    coords = m.table.map((d, i) => ({
      x: d.tower ? 1.5 : -1.5,
      y: 0.1 + (i % 4) * 0.18,
      z: 0,
      r: 1,
    }));
  m.turn = 1;
  const xs = [[], []];
  for (let i = 0; i < 40; i++) {
    const who = m.canal.mp;
    assert.equal(tv.host(m).name, who ? "Pelusa" : "Mugre");
    xs[who].push(tv.hostThrow(m, coords, 0)[0]);
    // Even a repeat after a capture hands over to the other one.
    m.turn = 1;
    tv.resolve(m, 1, i % 2);
    m.canal.shots = 0;
  }
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  assert.ok(
    mean(xs[0]) < -0.8 && mean(xs[1]) > 0.8,
    JSON.stringify(xs.map(mean)),
  );
  // Your own throws never change who comes next.
  const next = m.canal.mp;
  tv.resolve(m, 0, 0);
  assert.equal(m.canal.mp, next);
  // With its tower gone, it aims at what is left.
  m.table.forEach((d) => (d.tower = 1 - next));
  assert.ok(Number.isFinite(tv.hostThrow(m, coords, 0)[0]));
});

test("Canal 99: el escudo se rompe al primer golpe directo y ese tazo no cuenta", () => {
  const m = onAir("mandibula", 9),
    shielded = m.table.findIndex((d) => d.shield),
    plain = m.table.findIndex((d) => !d.shield);
  // A plain first contact: the shield behind it is not touched.
  tv.struck(m, plain);
  tv.struck(m, shielded);
  assert.deepEqual(tv.spare(m, [plain, shielded]), {
    ids: [plain, shielded],
    back: null,
  });
  assert.ok(m.table[shielded].shield);
  // A shield hit first: it breaks, and the flip under it does not score.
  tv.struck(m, shielded);
  assert.deepEqual(tv.spare(m, [plain, shielded]), {
    ids: [plain],
    back: shielded,
  });
  assert.equal(m.table[shielded].shield, false);
  // Broken but not flipped: nothing to turn back.
  const other = m.table.findIndex((d) => d.shield);
  tv.struck(m, other);
  assert.deepEqual(tv.spare(m, []), { ids: [], back: null });
  assert.equal(m.table.filter((d) => d.shield).length, 1);
  // A shot with no contact at all.
  assert.deepEqual(tv.spare(m, [plain]), { ids: [plain], back: null });
  // Fase 65: a broken shield is not a plain tazo again: it shows cracked
  // steel (its own mark), and still scores like any other.
  assert.ok(m.table[shielded].cracked && m.table[other].cracked);
  assert.ok(!m.table[plain].cracked);
  assert.equal(m.table.filter((d) => d.cracked).length, 2);
  // Its edge reads too: steel on a shield's rim, rust on a broken one.
  assert.notEqual(edge(1007, "#237973"), "#237973");
  assert.notEqual(edge(5007, "#237973"), edge(1007, "#237973"));
  assert.equal(edge(7, "#237973"), "#237973");
  assert.equal(edge(15007, "#237973"), edge(5007, "#237973"), "toma B");
});

test("Canal 99: la diana del Profesor siempre está a la vista", () => {
  // The first target is the top of the tower, in every pile.
  for (const seed of [1, 4, 11, 23, 99]) {
    const m = onAir("profesor", seed);
    assert.equal(
      m.table.findIndex((d) => d.mark),
      m.table.length - 1,
    );
  }
  // The next one is drawn among the tazos the game says are uncovered.
  for (let seed = 0; seed < 30; seed++) {
    const m = onAir("profesor", seed);
    m.turn = 1;
    tv.resolve(m, 0, 0, [2, 5]);
    m.turn = 0;
    tv.resolve(m, 1, 0, [2, 5]);
    const at = m.table.findIndex((d) => d.mark);
    assert.ok([2, 5].includes(at), "semilla " + seed + ": " + at);
  }
  // Without that list (or with only copies open) any original will do.
  const m = onAir("profesor", 3);
  m.turn = 1;
  tv.resolve(m, 0, 0);
  m.turn = 0;
  tv.resolve(m, 1, 0, []);
  assert.equal(m.table.filter((d) => d.mark).length, 1);
  // The HUD counts down to the copy: the round closes every two changes.
  m.canal.turns = 2;
  assert.equal(tv.roundIn(m), 2);
  m.canal.turns = 3;
  assert.equal(tv.roundIn(m), 1);
  assert.equal(tv.roundIn(onAir("pancho")), null);
});

test("Canal 99: el duplicador copia al marcado que sobrevive la ronda, hasta tres", () => {
  const m = onAir("profesor", 4);
  m.turn = 0;
  const marked = () => m.table.findIndex((d) => d.mark);
  // Round 1: you miss, he misses: the round closes with the mark alive.
  const id = m.table[marked()].id;
  // take() has already passed the turn when resolve() runs.
  m.turn = 1;
  tv.resolve(m, 0, 0);
  assert.equal(m.canal.spawn, undefined);
  m.turn = 0;
  tv.resolve(m, 1, 0);
  assert.deepEqual(m.canal.spawn, {
    id,
    k: m.canal.spawn.k,
    play: true,
    copy: true,
  });
  assert.equal(m.table.filter((d) => d.mark).length, 1, "otro marcado");
  tv.placed(m, true);
  assert.equal(m.table.length, 8);
  assert.equal(m.canal.copies, 1);
  assert.ok(!m.table[marked()].copy, "nunca marca una copia");
  // No room: the attempt is cancelled and does not count.
  m.canal.spawn = { id: 1, k: 0, play: true, copy: true };
  tv.placed(m, false);
  assert.equal(m.canal.copies, 1);
  assert.equal(m.canal.spawn, null);
  // Capturing the target prevents the copy.
  m.table.splice(marked(), 1);
  m.canal.turns = 1;
  m.turn = 1;
  tv.resolve(m, 0, 0);
  assert.equal(m.canal.spawn, null);
  // Never more than three.
  m.canal.copies = 3;
  m.canal.turns = 1;
  m.turn = 0;
  tv.resolve(m, 1, 0);
  assert.ok(!m.canal.spawn);
  // Room: a free point inside the circle, or none when crowded.
  const p = tv.room(m, [{ x: 0, z: 0 }], 1, 3.1);
  assert.ok(Math.hypot(p.x, p.z) <= 3.1 && Math.hypot(p.x, p.z) > 2.1);
  const crowd = [];
  for (let x = -3; x <= 3; x += 1.5)
    for (let z = -3; z <= 3; z += 1.5) crowd.push({ x, z });
  assert.equal(tv.room(m, crowd, 1, 3.1), null);
});
import { spot } from "./pack.js";
const clash = (a, b, gap = 4) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap - 1e-6 &&
  a.y < b.y + b.h + gap - 1e-6 &&
  b.y < a.y + a.h + gap - 1e-6;
test("sobre: la etiqueta busca lugar libre de lado si arriba y abajo no caben", () => {
  // The case CI caught: below the second label there is no room and above it
  // sits the first. The old placement bounced between both and gave up.
  const a = { x: 75, y: 10, w: 141, h: 43 },
    b = { x: 68, y: 57, w: 126, h: 43 },
    size = { w: 98, h: 43 },
    c = {
      ...spot({ x: 160, y: 20 }, size, [a, b], { w: 320, h: 120 }),
      ...size,
    };
  assert.ok(!clash(c, a) && !clash(c, b), JSON.stringify(c));
  assert.ok(c.x + c.w / 2 <= 320 && c.y + c.h <= 120);
  // Room right where it was wanted: it stays there.
  assert.deepEqual(spot({ x: 150, y: 30 }, size, [], { w: 320, h: 200 }), {
    x: 150,
    y: 30,
  });
  // No room anywhere: still on screen, covering as little as it can.
  const tight = spot(
    { x: 50, y: 0 },
    { w: 90, h: 40 },
    [{ x: 50, y: 0, w: 90, h: 40 }],
    { w: 100, h: 44 },
  );
  assert.ok(tight.x - 45 >= 0 && tight.x + 45 <= 100 && tight.y >= 0);
});
test("sobre: tres etiquetas al azar nunca se enciman ni se salen", () => {
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 3000; n++) {
    const box = { w: 280 + r() * 150, h: 230 + r() * 200 },
      placed = [];
    for (let i = 0; i < 3; i++) {
      const size = { w: 70 + r() * 90, h: r() < 0.5 ? 22 : 43 },
        want = { x: r() * box.w, y: r() * box.h };
      const p = { ...spot(want, size, placed, box), ...size };
      assert.ok(
        p.x - p.w / 2 >= 0 &&
          p.x + p.w / 2 <= box.w &&
          p.y >= 0 &&
          p.y + p.h <= box.h,
        JSON.stringify({ n, p, box }),
      );
      for (const o of placed)
        assert.ok(!clash(p, o), JSON.stringify({ n, p, o, box }));
      placed.push(p);
    }
  }
});

test("Canal 99: con siete programas la programación cambia de una vez a otra", async () => {
  const seen = new Set();
  for (let seed = 0; seed < 40; seed++) {
    const s = await freshState();
    s.canal = { tours: 3, wins: 0, found: [], tour: null, prize: null };
    seen.add(tv.tune(s, seed).eps.join());
  }
  assert.ok(seen.size >= 8, seen.size + " programaciones");
});

test("Canal 99: las Chicas rotan cada ronda y las tres salen dos veces", () => {
  const m = onAir("chicas", 2);
  const at = (turns) => ((m.canal.turns = turns), tv.girl(m));
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 11].map(at), [0, 0, 1, 1, 2, 2, 0, 2]);
  // Six turns a side are eleven changes: each girl rules four turns, two of
  // each side, and all three have ruled by the end of the sixth turn.
  const ruled = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  for (let k = 0; k < 2 * tv.SIDE; k++) ruled[at(k)][k % 2]++;
  assert.deepEqual(ruled, [
    [2, 2],
    [2, 2],
    [2, 2],
  ]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(at).sort(), [0, 0, 1, 1, 2, 2]);
  // The HUD says who comes next and when; nobody after the last round.
  at(0);
  assert.deepEqual(tv.nextGirl(m), { girl: 1, in: 2 });
  at(3);
  assert.deepEqual(tv.nextGirl(m), { girl: 2, in: 1 });
  at(9);
  assert.deepEqual(tv.nextGirl(m), { girl: 2, in: 1 });
  at(10);
  assert.equal(tv.nextGirl(m), null);
  assert.equal(tv.nextGirl(onAir("pancho")), null);
  at(0);
  assert.equal(tv.gravity(m), 0.75);
  assert.equal(tv.host(m).name, "Itzel");
  assert.equal(tv.pull(m, 1, 1), null);
  at(4);
  assert.equal(tv.gravity(m), 1);
  assert.ok(tv.pull(m, 2, 0).x < 0);
  assert.equal(tv.host(m).name, "Nina");
  assert.equal(tv.gravity(onAir("pancho")), 1);
  assert.equal(tv.girl(onAir("pancho")), -1);
});

test("Canal 99: Vicky deshace el último tiro una vez por ventana", () => {
  const m = onAir("chicas", 2);
  m.canal.turns = 2;
  m.turn = 0;
  tv.keep(m);
  const before = JSON.stringify(m.table);
  // You flip one, then miss: the turn passes.
  take(m, [0]);
  m.turn = 1;
  tv.resolve(m, 0, 0);
  assert.ok(tv.canRewind(m, 0));
  assert.ok(!tv.canRewind(m, 1), "sin tiro guardado del rival");
  tv.rewind(m, 0);
  assert.equal(JSON.stringify(m.table), before);
  assert.equal(m.turn, 0);
  assert.equal(m.won[0].length, 0);
  assert.equal(m.canal.used[0], 1);
  // Once per window.
  tv.keep(m);
  assert.ok(!tv.canRewind(m, 0));
  // Not while another chica rules, and nothing kept then.
  const n = onAir("chicas", 2);
  tv.keep(n);
  assert.equal(n.canal.undo[0], null);
  assert.ok(!tv.canRewind(n, 0));
  // The second side's miss in her round hands the turn to Nina: that shot
  // was still thrown under Vicky, so it can still be taken back, and the
  // match does not close early while it can.
  const v = onAir("chicas", 2);
  v.canal.turns = 3;
  v.turn = 1;
  v.won = [[], Array(6).fill({ id: 1 })];
  v.table = v.table.slice(0, 1);
  v.canal.shots = [tv.SIDE, tv.SIDE - 1];
  tv.keep(v);
  assert.ok(v.canal.undo[1]);
  // 0–6 with one on the table and your turns gone: settled, but for Vicky.
  assert.equal(shoot(v, 0), "end", "sin tiros, termina igual");
  const w = onAir("chicas", 2);
  w.canal.turns = 3;
  w.turn = 1;
  w.won = [Array(5).fill({ id: 1 }), []];
  w.table = w.table.slice(0, 2);
  w.canal.shots = [4, 4];
  tv.keep(w);
  assert.equal(shoot(w, 0), "go");
  assert.equal(tv.girl(w), 2, "ya manda Nina");
  assert.ok(tv.canRewind(w, 1));
  assert.equal(w.canal.early, null, "no cierra mientras Vicky puede deshacer");
  tv.rewind(w, 1);
  assert.equal(tv.girl(w), 1);
  assert.equal(w.turn, 1);
  // A shot under another girl clears that side's copy: nothing old returns.
  w.canal.turns = 4;
  tv.keep(w);
  assert.equal(w.canal.undo[1], null);
  assert.ok(!tv.canRewind(w, 1));
});

test("Canal 99: Gallo explica por qué no se puede cargar y no carga en espejo", () => {
  const m = onAir("gallo", 8);
  m.turn = 0;
  assert.equal(tv.chargeBlock(m), null);
  m.canal.charge = [tv.CHARGE, 0];
  assert.match(tv.chargeBlock(m), /al máximo 2\/2/);
  m.canal.charge = [0, 0];
  m.canal.shots = [tv.SIDE - 1, 0];
  assert.match(tv.chargeBlock(m), /no te queda un tiro para soltar/);
  m.canal.shots = [0, 0];
  m.canal.duel = { got: [null, null] };
  assert.match(tv.chargeBlock(m), /Desempate/);
  m.canal.duel = null;
  assert.ok(tv.chargeBlock(onAir("pancho")));
  // The rival never answers your charge with its own, nor charges ahead.
  m.turn = 1;
  m.canal.charge = [1, 0];
  assert.ok(
    !Array.from({ length: 60 }, () => tv.wantsCharge(m, 7)).some(Boolean),
  );
  m.canal.charge = [0, 0];
  m.won = [[], [{ id: 1 }]];
  assert.ok(
    !Array.from({ length: 60 }, () => tv.wantsCharge(m, 7)).some(Boolean),
  );
  m.won = [[{ id: 1 }], []];
  assert.ok(
    Array.from({ length: 60 }, () => tv.wantsCharge(m, 7)).some(Boolean),
  );
});

test("Canal 99: el rebote de Rocco en la pared del fondo voltea en la física real", async () => {
  await ready;
  const { WALL, BANK } = await import("./physics.js");
  // A straight throw aimed at the far wall, behind the pile, as a player
  // aims it from the default camera: the launcher banks, comes back low and
  // is read where it meets the pile.
  const shots = [];
  for (const x of [-0.4, -0.15, 0, 0.15, 0.4])
    for (const tilt of [0.6, 0.75, 0.9]) {
      const g = lab(7, Array(7).fill(0), null, undefined, true),
        b = g.shoot(0, x, -WALL, 0.7, 0, tilt);
      let bank = false,
        touched = false;
      for (let i = 0; i < 240 * 6; i++) {
        g.advance();
        for (const s of g.sides)
          g.w.contactPair(s, b.collider(0), (f) => {
            if (f.numSolverContacts() && !touched) bank = true;
          });
        for (const d of g.pieces)
          g.w.contactPair(d.collider(0), b.collider(0), (f) => {
            if (f.numSolverContacts()) touched = true;
          });
      }
      shots.push({ bank, flips: g.pieces.filter((d) => normal(d) < 0).length });
      g.w.free();
    }
  assert.ok(
    shots.every((s) => s.bank),
    "todos rebotan",
  );
  const flipped = shots.filter((s) => s.flips).length;
  // Before fase 65 none flipped: the read looked for a tazo under the aim
  // point, on the wall, and called it a side swipe.
  assert.ok(flipped >= 5, flipped + " de " + shots.length);
  // Grazing comes in at full sideways share: it bites not at all.
  assert.ok(BANK.square[0] < BANK.square[1] && BANK.q < 1);
});

test("Canal 99: con Rocco, rebotar en la pared antes de un tazo vale doble", () => {
  const m = onAir("rocco", 6);
  m.turn = 0;
  // Bank first: the two flips count four.
  tv.bank(m);
  take(m, [0, 1]);
  tv.resolve(m, 0, 2);
  assert.equal(tv.score(m, 0), 4);
  // The pile first, the wall after: no bonus.
  tv.touch(m);
  tv.bank(m);
  take(m, [0]);
  tv.resolve(m, 0, 1);
  assert.equal(tv.score(m, 0), 5);
  // Only the launcher's own bank counts, and only for that shot.
  assert.equal(m.canal.bank, false);
  assert.equal(tv.score(onAir("pancho"), 0), 0);
});

test("Canal 99: Gallo carga cediendo un tiro y lo suelta al primer golpe", () => {
  const m = onAir("gallo", 8);
  m.turn = 0;
  assert.ok(tv.canCharge(m));
  tv.charge(m);
  // Charging on a turn's shot spends that turn.
  assert.deepEqual(
    [m.canal.charge, m.canal.shots, m.turn],
    [[1, 0], [1, 0], 1],
  );
  m.turn = 0;
  tv.charge(m);
  m.turn = 0;
  assert.ok(!tv.canCharge(m), "dos niveles como máximo");
  tv.arm(m);
  assert.equal(m.canal.armed, 2);
  assert.equal(m.canal.charge[0], 0);
  assert.ok(tv.blast(m).r > tv.blast({ canal: { armed: 1 } }).r);
  // Hit or miss, the charge is gone after the shot.
  m.turn = 1;
  tv.resolve(m, 0, 0);
  assert.equal(m.canal.armed, 0);
  assert.equal(tv.blast(m), null);
  // Never when no turn would be left to let it go, nor in a tiebreak.
  m.turn = 0;
  m.canal.free = false;
  m.canal.shots = [tv.SIDE - 1, 0];
  assert.ok(!tv.canCharge(m));
  // On a free shot earned by a flip, charging spends only that shot.
  m.canal.free = true;
  assert.ok(tv.canCharge(m));
  tv.charge(m);
  assert.deepEqual(m.canal.shots, [tv.SIDE - 1, 0]);
  assert.equal(m.canal.free, false);
  assert.equal(m.turn, 1);
  m.canal.charge = [0, 0];
  m.canal.free = true;
  m.canal.shots = [tv.SIDE, 0];
  m.turn = 0;
  assert.ok(!tv.canCharge(m), "sin turnos después de este tiro libre");
  m.canal.shots = [0, 0];
  m.canal.duel = { got: [null, null] };
  assert.ok(!tv.canCharge(m));
  m.canal.duel = null;
  assert.ok(!tv.canCharge(onAir("pancho")));
  // The rival charges only with a tall pile, and not every time.
  m.turn = 1;
  const tries = Array.from({ length: 60 }, () => tv.wantsCharge(m, 7));
  assert.ok(tries.some(Boolean) && !tries.every(Boolean));
  assert.ok(!tv.wantsCharge(m, 2));
});

test("Canal 99: las paredes de Rocco detienen y regresan lo que llega", async () => {
  await ready;
  const { WALL } = await import("./physics.js");
  const g = lab(1, [0], null, [{ x: 0, z: 0, level: 0 }], true);
  assert.equal(g.sides.length, 2);
  const b = g.pieces[0];
  b.setLinvel({ x: 0, y: 0, z: -40 }, true);
  for (let i = 0; i < 480; i++) g.advance();
  assert.ok(b.translation().z > -WALL, String(b.translation().z));
  g.w.free();
  assert.equal(lab(1, [0]).sides.length, 0);
});

test("Canal 99: el corte comercial ofrece dos marcas distintas que encajan con el programa", () => {
  const t = {
    id: 1,
    seed: 11,
    eps: ["pancho", "chicas", "mandibula", "rocco", "tito"],
    at: 0,
  };
  assert.ok(!tv.due(t), "antes del primer programa no hay comerciales");
  for (let at = 1; at < t.eps.length; at++) {
    t.at = at;
    assert.ok(tv.due(t));
    const two = tv.offer(t);
    assert.equal(two.length, 2);
    assert.notEqual(two[0], two[1]);
    assert.deepEqual(tv.offer(t), two, "recargar ofrece lo mismo");
    for (const ad of two)
      assert.ok(tv.fits(ad, t.eps[at]), ad + " en " + t.eps[at]);
  }
  // Never the one you hold; picking fills the one slot and closes the break.
  t.at = 1;
  t.ad = "rayos";
  assert.ok(!tv.offer(t).includes("rayos"));
  tv.tuneIn(t, "dinamita");
  assert.equal(t.ad, "dinamita");
  assert.ok(!tv.due(t));
  tv.tuneIn(t);
  assert.equal(t.ad, "dinamita", "saltar conserva el que traes");
  assert.ok(!tv.fits("rebobin", "chicas"));
  assert.ok(!tv.fits("refresco", "tito"));
  assert.ok(!tv.fits("pegatodo", "mandibula"));
});

test("Canal 99: cada marca se usa una vez, en tu turno, y hace lo suyo", () => {
  const t = { id: 1, seed: 5, eps: ["rocco", "tito"], at: 0 },
    on = (ad, m = tv.episode(t)) => {
      m.turn = 0;
      t.ad = ad;
      assert.ok(tv.canAd(m, t), ad);
      tv.useAd(m, t);
      assert.equal(t.ad, null, "se gasta del lugar");
      assert.ok(!tv.canAd(m, t), "una a la vez");
      return m;
    };
  // Only on your turn.
  const theirs = tv.episode(t);
  theirs.turn = 1;
  t.ad = "rayos";
  assert.ok(!tv.canAd(theirs, t));
  // Dinamita and Rayos X ride on your next throw only.
  let m = on("dinamita");
  assert.equal(tv.boost(m), "dinamita");
  assert.equal(tv.thrown(m), "dinamita");
  assert.equal(tv.boost(m), null);
  assert.equal(tv.thrown(m), null, "ya se gastó");
  // Refresco Relámpago (fase 64): your next turn spends nothing, hit or miss.
  m = on("refresco");
  m.turn = 1; // take() hands the turn over on a miss
  tv.resolve(m, 0, 0);
  assert.equal(m.canal.gift, true);
  assert.equal(m.turn, 1, "un fallo sí pasa el turno: no es Rebobín");
  assert.equal(m.canal.ad, null);
  assert.deepEqual(m.canal.shots, [0, 0], "ese turno no se descontó");
  m.turn = 0;
  tv.resolve(m, 0, 0);
  assert.equal(m.canal.gift, false);
  assert.deepEqual(m.canal.shots, [1, 0], "el siguiente ya cuenta");
  // On a free shot it waits for the next turn of yours.
  m = on("refresco");
  m.canal.free = true;
  tv.resolve(m, 0, 1);
  assert.equal(m.canal.ad, "refresco");
  assert.equal(m.canal.gift, false);
  // Pegatodo: the rival's first flip stays; yours are untouched.
  m = on("pegatodo");
  assert.deepEqual(tv.glue(m, 0, [2, 3]), { ids: [2, 3], back: null });
  assert.deepEqual(tv.glue(m, 1, [2, 3]), { ids: [3], back: 2 });
  assert.deepEqual(tv.glue(m, 1, [4]), { ids: [4], back: null });
  // Rebobín: a miss brings back the table from before the shot.
  m = on("rebobin");
  tv.tape(m);
  const before = JSON.stringify(m.table);
  m.table.pop();
  m.canal.shots = [3, 2];
  assert.ok(!tv.canRewindAd(m, 0, 1), "si volteas no rebobina");
  assert.ok(tv.canRewindAd(m, 0, 0));
  tv.rewindAd(m);
  assert.equal(JSON.stringify(m.table), before);
  assert.deepEqual(m.canal.shots, [0, 0]);
  assert.equal(m.canal.ad, null);
  // Off the air in a tiebreak and in Tito's last manga.
  m = tv.episode(t);
  m.turn = 0;
  m.canal.duel = { got: [null, null] };
  t.ad = "rayos";
  assert.ok(!tv.canAd(m, t));
  const tito = tv.episode({ ...t, at: 1 });
  tito.canal.tito.manga = tv.MANGAS - 1;
  assert.ok(!tv.canAd(tito, t));
  // Dinamita does not stack with Gallo's charge.
  const gallo = tv.episode({ ...t, eps: ["gallo", "tito"] });
  gallo.turn = 0;
  gallo.canal.charge[0] = 1;
  t.ad = "dinamita";
  assert.ok(!tv.canAd(gallo, t));
});

test("Canal 99: el sorteo de comerciales reparte las cinco marcas entre los cortes", () => {
  const eps = ["pancho", "mugre", "rocco", "gallo", "tito"],
    seen = Object.fromEntries(Object.keys(tv.ads).map((k) => [k, 0]));
  for (let seed = 1; seed <= 400; seed++) {
    const t = { id: seed, seed: seed * 7919, eps, at: 0 },
      tour = {};
    let last = null;
    for (let at = 1; at < eps.length; at++) {
      t.at = at;
      const two = tv.offer(t);
      assert.equal(two.length, 2);
      assert.notEqual(two[0], two[1]);
      assert.notDeepEqual(
        [...two].sort(),
        last && [...last].sort(),
        "dos cortes seguidos no ofrecen lo mismo",
      );
      last = two;
      for (const ad of two) {
        seen[ad]++;
        tour[ad] = (tour[ad] ?? 0) + 1;
      }
    }
    // Four breaks: all five brands, none more than twice.
    assert.equal(Object.keys(tour).length, 5, String(seed));
    assert.ok(Object.values(tour).every((n) => n <= 2));
  }
  // Over many schedules each brand comes up about as often as the others;
  // Relámpago a bit less, since it never airs before Tito, where it clashes.
  const mean = (400 * 8) / 5;
  for (const [ad, n] of Object.entries(seen))
    assert.ok(
      ad === "refresco" ? n > mean * 0.7 : Math.abs(n - mean) < mean * 0.15,
      ad + " " + n,
    );
  // Holding one never shows it, and the two still fit the show coming up.
  const t = {
    id: 1,
    seed: 3,
    eps: ["pancho", "mandibula", "chicas", "gallo", "tito"],
    at: 1,
    ad: "rayos",
  };
  for (let at = 1; at < 4; at++) {
    t.at = at;
    const two = tv.offer(t);
    assert.equal(two.length, 2);
    assert.ok(!two.includes("rayos"));
    assert.ok(two.every((ad) => tv.fits(ad, t.eps[at])));
  }
});

test("Canal 99: un comercial gris dice por qué, y el que no se usó se conserva", async () => {
  const t = {
      id: 1,
      seed: 5,
      eps: ["pancho", "chicas", "gallo", "tito"],
      at: 1,
    },
    m = tv.episode(t);
  m.turn = 0;
  assert.equal(tv.adBlock(m, t), "No traes comercial");
  t.ad = "rebobin";
  assert.match(tv.adBlock(m, t), /no sale en este programa: Vicky ya rebobina/);
  t.ad = "rayos";
  assert.equal(tv.adBlock(m, t), null);
  m.turn = 1;
  assert.equal(tv.adBlock(m, t), "Espera tu turno");
  m.turn = 0;
  m.canal.duel = { got: [null, null] };
  assert.match(tv.adBlock(m, t), /^Desempate/);
  m.canal.duel = null;
  const tito = tv.episode({ ...t, at: 3 });
  tito.turn = 0;
  tito.canal.tito.manga = tv.MANGAS - 1;
  assert.match(tv.adBlock(tito, t), /^Última manga de Tito/);
  const gallo = tv.episode({ ...t, at: 2 });
  gallo.turn = 0;
  gallo.canal.charge[0] = 1;
  t.ad = "dinamita";
  assert.match(tv.adBlock(gallo, t), /carga de Gallo/);
  t.ad = "rayos";
  tv.useAd(m, t);
  assert.match(tv.adBlock(m, { ad: "pegatodo" }), /Rayos X ya está al aire/);
  // The show ends before it went off: back to the slot, never lost.
  const s = await freshState();
  s.canal = { tours: 1, wins: 0, found: [], prize: null, tour: t };
  assert.equal(tv.unspent(s, m), "rayos");
  assert.equal(t.ad, "rayos");
  assert.equal(m.canal.ad, null);
  assert.equal(tv.unspent(s, m), null, "nada que devolver");
  // Spent ones stay spent; in Tito's last manga it never fires, so it
  // comes back too.
  tito.canal.ad = "dinamita";
  assert.equal(tv.boost(tito), null);
  assert.equal(tv.thrown(tito), null);
  t.ad = null;
  assert.equal(tv.unspent(s, tito), "dinamita");
});

test("Canal 99: Relámpago te da un turno de más y el cierre anticipado lo respeta", () => {
  const t = { id: 1, seed: 9, eps: ["pancho", "tito"], at: 0 },
    m = tv.episode(t),
    thrown = [0, 0];
  m.turn = 0;
  m.canal.ad = "refresco";
  // Nobody ever flips: you get one turn more than the rival.
  for (let i = 0; i < 40; i++) {
    const who = m.turn;
    thrown[who]++;
    m.turn = 1 - who; // take() hands the turn over on a miss
    if (tv.resolve(m, who, 0) !== "go") break;
  }
  assert.deepEqual(thrown, [tv.SIDE + 1, tv.SIDE]);
  // While you still have a turn, the whole table is within reach; with
  // none left, nothing is, gift or not: it needs a shot to go off.
  const e = tv.episode(t);
  e.turn = 1;
  e.canal.ad = "refresco";
  e.canal.shots = [tv.SIDE - 1, 2];
  assert.equal(tv.reach(e, 0), e.table.length);
  e.canal.shots = [tv.SIDE, 2];
  assert.equal(tv.reach(e, 0), 0);
});

test("Dinamita: con la misma puntería, el tiro que estalla voltea más", () => {
  // Real physics, the same shots with and without the blast: a novice's
  // stray taps and an expert's lip hits on Pancho's tower of nine.
  let seed = 4242;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    shots = Array.from({ length: 16 }, (_, i) => {
      const p = 0.4 + 0.6 * rand();
      return i % 2
        ? [
            (rand() - 0.5) * 1.6,
            0.86 + (rand() - 0.5) * 0.4,
            p,
            0,
            0.6 + 0.3 * rand(),
          ]
        : [(rand() - 0.5) * 2, (rand() - 0.5) * 2, p, 0, 0.14 + 1.1 * rand()];
    }),
    flips = (blast) =>
      shots.map(([x, z, p, a, tilt]) => {
        const g = lab(9, Array(9).fill(0)),
          b = g.shoot(0, x, z, p, a, tilt, undefined, blast);
        let el = 0;
        for (let j = 0; j < 4000; j++) {
          g.advance();
          if (j > 100 && b.isEnabled() && still(b)) b.setEnabled(false);
          if (!b.isEnabled() && ++el > 40 && g.pieces.every(still)) break;
        }
        const n = g.pieces.filter((d) => normal(d) < 0).length;
        g.w.free();
        return n;
      }),
    plain = flips(false),
    boom = flips(true),
    sum = (l) => l.reduce((a, b) => a + b, 0);
  // Fase 66: the first piece it touches flips, the one under no longer
  // does. A shot that would flip nothing flips one; a good one is no better.
  boom.forEach((n, i) => assert.ok(n >= plain[i], i + ": " + n));
  const blanks = plain.filter((n) => !n).length,
    saved = boom.filter((n, i) => n && !plain[i]).length;
  assert.ok(saved >= blanks - 2, plain + " / " + boom);
  assert.ok(sum(boom) <= sum(plain) + blanks + 2, plain + " / " + boom);
});

test("Canal 99: descubrir los ocho da el Elenco una sola vez, protegido", async () => {
  const s = await freshState();
  assert.equal(tv.SERIES.length, 8);
  assert.ok(!tv.SERIES.includes(tv.MEMENTO), "nunca sale como premio");
  // Seven found: nothing yet.
  s.canal = {
    tours: 7,
    wins: 7,
    found: tv.SERIES.slice(0, 7),
    tour: null,
    prize: null,
  };
  assert.equal(tv.memento(s, 1), null);
  assert.ok(!s.bag.some((d) => d.id === tv.MEMENTO));
  // The eighth, through a real win: the prize and the Elenco together.
  s.canal.tour = { id: 8, seed: 1, eps: ["tito"], at: 1 };
  const last = tv.SERIES[7];
  tv.award(s, 2, () => 0.99);
  assert.ok(s.canal.found.includes(last));
  const elenco = s.bag.filter((d) => d.id === tv.MEMENTO);
  assert.equal(elenco.length, 1);
  assert.equal(elenco[0].safe, true);
  assert.equal(elenco[0].got.how, "despedida");
  assert.deepEqual(tv.memento(s, 3), { uid: elenco[0].uid, shown: false });
  // Shown once; asking again never adds another.
  s.canal.memento.shown = true;
  assert.equal(tv.memento(s, 4), null);
  assert.equal(s.bag.filter((d) => d.id === tv.MEMENTO).length, 1);
  // Later prizes come only from the eight.
  for (let i = 0; i < 20; i++)
    assert.ok(tv.SERIES.includes(tv.pick(s.canal, () => i / 20)));
});

// ——— Fase 63: HUD y claridad ———
test("Canal 99: la guía muestra los cinco programas antes de sintonizar, y son los que salen", async () => {
  const s = await freshState(),
    c = tv.canalOf(s);
  const seen = tv.preview(c, () => 0.25);
  assert.equal(seen.length, 5);
  assert.equal(seen[0], "pancho", "la primera programación abre con Pancho");
  assert.equal(seen.at(-1), "tito");
  // Opening the guide again shows the same draw until you tune in.
  assert.deepEqual(
    tv.preview(c, () => 0.9),
    seen,
  );
  assert.deepEqual(tv.tune(s).eps, seen);
  assert.equal(c.next, undefined, "sintonizar gasta el sorteo de la guía");
  // In hour order, two from each block.
  const hours = seen.map((ep) => tv.shows[ep].hour);
  assert.deepEqual(hours, [...hours].sort());
});

test("Canal 99: dos programaciones seguidas nunca son idénticas", async () => {
  const s = await freshState(),
    c = tv.canalOf(s);
  let last = tv.tune(s, 1).eps;
  for (let seed = 2; seed < 400; seed++) {
    c.tour = null;
    const eps = tv.tune(s, seed).eps;
    assert.notDeepEqual(eps, last, "semilla " + seed);
    last = eps;
  }
});

test("Canal 99: los equipos se nombran como equipo al terminar y en los resultados", () => {
  assert.equal(tv.team("chicas"), "Las Chicas");
  assert.equal(tv.team("mugre"), "Mugre y Pelusa");
  assert.equal(tv.team("pancho"), "Pancho");
  const m = onAir("chicas");
  m.turn = 0;
  // Play it out with misses: the turn count moves on to the next girl, but
  // the side that won is the team, not her.
  let next = "go";
  while (next === "go") next = shoot(m, m.turn ? 1 : 0);
  assert.equal(next, "end");
  assert.equal(tv.host(m).name, "Las Chicas");
  const g = onAir("mugre");
  assert.match(tv.host(g).name, /^(Mugre|Pelusa)$/, "en juego, quien tira");
});

test("Canal 99: la cortinilla dice cómo se gana y Tito cuenta sus tiros por manga", () => {
  assert.match(tv.format("pancho"), /6 tiros por lado/);
  assert.match(tv.format("pancho"), /hasta 3 seguidos/);
  assert.match(tv.format("pancho"), /Gana quien voltee más/);
  assert.match(tv.format("tito"), /dos mangas/);
  const m = onAir("tito");
  assert.equal(tv.titoTurn(m), 1);
  shoot(m, 0);
  shoot(m, 0);
  assert.equal(tv.titoTurn(m), 2);
});

test("Canal 99: ganar un programa queda contado (deja de enseñar a tirar)", async () => {
  const s = await freshState();
  tv.tune(s, 3);
  assert.equal(s.canal.aired, undefined);
  tv.advance(s);
  tv.advance(s);
  assert.equal(s.canal.aired, 2);
});

test("Acabados: las marcas no cambian el material", () => {
  assert.equal(visualFinish(3012, 0), 0);
  assert.equal(visualFinish(3112, 0), 3);
  assert.equal(visualFinish(12, 2), 2);
  assert.equal(visualFinish(12, 1), 1);
});

test("Lenticulares: transición continua, independiente por cuerpo y por FPS", () => {
  const rotation = (deg) => ({
    x: Math.sin((deg * Math.PI) / 360),
    y: 0,
    z: 0,
    w: Math.cos((deg * Math.PI) / 360),
  });
  assert.ok(tv.lens(rotation(10.01)) > tv.lens(rotation(10)));
  for (const fps of [30, 60, 120]) {
    let angle = 0;
    const a = { i: 48, b: { rotation: () => rotation(angle) } };
    const b = { i: 48, b: { rotation: () => rotation(0) } };
    updateLens([a, b], 0);
    angle = 30;
    for (let n = 1; n <= fps / 10; n++) updateLens([a, b], (1000 * n) / fps);
    assert.ok(Math.abs(a.slide - (1 - Math.exp(-2.5))) < 1e-6);
    assert.equal(b.slide, 0);
    angle = 0;
    assert.equal(updateLens([a, b], 120), true);
    assert.ok(a.slide > 0 && a.slide < 0.9);
    for (let t = 150; t < 500; t += 25) updateLens([a, b], t);
    assert.equal(updateLens([a, b], 500), false);
    assert.equal(a.slide, 0);
  }
});

test("Acabados: el atlas cubre el catálogo y está incrustado en WebP", () => {
  assert.equal(maskCount, names.length);
  const bytes = Buffer.from(maskData.split(",")[1], "base64");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
});

test("Fase 67: Relámpago con volteo nunca dice «TIRO 0/6»", () => {
  const m = onAir("pancho");
  m.turn = 0;
  m.canal.ad = "refresco";
  // The turn on the house flips one: the free shot is still your first turn.
  assert.equal(shoot(m, 1), "go");
  assert.ok(m.canal.gift);
  assert.deepEqual(m.canal.shots, [0, 0]);
  assert.deepEqual(tv.turnOf(m), { n: 1, free: true, extra: 1 });
});

test("Fase 67: el Profesor deja de anunciar copias tras la tercera", () => {
  const m = onAir("profesor");
  assert.ok(tv.copying(m));
  m.canal.copies = 2;
  assert.ok(tv.copying(m));
  m.canal.copies = 3;
  assert.ok(!tv.copying(m));
  assert.ok(!tv.copying(onAir("pancho")));
});

test("Fase 67: el cierre anticipado sabe si fue por tiros", () => {
  const m = onAir("pancho");
  m.turn = 0;
  m.canal.shots = [2, tv.SIDE];
  assert.equal(tv.throws(m, 1), 0);
  assert.ok(tv.throws(m, 0) > 0);
  m.canal.shots = [2, 3];
  assert.equal(tv.throws(m, 1), tv.SIDE - 3);
});

test("Fase 67: Itzel, Vicky y Nina hablan cada una con su voz", () => {
  const m = onAir("chicas"),
    said = [0, 2, 4].map((turns) => {
      m.canal.turns = turns;
      return tv.say(m, "miss", () => 0);
    });
  assert.equal(new Set(said).size, 3);
  assert.equal(said[1], tv.girls[1].lines.miss[0]);
  // What a girl has no own line for comes from the show.
  m.canal.turns = 2;
  assert.ok(tv.shows.chicas.lines.yours.includes(tv.say(m, "yours", () => 0)));
  // Each girl has a short tag for the rule chip.
  assert.ok(tv.girls.every((g) => g.tag && g.tag.length <= 16));
});

test("Las Chicas no se llaman como un rival de la calle ni otro anfitrión", () => {
  // Playtest: the girl of gravity was also called Lola, like the street
  // rival. The street keeps Lola; the girl is Itzel.
  assert.equal(rivals.lola.name, "Lola");
  assert.deepEqual(
    tv.girls.map((g) => g.name),
    ["Itzel", "Vicky", "Nina"],
  );
  assert.equal(tv.shows.chicas.host, "Itzel");
  assert.match(tv.shows.chicas.rule, /Itzel baja la gravedad/);
  const others = [
    ...Object.values(rivals).map((r) => r.name),
    ...Object.values(tv.shows).map((s) => s.host),
    ...Object.values(tv.shows).flatMap((s) => s.hosts ?? []),
    "Chuy",
  ].filter((n) => n !== tv.shows.chicas.host);
  for (const g of tv.girls) {
    assert.ok(!others.includes(g.name), g.name);
    // Nor an initial: a returning player tells them apart at a glance.
    assert.ok(!others.some((n) => n[0] === g.name[0]), g.name);
  }
  assert.equal(new Set(tv.girls.map((g) => g.name[0])).size, 3);
});

test("Fase 68: las reglas de la cortinilla son cortas, sin formato ni tácticas", () => {
  for (const [ep, s] of Object.entries(tv.shows)) {
    // The format (six shots, streaks, most flips) is told once, apart.
    assert.doesNotMatch(s.rule, /Gana quien|seguidos/, ep);
    // The rule says what the show does, never what you should do about it.
    assert.doesNotMatch(s.rule, /déjale|Voltéalo|Tú escoges|Tira a la/i, ep);
    assert.ok(s.rule.length <= 140, ep + ": " + s.rule.length);
  }
});

import { albumSlots, albumFinish } from "./collection.js";

test("Álbum: huecos por acabado, familias y orden de las copias", () => {
  const bag = [
    { id: 0, uid: 1, k: 0 },
    { id: 0, uid: 2, k: 2 },
    { id: 0, uid: 3, k: 0, holo: true },
    { id: 1, uid: 4, k: 1 },
    { id: 48, uid: 5, k: 0 },
    { id: 0, uid: 6, k: 2 },
  ];
  assert.deepEqual(bag.map(albumFinish), [0, 3, 1, 2, 4, 3]);
  const all = albumSlots(bag);
  assert.equal(all.length, 57);
  assert.deepEqual(
    all.slice(0, 4).map((s) => s.id),
    [0, 48, 1, 2],
  );
  assert.deepEqual(
    all[0].copies.map((d) => d.uid),
    [6, 2, 1, 3],
  );
  const metal = albumSlots(bag, { kind: 3 });
  assert.equal(metal.length, 48);
  assert.equal(metal[0].copies.length, 2);
  assert.ok(metal.slice(1).every((s) => !s.copies.length));
  assert.equal(albumSlots(bag, { kind: 4 }).length, 9);
  assert.deepEqual(albumSlots(bag, { group: 0, kind: 4 }), []);
  assert.equal(albumSlots(bag, { group: 0, order: 1 })[0].id, 1);
  assert.equal(albumSlots(bag, { order: 2 })[0].id, 0);
  assert.deepEqual(
    albumSlots(bag, { order: 3 })
      .slice(0, 3)
      .map((s) => s.id),
    [1, 0, 48],
  );
  assert.deepEqual(
    bag.map((d) => d.uid),
    [1, 2, 3, 4, 5, 6],
  );
});
