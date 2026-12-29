// El medidor del pulso (tools/pulse.js, ADR 0009): que el dedo simulado haga
// lo que el gesto del juego, que la cuenta de cuánto pesa el azar sea la
// correcta con casos de respuesta conocida, y que la misma semilla dé lo
// mismo. Las cifras del juego las revisa `npm run balance`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  against,
  hands,
  match,
  meant,
  opener,
  shares,
  weight,
} from "../tools/pulse.js";
import { DRY } from "../src/match/rules.js";
import { seeded } from "../src/rng.js";

// Una mano sin error: cae donde quiere.
const EXACT = { off: 0, speed: 0, start: 0 };
const pile = (n, x = 0, z = 0) =>
  Array.from({ length: n }, (_, i) => ({ x, y: 0.091 + 0.182 * i, z, r: 1 }));
const near = (a, b, by, what) =>
  assert.ok(Math.abs(a - b) <= by, `${what}: ${a} y no ${b}`);

test("una mano exacta cae en el borde cercano del de arriba, a fuerza media y medio canto", () => {
  const tables = {
    torre: pile(6),
    "torre a un lado": [...pile(4, 1.6, -1), ...pile(1, -1.8, 1.2)],
    // El blanco queda arriba en la pantalla: el dedo recorre más.
    "lejos, al fondo": [...pile(3, -1, -2.6), ...pile(1, 1, 2.8)],
    "cerca de la mano": [...pile(1, 0, -2.6), ...pile(3, 0.5, 2.6)],
  };
  for (const [name, pts] of Object.entries(tables)) {
    const top = pts.reduce((a, b) => (b.y > a.y ? b : a)),
      t = meant(EXACT, pts, seeded(5));
    // Lo que el dedo se va de lado mientras acomoda el agarre (16 px) no
    // cuenta para la mira, igual que en el juego.
    near(t.x, top.x, 0.02 + 0.05 * Math.abs(top.x), name + " x");
    near(t.z, top.z + 0.87 * top.r, 0.02, name + " z");
    near(t.p, 0.62, 0.01, name + " fuerza");
    near(t.tilt, 0.74, 0.01, name + " canto");
    assert.equal(t.kind, 0);
    assert.equal(t.pos.y, 12, "sale de la mano");
  }
});

test("la mano que más falla dispersa más, y ninguna se queda sin tirar", () => {
  const wide = (who) => {
    const r = seeded(9),
      xs = Array.from({ length: 300 }, () => meant(who, pile(6), r).x);
    return Math.sqrt(xs.reduce((a, x) => a + x * x, 0) / xs.length);
  };
  const [casual, bueno, experto] = ["casual", "bueno", "experto"].map(wide);
  assert.ok(casual > bueno && bueno > experto, "de casual a experto");
  // 1.25 px de mira por px de dedo, a 62.4 px por radio.
  near(experto, (hands.experto.off * 1.25) / 62.4, 0.02, "experto");
  // Un dedo que casi siempre se queda corto vuelve a intentarlo.
  const t = meant({ off: 90, speed: 0.4, start: 30 }, pile(6), seeded(2));
  assert.ok(Number.isFinite(t.x + t.z + t.p));
});

test("cuánto pesa el azar: casos de respuesta conocida", () => {
  // Solo azar: cada intento reparte igual y todos promedian lo mismo.
  const luck = Array.from({ length: 4 }, () =>
    Array.from({ length: 3 }, () => [0, 2, 0, 2]),
  );
  assert.deepEqual(shares(luck), { luck: 1, hand: 0, table: 0 });
  // Solo la mano: el mismo gesto siempre da lo mismo.
  const hand = Array.from({ length: 4 }, () => [
    [0, 0],
    [2, 2],
  ]);
  assert.deepEqual(shares(hand), { luck: 0, hand: 1, table: 0 });
  // Solo la mesa.
  const table = [0, 1, 2].map((v) => [
    [v, v],
    [v, v],
  ]);
  assert.deepEqual(shares(table), { luck: 0, hand: 0, table: 1 });
  // Nada cambia nada: no divide entre cero.
  assert.equal(
    shares([
      [
        [1, 1],
        [1, 1],
      ],
      [
        [1, 1],
        [1, 1],
      ],
    ]).luck,
    0,
  );
});

test("cuánto pesa el azar: recupera una mezcla sembrada", () => {
  const r = seeded(31),
    normal = (sd) =>
      sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()),
    rows = Array.from({ length: 300 }, () => {
      const t = normal(1);
      return Array.from({ length: 10 }, () => {
        const h = t + normal(2);
        return Array.from({ length: 8 }, () => h + normal(1));
      });
    }),
    s = shares(rows);
  // Varianzas 1 (mesa), 4 (mano) y 1 (azar), de 6.
  near(s.table, 1 / 6, 0.04, "mesa");
  near(s.hand, 4 / 6, 0.04, "mano");
  near(s.luck, 1 / 6, 0.02, "azar");
});

test("la misma partida sale igual, otra no, y el segundo siempre tira", () => {
  const a = match("bueno", 3);
  assert.deepEqual(match("bueno", 3), a);
  assert.notDeepEqual(match("bueno", 4), a);
  assert.equal(a.first, 1, "se turnan para abrir");
  for (const who of ["casual", "experto"]) {
    const r = against(who, 4);
    assert.equal(r.unthrown, 0);
    assert.ok(r.hit > 0 && r.hit <= 1 && r.wins >= 0 && r.wins <= 1);
  }
  const seen = [];
  match("casual", 0, {
    mirror: true,
    each: (m, intent) => seen.push([m.turn, intent.kind]),
  });
  assert.ok(seen.length > 0);
  assert.ok(seen.every(([turn, kind]) => turn === 0 && kind === 0));
  const share = opener("casual", 6);
  assert.ok(share >= 0 && share <= 1);
});

test("si nadie voltea, la torre se vuelve a juntar y la partida termina", () => {
  const clumsy = { off: 45, speed: 0.3, start: 30 },
    seen = [],
    g = match(clumsy, 1, {
      mirror: true,
      each: (m) => seen.push([m.dry ?? 0, m.table.length]),
    });
  assert.ok(g.shots[0] + g.shots[1] > 12, "falla mucho");
  // La última chapa sola espera un fallo más y vuelve a su dueño.
  assert.ok(
    seen.every(([dry, left]) => dry < DRY || left === 1),
    "nunca sigue tras una sequía completa",
  );
  // Se juntó al menos una vez: la cuenta de fallos vuelve a cero sin que
  // nadie se haya llevado una chapa.
  assert.ok(
    seen.some(
      ([dry, left], i) => i && left === seen[i - 1][1] && dry < seen[i - 1][0],
    ),
    "la torre se juntó",
  );
  assert.ok(g.won[0] + g.won[1] >= 5, "se reparten las chapas");
});

test("el peso del azar en mesas de verdad es una parte, y se repite", () => {
  const small = { tables: 2, strokes: 3, shakes: 3 },
    w = weight("casual", small);
  assert.ok(w >= 0 && w <= 1);
  assert.equal(weight("casual", small), w);
});
