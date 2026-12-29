// Refresco Relámpago (src/modes/canal99/mods/refresco.js): dos turnos por la
// casa. Las reglas a solas; con la física, en tools/campaign.js.
import test from "node:test";
import assert from "node:assert/strict";
import * as tv from "../src/modes/canal99/canal.js";
import { ultimo } from "../src/modes/canal99/cuenta.js";
import { episode } from "../src/modes/canal99/encounters.js";
import { TURNS } from "../src/modes/canal99/mods/refresco.js";

const on = (ep = "rocco") => {
  const m = episode({ id: 1, seed: 9, eps: [ep, "tito"], at: 0 });
  m.turn = 0;
  m.mods.canal99.ad = "refresco";
  return m;
};
// Un tiro ya resuelto por take(): quién, cuántas volteó.
const tira = (m, who, n) => {
  m.turn = n ? who : 1 - who;
  if (n) m.won[who].push(...m.table.splice(0, n));
  return tv.resolve(m, who, n);
};

test("dos turnos no gastan tiro, falles o no, y el tercero sí", () => {
  const m = on();
  delete m.opening;
  assert.equal(TURNS, 2);
  for (const left of [1, 0]) {
    tira(m, 0, 0);
    assert.equal(m.turn, 1, "un fallo sí pasa el turno: no es Rebobín");
    assert.ok(m.mods.refresco.gift);
    assert.equal(m.mods.refresco.left, left);
    assert.equal(m.fmt.shots[0], 0);
    assert.equal(m.mods.canal99.ad, null, "se gasta con el primero");
    tira(m, 1, 0);
    assert.equal(m.mods.refresco.gift, false, "el del rival cuenta");
  }
  tira(m, 0, 0);
  assert.equal(m.mods.refresco.gift, false);
  assert.equal(m.fmt.shots[0], 1);
});

test("un tiro ganado al voltear no gasta el regalo: espera a tu turno", () => {
  const m = on();
  delete m.opening;
  m.fmt.free = true;
  tira(m, 0, 0);
  assert.equal(m.mods.canal99.ad, "refresco");
  assert.equal(m.mods.refresco.gift, false);
  tira(m, 1, 0);
  // El turno gratis voltea: el tiro que ganas sigue siendo tu turno 1.
  assert.equal(tira(m, 0, 1), "go");
  assert.ok(m.mods.refresco.gift);
  assert.deepEqual(tv.turnOf(m), { n: 1, free: true, extra: 1 });
  assert.equal(m.mods.refresco.left, 1);
  tira(m, 0, 0);
  assert.equal(m.mods.refresco.left, 1, "el extra tampoco gasta el segundo");
});

test("el primer tiro de la partida no repite, tampoco de regalo (ADR 0009)", () => {
  const m = on();
  assert.equal(m.opening, true);
  tira(m, 0, 1);
  assert.equal(m.turn, 1, "voltea y pasa el turno");
  assert.equal(m.won[0].length, 1);
  assert.equal(m.mods.refresco.left, 1);
  assert.equal(m.fmt.shots[0], 0);
});

test("dos turnos más que el rival, y el cierre anticipado los respeta", () => {
  const m = on("pancho"),
    thrown = [0, 0];
  for (let i = 0; i < 40; i++) {
    const who = m.turn;
    thrown[who]++;
    if (tira(m, who, 0) !== "go") break;
  }
  assert.deepEqual(thrown, [tv.SIDE + TURNS, tv.SIDE]);
  // Mientras te quede un turno, toda la mesa está a tu alcance; sin
  // ninguno, nada: el regalo necesita un tiro para salir.
  const e = on("pancho");
  e.turn = 1;
  e.fmt.shots = [tv.SIDE - 1, 2];
  assert.equal(tv.reach(e, 0), e.table.length);
  e.fmt.shots = [tv.SIDE, 2];
  assert.equal(tv.reach(e, 0), 0);
});

test("con turnos gratis por delante no es tu último tiro", () => {
  const m = on();
  delete m.opening;
  m.fmt.shots = [tv.SIDE - 1, tv.SIDE - 1];
  assert.equal(ultimo(m), false);
  tira(m, 0, 0);
  tira(m, 1, 0);
  assert.equal(ultimo(m), false, "queda el segundo");
  tira(m, 0, 0);
  m.turn = 0;
  assert.equal(ultimo(m), true);
});

test("una partida guardada antes: la que lo traía puesto da los dos", () => {
  const vieja = JSON.parse(JSON.stringify(on()));
  delete vieja.opening;
  assert.deepEqual(vieja.mods.refresco, { gift: false }, "la forma de antes");
  tira(vieja, 0, 0);
  assert.equal(vieja.mods.refresco.left, 1);
  // La que ya lo había gastado no gana otro.
  const usada = JSON.parse(JSON.stringify(on()));
  delete usada.opening;
  usada.mods.canal99.ad = null;
  usada.mods.refresco = { gift: true };
  tira(usada, 0, 0);
  assert.equal(usada.mods.refresco.gift, false);
  assert.equal(usada.fmt.shots[0], 1);
  // Y a medio usar, no vuelve a su lugar.
  const s = { progress: { canal99: { tour: {} } } };
  assert.equal(tv.unspent(s, vieja), null);
});
