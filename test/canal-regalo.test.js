// El regalo al ganar un programa (src/modes/canal99/comerciales.js y
// regalo.js): cuándo se decide, qué se guarda y qué dice la pantalla.
import test from "node:test";
import assert from "node:assert/strict";
import * as tv from "../src/modes/canal99/canal.js";
import { episode } from "../src/modes/canal99/encounters.js";
import { decidio } from "../src/modes/canal99/cuenta.js";
import { run } from "../src/modes/canal99/run.js";
import * as regalo from "../src/modes/canal99/regalo.js";
import { commercial } from "../src/modes/canal99/themes.js";

const kit = { brands: {} };
const tour = (o = {}) => ({
  ...{ id: 1, seed: 11, at: 1 },
  eps: ["pancho", "chicas", "mandibula", "rocco", "tito"],
  ...o,
});
const reload = (t) => JSON.parse(JSON.stringify(t));

test("siempre hay dos distintas que caben, y nunca Rayos X", () => {
  const blocks = [
    ["pancho", "mugre"],
    ["pancho", "chicas"],
    ["mugre", "chicas"],
  ];
  for (const a of blocks)
    for (const b of [
      ["mandibula", "rocco"],
      ["mandibula", "gallo"],
      ["rocco", "profesor"],
    ])
      for (let seed = 1; seed <= 60; seed++)
        for (const ad of [null, ...Object.keys(tv.ads)])
          for (let at = 1; at < 5; at++) {
            const t = tour({
                seed: seed * 7919,
                at,
                ad,
                eps: [...a, ...b, "tito"],
              }),
              two = tv.offer(t);
            assert.equal(new Set(two).size, 2);
            assert.ok(!two.includes("rayos") && !two.includes(ad));
            assert.ok(two.every((x) => tv.fits(x, t.eps[at])));
          }
});

test("el regalo se decide al ganar y recargar no lo cambia", () => {
  const s = { bag: [], next: 1 },
    p = tv.canalOf(s),
    t = run.start(p, { s, seed: 7 });
  assert.equal(run.between(t), null, "nada que regalar antes de ganar");
  t.ad = "rayos";
  run.commit(p, t, { won: true }, { s });
  const { pair } = t.gift;
  assert.deepEqual(t.gift, { at: 1, pair, held: "rayos" });
  let again = reload(t);
  const cut = run.between(again);
  assert.deepEqual(cut.offer, pair);
  assert.deepEqual([cut.held, cut.chosen], ["rayos", null]);
  // Elegir, cambiar, recargar: las mismas dos y lo que llevas.
  run.pick(again, pair[0]);
  run.pick(again, pair[1]);
  again = reload(again);
  assert.deepEqual(run.between(again).offer, pair);
  assert.equal(run.between(again).chosen, pair[1]);
  // Soltarlo, o pedir otra cosa, es quedarte como venías.
  run.pick(again, "no es de aquí");
  assert.equal(again.ad, "rayos");
  run.pick(again, pair[0]);
  run.pick(again);
  assert.equal(again.ad, "rayos");
  run.pick(again, pair[0]);
  run.choose(again);
  assert.equal(again.ad, pair[0]);
  assert.equal(again.seen, 1);
  assert.ok(!("gift" in again));
  assert.equal(run.between(again), null);
  run.pick(again, pair[1]);
  assert.equal(again.ad, pair[0], "ya cerrado, no hay qué elegir");
});

test("un guardado de antes, a medio corte, arma su regalo; uno roto, otro", () => {
  const t = tour({ ad: "dinamita" }),
    fresco = run.between(t);
  assert.equal(fresco.held, "dinamita");
  assert.equal(fresco.offer.length, 2);
  for (const gift of [
    { at: 1, pair: ["nada", "toString"], held: null },
    { at: 1, pair: 3 },
    { at: 4, pair: fresco.offer, held: null },
  ]) {
    const u = tour({ ad: "dinamita", gift });
    assert.deepEqual(run.between(u).offer, fresco.offer);
  }
});

const ganado = (ep = "mandibula", won = [4, 2]) => {
  const m = episode(tour({ eps: [ep, "tito"], at: 0 }));
  m.won = won.map((n) => m.table.splice(0, n));
  m.fmt.winner = 0;
  return m;
};
const cut = (o) => ({
  ...{ offer: ["dinamita", "pegatodo"], held: null, chosen: null },
  ...o,
});
const page = (o, m, t = tour()) =>
  regalo.page({ gift: cut(o), tour: t, m }, kit);

test("la pantalla: victoria, dos productos y salidas honestas", () => {
  const p = page({}, ganado());
  assert.equal(p.title, "¡Ganaste!");
  assert.equal(p.cue, "victory");
  assert.match(p.body, /aria-label="Tú 4 · Mandíbula 2">4–2</);
  assert.match(p.body, /Cortesía de nuestros patrocinadores/);
  assert.match(p.body, />Escoge uno</);
  assert.match(
    p.body,
    /aria-label="Cereales Dinamita\. Voltea la primera chapa que toques\."/,
  );
  assert.deepEqual(
    p.actions.map((a) => a[0]),
    ["Seguir contra Las Chicas", "Ahora no", "Salir"],
  );
  assert.doesNotMatch(p.body, /porque/, "el marcador ya lo dice");
});

test("la pantalla: el que ya traías, el desempate y volver sin marcador", () => {
  const con = page({ held: "rebobin" }, null);
  assert.equal(con.actions[1][0], "Me quedo con Rebobín");
  assert.doesNotMatch(con.body, /placa/);
  const elegido = page({ held: "rebobin", chosen: "pegatodo" }, null);
  assert.match(elegido.body, />Dejas Rebobín</);
  assert.match(elegido.body, /data-ad="pegatodo" aria-pressed="true"/);
  assert.match(page({ chosen: "pegatodo" }, null).body, /status"><\/p>/);
  const m = ganado("mandibula", [2, 2]);
  m.fmt.tb = [1, 0];
  const { tb } = tv.tally(m);
  if (tb) assert.match(page({}, m).body, /Desempate 1–0/);
});

test("la causa sale solo si la decidió la regla del programa", () => {
  assert.equal(decidio(ganado()), null);
  const m = ganado("rocco", [2, 3]);
  m.mods.bank.bonus = [2, 0];
  assert.equal(decidio(m), "Tus rebotes valieron doble");
  assert.match(page({}, m).body, /class="porque">Tus rebotes valieron doble</);
  const tito = episode(tour({ at: 4 }));
  assert.equal(decidio(tito), null);
});

test("un logro nuevo va en un renglón al pie, sin tarjeta", () => {
  const m = ganado();
  m.unlocks = [{ text: "En el aire" }, { text: "Oro", edition: 1 }];
  assert.match(
    page({}, m).body,
    /<\/div><small class="logro" role="status">★ Logro: En el aire · \+1<\/small>$/,
  );
  m.unlocks = [{ text: "Oro", edition: 1 }];
  assert.match(page({}, m).body, /★ Edición: Oro<\/small>$/);
  assert.doesNotMatch(page({}, ganado()).body, /logro/);
});

test("el jingle espera a la victoria", () => {
  assert.equal(regalo.entrada.length, commercial.length);
  assert.ok(regalo.entrada.every((n) => n.at >= 1));
});
