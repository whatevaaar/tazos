import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  temas,
  tema,
  largo,
  ENTRADA,
  CORTE,
  commercial,
  spots,
} from "../src/modes/canal99/cortinillas.js";
import { ads, shows } from "../src/modes/canal99/canal.js";
import { patterns } from "../src/fx/haptic-patterns.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
// Tito keeps the plain cortinilla until its show (fase 69) hooks in.
const eps = Object.keys(shows).filter((ep) => ep !== "tito");
// Every innermost CSS rule: its selector and its declarations.
const rules = [...html.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
  ([, sel, body]) => ({
    sel: sel.trim(),
    body,
  }),
);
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
    assert.ok(t, ep + " sin tema");
    assert.ok(Object.hasOwn(patterns, t.feel), ep + ": háptico sin patrón");
    assert.ok(t.sting.length > 0, ep + ": sin sting");
    // Its own set, lettering and cut, in index.html.
    assert.match(html, new RegExp(`section\\.c-${ep} \\{`), ep);
    assert.match(html, new RegExp(`section\\.c-${ep} h1 \\{`), ep);
    assert.match(html, new RegExp(`#corte\\.c-${ep}`), ep);
  }
  // No theme for a show that does not exist.
  for (const ep of Object.keys(temas)) assert.ok(shows[ep], ep);
});

test("cada cortinilla es distinta: look, háptico, sting y corte", () => {
  const all = eps.map(tema);
  for (const key of ["look", "feel"])
    assert.equal(new Set(all.map((t) => t[key])).size, eps.length, key);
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
    assert.ok(t.entrada <= ENTRADA && t.corte <= CORTE, ep);
    // The sting ends within the entrance.
    assert.ok(largo(t.sting) * 1000 <= t.entrada, ep + ": sting");
    // The CSS keeps to the theme's numbers.
    const entrance = longest(
      rules.filter((r) => own.test(r.sel) && !r.sel.includes("#corte")),
    );
    assert.ok(Math.max(entrance, shared) <= t.entrada, ep + ": " + entrance);
    const cut = longest(rules.filter((r) => r.sel.includes("#corte.c-" + ep)));
    assert.ok(cut > 0 && cut <= t.corte, ep + ": corte " + cut);
  }
});

test("un programa sin tema queda con la cortinilla de siempre", () => {
  assert.equal(tema("nadie"), null);
  assert.equal(tema("toString"), null);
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
    const look = rules.find((r) =>
      r.sel.includes(`.comerciales [data-ad="${id}"]`),
    );
    assert.ok(look?.body.includes("--print:"), id);
    assert.ok(look?.body.includes("--move:"), id);
    assert.ok(ads[id].note.length <= 50, id);
  }
});
