// Los temas de Canal 99 (fase 70; desde M9, src/modes/canal99/themes.js con
// la forma Theme de src/present/stage.js): cada programa con su cortinilla,
// distinta y dentro de los techos, y el CSS que la viste (ADR 0014).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { themes, commercial, spots } from "../src/modes/canal99/themes.js";
import { look, largo, problems, ENTRADA, CORTE } from "../src/present/stage.js";
import { ads, shows } from "../src/modes/canal99/canal.js";
import { css } from "../src/modes/canal99/css.js";
import { patterns } from "../src/fx/haptic-patterns.js";

const leer = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const DIR = "src/modes/canal99/cortinillas/";
const hojas = [
  "src/ui/cortinilla.css",
  ...readdirSync(new URL("../" + DIR, import.meta.url)).map((f) => DIR + f),
]
  .map(leer)
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");
const tema = (ep) => look(themes, ep);
// Tito keeps the plain cortinilla until its show (fase 69) hooks in.
const eps = Object.keys(shows).filter((ep) => ep !== "tito");
// Every innermost CSS rule: its selector and its declarations.
const rulesOf = (text) =>
  [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({
    sel: sel.trim(),
    body,
  }));
const rules = rulesOf(hojas);
// The longest finite animation (duration + delay) in a set of rules, in ms.
// Infinite loops (the lenticular's) are not part of the entrance.
const longest = (list) =>
  Math.max(
    0,
    ...list.flatMap(({ body }) =>
      [...body.matchAll(/animation:([^;]+);/g)].flatMap(([, value]) =>
        value
          .split(",")
          .filter((item) => !/infinite/.test(item))
          .map((item) =>
            [...item.matchAll(/(\d*\.?\d+)(ms|s)\b/g)]
              .slice(0, 2)
              .reduce(
                (ms, [, n, unit]) => ms + (unit === "s" ? n * 1000 : +n),
                0,
              ),
          ),
      ),
    ),
  );

test("cada programa de Canal 99 tiene su cortinilla", () => {
  for (const ep of eps) {
    const t = tema(ep);
    assert.ok(t?.intro, ep + " sin cortinilla");
    assert.deepEqual(problems(t, { feels: patterns }), [], ep);
    assert.equal(t.css, "c-" + ep);
    assert.ok(Object.hasOwn(patterns, t.feel), ep + ": háptico sin patrón");
    assert.ok(t.sting.length > 0, ep + ": sin sting");
    // The title word by word and the channel's frame, as in fase 70.
    assert.equal(t.intro.words, true);
    assert.match(t.intro.frame, /class="tele"/);
    assert.match(t.intro.frame, /En vivo/);
    // Its own set, lettering and cut, in its .css.
    assert.match(hojas, new RegExp(`section\\.c-${ep} \\{`), ep);
    assert.match(hojas, new RegExp(`section\\.c-${ep} h1 \\{`), ep);
    assert.match(hojas, new RegExp(`#corte\\.c-${ep}`), ep);
  }
  // No theme for a show that does not exist.
  for (const ep of Object.keys(themes)) assert.ok(shows[ep], ep);
});

test("cada programa juega sobre su piso, nombrado por su llave", () => {
  for (const ep of Object.keys(shows)) {
    const t = tema(ep);
    assert.equal(t.floor, "assets/canal99/floors/" + ep + ".webp");
    assert.ok(existsSync(new URL("../" + t.floor, import.meta.url)), ep);
  }
  // Tito: only his floor (fase 69's live show is his cortinilla).
  const tito = tema("tito");
  for (const k of ["intro", "cut", "sting", "feel", "motif", "outro"])
    assert.equal(tito[k], undefined, k);
  // No show has a motif during the match: the table looks as before.
  for (const t of Object.values(themes)) {
    assert.equal(t.motif, undefined);
    assert.equal(t.outro, undefined);
  }
});

test("cada cortinilla es distinta: look, háptico, sting y corte", () => {
  const all = eps.map(tema);
  assert.equal(new Set(all.map((t) => t.intro.look)).size, eps.length);
  assert.equal(new Set(all.map((t) => t.feel)).size, eps.length);
  assert.equal(
    new Set(all.map((t) => JSON.stringify(t.sting))).size,
    eps.length,
  );
  const cuts = eps.map((ep) =>
    rules
      .filter((r) => r.sel.includes("#corte.c-" + ep))
      .map((r) => r.body.replace(/\s+/g, ""))
      .join(),
  );
  assert.equal(new Set(cuts).size, eps.length);
});

test("ninguna cortinilla alarga la espera", () => {
  const shared = longest(
    rules.filter((r) => /section\.cortinilla\b/.test(r.sel)),
  );
  for (const ep of eps) {
    const t = tema(ep),
      own = new RegExp(`\\.c-${ep}\\b`);
    assert.ok(t.intro.entrada <= ENTRADA && t.cut.ms <= CORTE, ep);
    // The sting ends within the entrance.
    assert.ok(largo(t.sting) * 1000 <= t.intro.entrada, ep + ": sting");
    // The CSS keeps to the theme's numbers.
    const entrance = longest(
      rules.filter((r) => own.test(r.sel) && !r.sel.includes("#corte")),
    );
    assert.ok(
      Math.max(entrance, shared) <= t.intro.entrada,
      ep + ": " + entrance,
    );
    const cut = longest(rules.filter((r) => r.sel.includes("#corte.c-" + ep)));
    assert.ok(cut > 0 && cut <= t.cut.ms, ep + ": corte " + cut);
  }
});

test("un programa sin tema queda con la cortinilla de siempre", () => {
  assert.equal(tema("nadie"), null);
  assert.equal(tema("toString"), null);
  assert.equal(tema(null), null);
  assert.equal(largo([]), 0);
});

test("cada patrocinador tiene arte, sonido y una explicación breve", () => {
  const ids = Object.keys(ads);
  assert.deepEqual(Object.keys(spots).sort(), [...ids].sort());
  assert.equal(
    new Set(Object.values(spots).map((s) => JSON.stringify(s))).size,
    ids.length,
  );
  assert.ok(largo(commercial) > 0 && largo(commercial) <= 1);
  for (const id of ids) {
    assert.ok(largo(spots[id]) > 0 && largo(spots[id]) <= 0.3, id);
    const look = rulesOf(css).find((r) => r.sel.includes(`[data-ad="${id}"]`));
    assert.ok(look?.body.includes("--print:"), id);
    assert.ok(ads[id].note.length <= 50, id);
  }
});
