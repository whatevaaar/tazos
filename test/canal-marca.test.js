// Lentes Rayos X: la marca (src/modes/canal99/marca.js) y el tiro que se
// arrima a ella (mods/rayos.js). La geometría a solas y, con la física de
// verdad, que pegarle a la marca voltea: una ayuda que enseña un tiro malo es
// peor que no tenerla.
import test from "node:test";
import assert from "node:assert/strict";
import { episode } from "../src/modes/canal99/encounters.js";
import { shows } from "../src/modes/canal99/canal.js";
import { corrige, marca, MARCA } from "../src/modes/canal99/marca.js";
import { turn } from "../src/match/camera.js";
import { open } from "../src/match/engine.js";
import { LIP, ready, TILT } from "../src/match/physics.js";
import { modes, play } from "../src/modes/index.js";
import { seeded } from "../src/rng.js";
import { hands } from "../tools/campaign.js";
await ready;
const { rayos } = modes.canal99.modifiers;

const chapa = (x, y, z, r = 1) => ({ x, y, z, r });
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test("la marca: el canto de este lado de la de más arriba", () => {
  const torre = [chapa(0, 0.1, 0), chapa(0, 0.3, 0), chapa(2.5, 0.1, 0)],
    m = marca(torre, [{}, {}, {}]);
  assert.equal(m.i, 1);
  cerca(m.x, 0);
  cerca(m.z, MARCA.canto);
  assert.equal(marca([], []), null);
  // Al girar la cámara, «este lado» es el tuyo.
  for (const yaw of [0.7, -2, Math.PI]) {
    const g = marca(torre, [{}, {}, {}], yaw),
      visto = turn({ x: g.x, y: 0, z: g.z }, yaw);
    cerca(visto.x, 0);
    cerca(visto.z, MARCA.canto);
  }
  // Una jumbo tiene su canto más lejos.
  cerca(marca([chapa(0, 0.1, 0, 1.31)], [{}]).z, 1.31 * MARCA.canto);
});

test("la marca: no una tapada, ni una con escudo si hay otra, ni la estorbada", () => {
  const juntas = [chapa(0, 0.1, 0), chapa(0.4, 0.3, 0)];
  assert.equal(marca(juntas, [{}, {}]).i, 1, "la de abajo está tapada");
  const sueltas = [chapa(0, 0.1, 0), chapa(3, 0.1, 0)];
  assert.equal(marca(sueltas, [{ shield: true }, {}]).i, 1);
  assert.equal(marca(sueltas, [{ shield: true }, { shield: true }]).i, 0);
  // Otra enfrente, pegada a su canto: mejor la que tiene el lado libre.
  const fila = [chapa(0, 0.1, 0), chapa(0, 0.1, 2.05)];
  assert.equal(marca(fila, [{}, {}]).i, 1);
});

test("corrige: cerca se arrima, lejos se queda como iba", () => {
  const m = { i: 0, x: 0.5, z: 0.86 },
    pega = corrige({ x: 1.2, z: 1.4, tilt: 0.1 }, m);
  assert.deepEqual([pega.x, pega.z], [m.x, m.z]);
  cerca(pega.tilt, MARCA.tilt - MARCA.holgura);
  assert.equal(corrige({ x: 0.5, z: 0.9, tilt: 0.8 }, m).tilt, 0.8);
  cerca(
    corrige({ x: 0.5, z: 0.9, tilt: 1.2 }, m).tilt,
    MARCA.tilt + MARCA.holgura,
  );
  // El tiro va al borde: con el agarre del martillazo también sale clásico.
  assert.equal(
    corrige({ x: 0.5, z: 0.9, tilt: 0.2, stroke: 0.88 }, m).stroke,
    0,
  );
  assert.equal(corrige({ x: 3, z: 0.86, tilt: 0.7 }, m), null);
  assert.equal(corrige({ x: 0, z: 0, tilt: 0.7 }, null), null);
  // El lugar de la marca está donde el canto muerde (physics.js).
  assert.ok(MARCA.canto >= LIP[1] && MARCA.canto <= LIP[2]);
  assert.ok(MARCA.tilt >= TILT[1] && MARCA.tilt <= TILT[2]);
});

// Mesas de verdad: la pila de cada programa y cómo queda tras unos tiros.
function mesas() {
  const out = [];
  for (const [k, ep] of Object.keys(shows).entries()) {
    const m = episode({ id: 1, seed: 900 + 37 * k, eps: [ep], at: 0 }),
      e = open(m, play(m)),
      r = seeded(50 + k);
    for (let tiro = 0; tiro < 5 && m.table.length > 2; tiro++) {
      e.ready();
      out.push(JSON.stringify(m));
      const [t] = e.pieces().sort((a, b) => b.y - a.y),
        p = 0.5 + 0.3 * r(),
        intent = { x: t.x + r() - 0.5, z: t.z + 0.4 + 0.6 * r(), p, tilt: 0.7 };
      if (e.run(e.throw(intent, null)).next !== "go") break;
    }
    e.close();
  }
  return out;
}
// Cuántas voltea un tiro en esa mesa. ad: con Rayos X puesto.
function voltea(mesa, tiro, r, ad = null) {
  const m = JSON.parse(mesa);
  Object.assign(m, { turn: 0 });
  m.mods.canal99.ad = ad;
  const e = open(m, play(m));
  e.ready(true);
  const params = e.throw(tiro(e.pieces(), m), r),
    n = e.run(params).n;
  e.close();
  return { n, params, ad: m.mods.canal99.ad };
}

test("Rayos X solo sostiene el tiro que cayó cerca de su marca", () => {
  const m = episode({ id: 1, seed: 9, eps: ["rocco", "tito"], at: 0 }),
    tiro = (x, z) =>
      rayos.onAim(m, { x, z, tilt: 1 }, 0, () => [chapa(0, 0, 0)]);
  m.mods.canal99.ad = "rayos";
  tiro(4, 4);
  assert.equal(rayos.steady(m, 0), false);
  tiro(0, 1);
  assert.equal(rayos.steady(m, 0), true);
  assert.equal(rayos.onThrow(m, 0).fijo, true);
  assert.equal(rayos.steady(m, 0), false, "se gastó");
});

test("la marca dice la verdad: pegarle voltea casi siempre, y mucho más que un tiro típico", () => {
  const todas = mesas(),
    r = seeded(7),
    mix = ([a, b]) => a + (b - a) * r(),
    mano = hands.novato;
  assert.ok(todas.length >= 30, String(todas.length));
  const bueno = todas.map(
      (x) =>
        voltea(x, (pts, m) => ({ ...marca(pts, m.table), p: 0.65, tilt: 0.73 }))
          .n > 0,
    ),
    tipico = (pts) => {
      const [x, z] = mano.aim(
        pts.reduce((a, b) => (b.y > a.y ? b : a)),
        r,
      );
      return { x, z, p: mix(mano.power), tilt: mix(mano.tilt) };
    },
    sin = todas.flatMap((x) => [0, 1].map(() => voltea(x, tipico, r).n > 0)),
    con = todas.flatMap((x) =>
      [0, 1].map(
        () =>
          voltea(
            x,
            (pts, m) => ({ ...tipico(pts), ...marca(pts, m.table) }),
            r,
            "rayos",
          ).n > 0,
      ),
    ),
    parte = (l) => l.filter(Boolean).length / l.length;
  // Un buen tiro a la marca: casi todos (escudos aparte, el primer golpe
  // solo los rompe).
  assert.ok(parte(bueno) >= 0.85, "buen tiro a la marca " + parte(bueno));
  // La misma mano de novato, con y sin: por lo menos el doble.
  assert.ok(
    parte(con) >= 2 * parte(sin) && parte(con) - parte(sin) >= 0.2,
    `novato: ${parte(sin)} sin, ${parte(con)} con la marca`,
  );
});

test("Rayos X: cae justo en la marca, sin temblor y girada la cámara; se gasta igual si fallas", () => {
  const [mesa] = mesas();
  for (const yaw of [0, 0.9]) {
    let vista = null;
    const { params, ad } = voltea(
      mesa,
      (pts, m) => {
        vista = marca(pts, m.table, yaw);
        const a = turn({ x: vista.x, y: 0, z: vista.z }, yaw);
        return { x: a.x + 0.5, z: a.z - 0.4, p: 0.9, tilt: 0.73, yaw };
      },
      seeded(3),
      "rayos",
    );
    cerca(params.x, vista.x);
    cerca(params.z, vista.z);
    assert.equal(ad, null);
  }
  // Lejos de la marca es un tiro cualquiera: tiembla, y el regalo se va.
  const lejos = (ad) =>
      voltea(
        mesa,
        () => ({ x: 2.8, z: 2.8, p: 0.9, tilt: 0.5 }),
        seeded(3),
        ad,
      ),
    [a, b] = [lejos("rayos"), lejos(null)];
  assert.deepEqual(a.params, b.params);
  assert.equal(a.ad, null);
});
