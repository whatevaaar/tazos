// Las partidas de balance en hilos (tools/duels.js): cada trabajo tiene su
// propio tramo de azar y parar antes no cambia la respuesta.
import { test } from "node:test";
import assert from "node:assert/strict";
import { duel, GATES, judge, sample, stream } from "../tools/duels.js";
import { reseed } from "../tools/balance.js";

test("los trabajos no comparten azar: empiezan a cien mil sorteos", () => {
  let s = stream(0);
  for (let i = 0; i < 1e5; i++) s = (s * 16807) % 2147483647;
  assert.equal(stream(1), s);
  const all = Array.from({ length: 400 }, (_, k) => stream(15 * k));
  assert.equal(new Set(all).size, all.length);
});

test("parar cuando ya se sabe da lo mismo que jugar hasta el final", () => {
  const same = (a, of, read) => {
    for (let k = 0; k < 4; k++) {
      reseed(stream(k));
      const whole = duel(a, "lola", 1);
      reseed(stream(k));
      const short = duel(a, "lola", 1, undefined, of);
      assert.equal(read(short), read(whole), a + " " + k);
      assert.ok(short.shots <= whole.shots);
    }
  };
  same("novato", "streak", (r) => r.chain3[1]);
  same("recto", "win", (r) => r.wins[0]);
});

test("el resultado no depende de cuántos hilos haya, y no pierde partidas", async () => {
  const gates = [
      { a: "novato", b: "lola", of: "streak", games: 8 },
      { a: "recto", b: "lola", of: "win", games: 8 },
      { a: "novato", b: "memo", of: "shots", games: 4 },
      { a: "novato", of: "hit", games: 4 },
    ],
    one = await sample(gates, 1, 4);
  assert.deepEqual(await sample(gates, 3, 4), one);
  assert.deepEqual(
    one.slice(0, 3).map((r) => r.n),
    [8, 8, 4],
  );
  // Tiros por partida y tiros que voltean: del tamaño que toca.
  assert.ok(one[2].hits > 4 * 6 && one[3].n > 4 * 6);
  assert.ok(one[3].hits < one[3].n / 2);
  // Seguir desde donde se quedó da lo mismo que jugarlas todas.
  const [half] = await sample([{ ...gates[0], games: 4 }], 1, 4),
    [rest] = await sample([{ ...gates[0], from: 4 }], 1, 4);
  assert.equal(half.hits + rest.hits, one[0].hits);
  // Cada trabajo por su cuenta suma lo mismo.
  const own = [0, 1].map((k) => {
    reseed(stream(k));
    return duel("novato", "lola", 4, undefined, "streak").chain3[1];
  });
  assert.equal(one[0].hits, own[0] + own[1]);
});

test("un control solo sigue si su primera muestra pasa del límite, y decide con todas", async () => {
  const gate = { a: "experto", b: "chuy", of: "shots", looks: [2, 4] },
    [low, high] = await judge(
      [
        { ...gate, limit: 1000 },
        { ...gate, limit: 1 },
      ],
      2,
      2,
    );
  assert.deepEqual([low.ok, low.n], [true, 2]);
  assert.deepEqual([high.ok, high.n], [false, 4]);
  assert.match(low.text, /^\d+\.\d tiros por partida$/);
  // El segundo juega su propio tramo de azar, y al seguir no repite partidas.
  const [all] = await sample([{ ...gate, slot: 1, games: 4 }], 1, 2);
  assert.equal(high.rate, all.hits / all.n);
});

test("con lo que da el juego hoy, ningún control sale en rojo por azar 1 de cada 100", () => {
  const Z = 2.33; // cola de 1 % de la normal
  for (const [id, g] of Object.entries(GATES)) {
    if (g.of === "shots") continue; // no es una proporción
    // «hit» cuenta tiros, y esa mano hace unos 13 por partida.
    const n = g.looks[1] * (g.of === "hit" ? 12 : 1),
      error = Math.sqrt((g.now * (1 - g.now)) / n);
    assert.ok(g.now + Z * error <= g.limit, id);
    assert.ok(g.looks[0] < g.looks[1], id);
  }
});
