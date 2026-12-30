import test from "node:test";
import assert from "node:assert/strict";
import { lab, normal, ready } from "../src/match/physics.js";
import { still } from "../src/match/flight.js";
import { grip, REST_Y } from "../src/match/gesture.js";
import { GRIP, MUERDE, stroke, tecnica } from "../src/match/stroke.js";
import { elige, lee } from "../src/match/tecnica.js";
import { TILT } from "../src/match/physics.js";
import { cpu } from "../src/match/rules.js";
import { createMatch, open } from "../src/match/engine.js";
import { drill } from "../src/match/practice.js";
import { encounters } from "../src/modes/calle/encounters.js";
import { rivals } from "../src/modes/calle/rivals.js";
import { seeded } from "../src/rng.js";
await ready;
const tiltAt = (y) => grip(195, y * 844, 390, 844).tilt;
const hammer = [0, 0.8, tiltAt(0.69)],
  classic = [0.86, 0.7, 0.62],
  sweep = [0.6, 0.86, tiltAt(0.85)];
test("La aceleración matiza el agarre sin cruzar de técnica", () => {
  const fast = [{ v: 0.4 }, { v: 1.8 }];
  assert.ok(stroke(hammer[2], fast) > stroke(hammer[2]));
  assert.equal(stroke(tiltAt(0.742), fast), 0);
  assert.ok(stroke(sweep[2], fast) < 0);
  assert.equal(
    stroke(tiltAt(0.85)),
    stroke(grip(200, 850, 400, 1000).tilt),
    "da lo mismo en otra pantalla",
  );
});
function result(n, [z, p, t], spots, first = false) {
  const g = lab(n, [], undefined, spots);
  try {
    const b = g.shoot(0, 0, z, p, 0, t, undefined, false, stroke(t), first);
    for (let i = 0; i < 2400; i++) {
      g.advance();
      if (i > 101 && b.isEnabled() && still(b)) b.setEnabled(false);
      if (!b.isEnabled() && g.pieces.every(still))
        return g.pieces.filter((d) => normal(d) < 0).length;
    }
    assert.fail("El tiro no se detuvo");
  } finally {
    g.w.free();
  }
}
test("La precisión conserva toda la zona que muerde; el barrido va bajo la chapa", () => {
  // El pulgar en reposo no es de ninguna técnica.
  assert.equal(stroke(tiltAt(REST_Y)), 0);
  for (let t = TILT[1]; t <= GRIP.lower; t += 0.01)
    assert.equal(stroke(t), 0, "sin técnica en " + t.toFixed(2));
  assert.ok(GRIP.lower >= TILT[2]);
  // La chapa plana mide 0.124 del ancho: 48 px de 390 y 40 de 320.
  for (const [W, H] of [
    [390, 844],
    [320, 568],
  ]) {
    const borde = REST_Y * H + 0.124 * W;
    assert.equal(tecnica(stroke(grip(W / 2, borde, W, H).tilt)), "precision");
    assert.equal(tecnica(stroke(grip(W / 2, 0.85 * H, W, H).tilt)), "barrido");
  }
  // El paso es gradual y cada quien llega entero a donde lo pinta el medidor.
  let antes = stroke(0.14);
  for (let t = 0.14; t <= 1.24; t += 0.01) {
    const s = stroke(t);
    assert.ok(s <= antes && antes - s < 0.09, "salta en " + t.toFixed(2));
    antes = s;
  }
  const [arriba, abajo] = [MUERDE.martillo, MUERDE.barrido].map((m) => m.tilt);
  assert.ok(arriba.every((t) => stroke(t) > 0.7));
  assert.ok(abajo.every((t) => stroke(t) < -0.7));
});
test("Donde el medidor pinta verde, el tiro al borde voltea", () => {
  for (const t of [TILT[1], 0.65, 0.75, 0.85, GRIP.lower])
    for (const n of [1, 2, 6])
      assert.ok(result(n, [0.86, 0.66, t]) > 0, n + " " + t);
});
test("Martillazo: tres de la torre si entra al centro y fuerte, o nada", () => {
  for (const n of [5, 6]) {
    assert.equal(result(n, hammer), 3);
    assert.equal(result(n, classic), 2);
    // El fallo es de la mano: descentrado o flojo.
    assert.equal(result(n, [0.4, 0.8, hammer[2]]), 0);
    assert.equal(result(n, [0, 0.62, hammer[2]]), 0);
  }
  assert.equal(result(1, hammer), 0);
  assert.equal(result(1, classic), 1);
  assert.equal(result(6, sweep), 0);
});
test("Al abrir, la torre recién armada aguanta: el martillazo voltea dos a lo más", () => {
  let mas = 0;
  for (const p of [0.7, 0.8, 0.9, 1])
    for (const t of [0.14, 0.25, 0.35, 0.42])
      for (const z of [0, 0.15, 0.3])
        mas = Math.max(mas, result(6, [z, p, t], undefined, true));
  assert.equal(mas, 2);
});
test("Barrido necesita contactos reales en la línea de tiro", () => {
  const row = [0, -2.6, -5.2].map((z) => ({ x: 0, z, level: 0 }));
  assert.ok(result(3, sweep, row) > result(3, classic, row));
  assert.equal(
    result(
      3,
      sweep,
      row.map((q, i) => ({ ...q, x: i * 4 })),
    ),
    1,
  );
});
const torre = (n, x = 0, z = 0) =>
    Array.from({ length: n }, (_, i) => ({ x, y: 0.09 + 0.182 * i, z, r: 1 })),
  fila = [...torre(1, 0, -2.4), ...torre(1, 0.3, 0), ...torre(1, 0, 2.3)];
test("Lee la mesa: torre, fila y sueltas, desde los dos lados", () => {
  assert.equal(lee(torre(5), 1).alto, 5);
  assert.equal(lee(torre(5), 1).fila, undefined);
  assert.equal(lee(fila, 1).fila, fila[0], "el rival entra por el fondo");
  assert.equal(lee(fila, -1).fila, fila[2], "tú, por tu lado");
  assert.equal(lee([...torre(1, -2), ...torre(1, 2)], 1).fila, undefined);
});
test("Cada rival tira lo suyo, y eso lo dicen sus datos", () => {
  const de = (who, pts, abre = false) =>
    elige(pts, rivals[who].style.tecnicas, { abre }).tiro;
  for (const who of ["memo", "lola"]) {
    assert.equal(rivals[who].style.tecnicas, undefined);
    for (const pts of [torre(6), fila, torre(1)])
      assert.equal(cpu(pts, seeded(3), rivals[who].style).length, 5);
  }
  assert.equal(de("tono", torre(6), true), "martillo", "hasta para abrir");
  assert.equal(de("tono", torre(1)), "precision");
  assert.equal(de("rebe", torre(6)), "precision");
  assert.equal(de("rebe", fila), "barrido");
  assert.equal(de("rebe", torre(1)), "barrido");
  assert.equal(de("chuy", torre(6), true), "precision", "abrir así no rinde");
  assert.equal(de("chuy", torre(4)), "martillo");
  assert.equal(de("chuy", fila), "barrido");
  assert.equal(de("chuy", torre(2)), "precision");
});
test("Saber una técnica no cambia cuánto azar gasta el rival", () => {
  const cuenta = (style) => {
    let n = 0;
    const r = seeded(4);
    cpu(torre(6), () => (n++, r()), style);
    return n;
  };
  assert.equal(cuenta(rivals.tono.style), cuenta(rivals.memo.style));
});
test("El tiro guardado conserva la técnica y repite lo mismo", () => {
  const e0 = encounters.tono,
    m = createMatch(e0, {
      table: Array.from({ length: 6 }, () => ({ id: 0, k: 0 })),
      first: 1,
    }),
    e = open(m, { encounter: e0 });
  let otra;
  try {
    e.ready();
    const intent = e.cpu({ rand: seeded(8) });
    assert.ok(intent.stroke > 0, "Toño abre a martillazo");
    const save = JSON.parse(JSON.stringify(e.throw(intent, null)));
    assert.equal(save.stroke, intent.stroke);
    assert.equal(save.first, true);
    const guardada = structuredClone({ ...m, pending: save });
    otra = open(guardada, { encounter: e0 });
    assert.deepEqual(otra.run(guardada.pending), e.run(save));
    // Ya no es el primer tiro.
    assert.equal(
      e.throw({ x: 0, z: 0, p: 0.8, tilt: 0.2, stroke: 0.88 }).first,
      undefined,
    );
  } finally {
    e.close();
    otra?.close();
  }
});
test("Calentar solo pregunta lo que ya te explicaron", () => {
  const dice = (sabe) => [0, 1, 2].map((i) => drill(i, sabe).label);
  assert.ok(!/arriba y remata|barre/.test(dice(0).join()));
  assert.match(dice(1)[0], /remata al centro/);
  assert.ok(!/barre/.test(dice(1).join()));
  assert.match(dice(2)[1], /barre/);
  assert.equal(drill(1, 2).mods[0].world().spots.length, 5);
  assert.equal(drill(3, 2).label, drill(0, 2).label);
});
