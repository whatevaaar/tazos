// El primer tiro de la partida no repite y un solo pulso (ADR 0009): la
// regla en los formatos y en el Club, qué cuenta como primer tiro, lo que se
// dice y las partidas guardadas de antes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createMatch } from "../src/match/encounter.js";
import { open } from "../src/match/engine.js";
import { makeFormat, NO_REPEAT, REPEAT } from "../src/match/format.js";
import { ready } from "../src/match/physics.js";
import { PULSE, round, scatter, take, wobble } from "../src/match/rules.js";
import { modes, play } from "../src/modes/index.js";
import * as tv from "../src/modes/canal99/canal.js";
import { keep, rewind } from "../src/modes/canal99/mods/vicky.js";
import { begin, match } from "../src/modes/club/run.js";
import { examen } from "../src/modes/club/examen.js";
import { VERSION_VIDAS } from "../src/modes/club/vidas.js";
import { HOW } from "../src/modes/club/view.js";
import { house } from "../src/modes/calle/view.js";
import { migrate } from "../src/save.js";
import { told } from "../src/hud.js";
import { mesa } from "./e2e/canal-mesas.js";
await ready;

const six = () => [0, 1, 2].map((id) => ({ id, k: 0 }));
const street = (first = 0) => round(six(), six(), false, first);
// Un tiro sin física: voltea `n` y el formato dice qué sigue.
function shot(m, format, n) {
  const who = m.turn,
    events = [];
  take(
    m,
    Array.from({ length: n }, (_, i) => i),
  );
  const next = format.after(m, who, n, {
    emit: (type) => events.push(type),
  });
  return { next, events };
}

for (const first of [0, 1])
  test(`la calle: abre ${first}, voltea y pasa; desde el segundo tiro se repite`, () => {
    const m = street(first),
      f = makeFormat({ kind: "street" });
    assert.deepEqual(shot(m, f, 2), { next: "go", events: ["opening"] });
    assert.equal(m.turn, 1 - first);
    assert.equal(m.won[first].length, 2, "lo que volteó es suyo");
    assert.deepEqual(shot(m, f, 1), { next: "go", events: [] });
    assert.equal(m.turn, 1 - first, "el segundo repite");
    shot(m, f, 0);
    shot(m, f, 1);
    assert.equal(m.turn, first, "y quien abrió también, ya después");
  });

test("un primer tiro fallado pasa el turno una vez, sin aviso", () => {
  const m = street(),
    f = makeFormat({ kind: "street" });
  assert.deepEqual(shot(m, f, 0), { next: "go", events: [] });
  assert.equal(m.turn, 1);
  assert.equal("opening" in m, false);
  shot(m, f, 1);
  assert.equal(m.turn, 1);
});

test("por turnos: el primer tiro gasta el turno y no deja tiro libre", () => {
  const e = { ...modes.calle.encounters.lola, format: tv.PLAY },
    m = createMatch(e, { table: Array(9).fill({ id: 1, k: 0 }), first: 0 }),
    f = makeFormat(tv.PLAY);
  shot(m, f, 2);
  assert.equal(m.turn, 1);
  assert.deepEqual(m.fmt.shots, [1, 0]);
  assert.equal(m.fmt.free, false);
  assert.equal(m.fmt.capped, false, "no es una racha");
  shot(m, f, 1);
  assert.equal(m.turn, 1);
  assert.equal(m.fmt.free, true, "el segundo tiro sí da tiro libre");
});

test("Tito ya va uno y uno: sus mangas no llevan la marca", () => {
  const { active: m } = mesa("tito", { opening: true });
  assert.equal("opening" in m, false);
});

test("una partida guardada antes de la regla repite como empezó", () => {
  const m = street(),
    f = makeFormat({ kind: "street" });
  delete m.opening;
  shot(m, f, 1);
  assert.equal(m.turn, 0);
  // Las de los guardados viejos no ganan la marca al cargar.
  const dir = new URL("./fixtures/saves/", import.meta.url);
  let seen = 0;
  for (const name of fs.readdirSync(dir).filter((n) => /^v\d/.test(n))) {
    const raw = JSON.parse(fs.readFileSync(new URL(name, dir), "utf8")),
      had = !!raw.active && "opening" in raw.active,
      s = migrate(raw);
    if (!s.active) continue;
    if (!had) seen++;
    assert.equal("opening" in s.active, had, name);
    if (s.active.mods) assert.ok(play(s.active).encounter, name);
  }
  assert.ok(seen >= 5);
});

test("un tiro que Rebobín borra vuelve a ser el primero", () => {
  const { active: m } = mesa("rocco", {
      opening: true,
      set: (m) => (m.mods.canal99.ad = "rebobin"),
    }),
    e = open(m, play(m)),
    miss = { x: 9, z: -3, p: 0.4, angle: 0.6, tilt: 0.5 };
  try {
    e.ready();
    e.run(e.throw(miss, null));
    assert.equal(m.turn, 0);
    assert.equal(m.opening, true);
    e.ready();
    assert.equal(e.run(e.throw(miss, null)).opening, false);
    assert.equal(m.turn, 1);
    assert.equal("opening" in m, false);
  } finally {
    e.close();
  }
});

test("un tiro que Vicky borra vuelve a ser el primero", () => {
  const { active: m } = mesa("chicas", {
    opening: true,
    set: (m) => (m.mods.canal99.turns = 2),
  });
  keep(m);
  delete m.opening;
  rewind(m, 0);
  assert.equal(m.opening, true);
});

test("cargar no es tirar: el siguiente tiro es el primero de la partida", () => {
  const { active: m } = mesa("gallo", { opening: true });
  tv.charge(m);
  assert.equal(m.turn, 1);
  assert.equal(m.opening, true);
});

test("el Club: quien abre pasa el turno aunque capture; el segundo tiro comprado se guarda", () => {
  const start = (extra) => {
    const s = { bag: [], next: 1 };
    begin(s, { seed: 3, revision: VERSION_VIDAS });
    const m = match(s);
    Object.assign(m.examen, extra);
    return m;
  };
  const play = (m, n) => {
    const who = m.turn,
      ids = m.table.flatMap((d, i) => (d.owner !== who ? [i] : [])).slice(0, n),
      events = [];
    take(m, ids);
    examen.onResolve(m, {
      ...{ who, n, snap: () => m.positions, at: () => [] },
      emit: (type) => events.push(type),
    });
    return events;
  };
  const m = start();
  assert.equal(m.opening, true);
  assert.ok(play(m, 1).includes("opening"));
  assert.equal(m.turn, 1);
  play(m, 0);
  assert.equal(m.turn, 0);
  play(m, 1);
  assert.equal(m.turn, 0, "desde ahí repite");
  const k = start({ repetir: true });
  play(k, 0);
  assert.equal(k.turn, 1);
  assert.equal(k.examen.repetir, true, "no se gasta en el primer tiro");
  play(k, 0);
  play(k, 0);
  assert.equal(k.turn, 0);
  assert.equal(k.examen.repetir, false);
});

test("se dice igual donde se explican las reglas, y cuando pasa", () => {
  for (const t of [house(false).rule, tv.format("pancho"), HOW])
    assert.ok(t.includes(REPEAT), t);
  assert.ok(!tv.format("tito").includes(REPEAT));
  const named = (i) => ["Ana", "Beto"][i];
  assert.equal(
    told({ turn: 1 }, 2, true, () => "Lola"),
    NO_REPEAT + " · +2",
  );
  assert.equal(
    told({ turn: 1, duo: ["Ana", "Beto"] }, 1, true, named),
    NO_REPEAT + " · +1 · Le toca a Beto · pásale el teléfono",
  );
  assert.equal(told({ turn: 0 }, 1, false, named), "Vuelves a tirar · +1");
});

test("un solo pulso: a fuerza media manda la mano y pegar fuerte cuesta", () => {
  // Radio de un tazo: 1. La ventana plena del borde mide 0.13 a cada lado.
  assert.ok(wobble(0.6) < 0.08);
  assert.ok(wobble(1) > 4 * wobble(0.6));
  assert.ok(PULSE.base > 0);
  const rand = () => 0.5;
  assert.deepEqual(
    scatter(0, 0, 0.6, rand).map((v) => Math.abs(v) / wobble(0.6)),
    scatter(0, 0, 1, rand).map((v) => Math.abs(v) / wobble(1)),
  );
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
