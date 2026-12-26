// Refactor F1 · golden de partidas de Canal 99 (campaign.js).
//
// Juega con semilla fija una muestra de programas (los ocho shows, las tres
// manos, los cinco comerciales) y un sábado entero, y compara contra
// fixtures/golden/campaign.json: quién gana, tiros, volteos, tazos ganados,
// comerciales, mangas de Tito y un hash del estado final completo (mesa,
// posiciones, canal). F3 va a mover el motor de partida a un módulo
// compartido: este test tiene que dar idéntico antes y después.
//
// Si un cambio de reglas o de física es intencional, se regenera con
//   UPDATE_GOLDEN=1 node --test golden.test.js
// y el diff del JSON es parte de la revisión del PR.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import * as tv from "./canal.js";
import { play, saturday, account } from "./campaign.js";

const file = new URL("./fixtures/golden/campaign.json", import.meta.url);
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (v) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const HANDS = ["novato", "aprendiz", "experto"];
const ADS = ["dinamita", "pegatodo", "rayos", "rebobin", "refresco"];
// Programaciones (después de la primera) que entre las dos traen los
// ocho programas.
const SEEDS = [11, 44];
const tazo = (d) =>
  d.id + ":" + d.k + (d.holo ? "h" : "") + (d.copy ? "c" : "");

function matches() {
  const out = [];
  let n = 0;
  for (const seed of SEEDS) {
    const eps = tv.lineup({ tours: 1, last: null }, seed);
    for (let at = 0; at < eps.length; at++, n++) {
      const who = HANDS[n % 3],
        t = { id: 1, seed, eps, at, ad: ADS[(n * 2) % 5] },
        ad = t.ad,
        m = play(t, { who, r: rng(seed * 31 + at), tour: t });
      out.push({
        seed,
        ep: eps[at],
        who,
        ad,
        first: m.first,
        winner: m.canal.winner,
        shots: m.stats.shots,
        flips: m.stats.flips,
        used: m.stats.ad,
        adFlips: m.stats.adFlips,
        fired: m.stats.fired,
        mangas: m.stats.mangas,
        won: m.won.map((side) => side.map(tazo)),
        left: m.table.length,
        state: hash(m),
      });
    }
  }
  return out;
}
function saturdays() {
  return [["experto", 12345]].map(([who, seed]) => {
    const s = account(),
      r = saturday(s, who, seed);
    return {
      who,
      seed,
      done: r.done,
      eps: r.eps,
      log: r.log,
      prize: r.prize ?? null,
      account: hash(s),
    };
  });
}

test("F1 · golden: programas y sábados de campaign.js con semilla fija", () => {
  const now = { matches: matches(), saturdays: saturdays() };
  // Los ocho programas y los cinco comerciales al aire (cada uno en un
  // programa donde puede salir: Refresco no sale con Tito).
  assert.deepEqual(
    [...new Set(now.matches.map((m) => m.ep))].sort(),
    Object.keys(tv.shows).sort(),
  );
  assert.deepEqual(
    [...new Set(now.matches.map((m) => m.used))].sort(),
    [...ADS].sort(),
  );
  if (process.env.UPDATE_GOLDEN) {
    fs.mkdirSync(new URL(".", file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(now, null, 2) + "\n");
  }
  const golden = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.deepEqual(now.matches, golden.matches);
  assert.deepEqual(now.saturdays, golden.saturdays);
});
