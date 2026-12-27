// UX-2: el encabezado de la mesa (src/hud.js) es uno solo; cada modo arma
// su vista y `paint` la pinta sin saber de qué modo viene.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as tv from "../canal.js";
import * as hud from "../src/hud.js";
import { css } from "../src/hud-css.js";

const street = (over = {}) => ({
  turn: 0,
  won: [[{}], []],
  table: [{}, {}, {}, {}, {}],
  ...over,
});
const names = (i) => (i ? "Memo" : "Tú");

test("calle: letrero de turno, marcador y lo que queda en la mesa", () => {
  const v = hud.street(street(), names);
  assert.deepEqual(v.turn, { text: "Tu turno", mine: true });
  assert.deepEqual(
    v.sides.map((s) => [s.name, s.value, s.on]),
    [
      ["TÚ", 1, true],
      ["MEMO", 0, false],
    ],
  );
  assert.equal(v.count, "EN LA MESA 5");
  assert.ok(!v.chip);
  assert.deepEqual(hud.street(street({ turn: 1 }), names).turn, {
    text: "Su turno",
    mine: false,
  });
  assert.equal(
    hud.street(street({ table: [] }), names).turn.text,
    "Fin de la partida",
  );
});

test("reta: el letrero nombra a quien le toca", () => {
  const duo = ["Ana", "Beto"],
    v = hud.street(street({ duo, turn: 1 }), (i) => duo[i]);
  assert.deepEqual(v.turn, { text: "Tira Beto", mine: true });
  const tu = ["Tú", "Tu cuate"];
  assert.equal(
    hud.street(street({ duo: tu }), (i) => tu[i]).turn.text,
    "Tu turno",
  );
  assert.equal(v.sides[1].name, "BETO");
});

const onAir = (ep, ctx = {}) => {
  const tour = { id: 5, seed: 3, eps: [ep, "tito"], at: 0 },
    m = tv.episode(tour);
  m.turn = 0;
  return [
    m,
    hud.onAir(m, {
      airing: false,
      offering: false,
      named: (i) => (i ? tv.host(m).name : "Tú"),
      ...ctx,
    }),
  ];
};

test("Canal 99: la misma vista, con tiros y el poder de las Chicas", () => {
  const [, v] = onAir("pancho");
  assert.deepEqual(v.turn, { text: "Tu turno", mine: true });
  assert.match(v.count, /^TIRO 1\/6/);
  assert.equal(v.chip, "");
  assert.equal(onAir("pancho", { airing: true })[1].turn.text, "Mesa nueva");
  const [m, c] = onAir("chicas");
  assert.equal(c.sides[1].name, tv.team("chicas").toUpperCase());
  // En pantallas bajas el marcador nombra a la chica con su poder.
  const g = tv.girl(m);
  assert.equal(c.sides[1].short, tv.girls[g].name.toUpperCase());
  assert.ok(c.sides[1].power[0].includes("<svg"));
  assert.ok(c.chip.startsWith(tv.girls[g].name + ": " + tv.girls[g].tag));
  // Vicky ofrece repetir: el letrero y el poder son de ella.
  const [, o] = onAir("chicas", { offering: true });
  assert.equal(o.turn.text, "Vicky: ¿repites?");
  assert.equal(o.sides[1].short, "VICKY");
});

test("paint: pinta cualquier vista; sin vista no hay letrero", () => {
  const sign = {
      hidden: true,
      textContent: "",
      on: false,
      classList: { toggle: (c, on) => (sign.on = on) },
    },
    out = { innerHTML: "" };
  hud.paint(hud.street(street({ turn: 1 }), names), sign, out);
  assert.equal(sign.hidden, false);
  assert.equal(sign.textContent, "Su turno");
  assert.equal(sign.on, false);
  assert.match(out.innerHTML, /class="marca"/);
  assert.match(out.innerHTML, /<span class="on">MEMO 0<\/span>/);
  assert.match(out.innerHTML, /EN LA MESA 5/);
  const [, v] = onAir("chicas");
  hud.paint(v, sign, out);
  assert.match(out.innerHTML, /class="team".*class="girl".*class="poder"/);
  assert.match(out.innerHTML, /class="activa"/);
  hud.paint(null, sign, out);
  assert.equal(sign.hidden, true);
});

test("pausa al caer: pendiente, se cancela con otro toque, se cobra una vez", () => {
  const attrs = new Map(),
    btn = {
      dataset: {},
      getAttribute: (k) => attrs.get(k) ?? null,
      setAttribute: (k, v) => attrs.set(k, v),
      removeAttribute: (k) => attrs.delete(k),
    };
  assert.equal(hud.pause(btn, 0), true);
  assert.equal(btn.getAttribute("aria-pressed"), "true");
  assert.equal(btn.dataset.hold, "Pausa al caer");
  assert.equal(hud.pause(btn, 0), false);
  assert.equal(hud.take(btn), false);
  hud.pause(btn, 0);
  assert.equal(hud.take(btn), true);
  assert.equal(hud.take(btn), false);
  assert.equal(btn.getAttribute("aria-pressed"), null);
  assert.equal(btn.dataset.hold, "");
});

test("hud-css: el encabezado es de toda partida, no solo de la tele", () => {
  for (const rule of [
    "main.mesa header",
    "main.mesa #turno",
    "#home::before",
    '#home[data-hold]:not([data-hold=""])::after',
    "main.mesa output .poder",
    "@media (max-height: 749px)",
    "prefers-reduced-motion",
  ])
    assert.ok(css.includes(rule), rule);
  assert.ok(!css.includes("main.onair"));
});
