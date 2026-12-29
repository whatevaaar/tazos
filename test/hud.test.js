// UX-2: el encabezado de la mesa (src/hud.js) es uno solo; cada modo arma
// su vista y `paint` la pinta sin saber de qué modo viene.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as tv from "../src/modes/canal99/canal.js";
import { episode } from "../src/modes/canal99/encounters.js";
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
    m = episode(tour);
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
  assert.deepEqual(v.turn, {
    text: "Tu turno",
    mine: true,
    last: false,
  });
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

// UX-4: un marcador de mentira con lo que usa el globo.
function marcador() {
  const on = new Set(),
    heard = new Map(),
    tip = { attrs: {}, setAttribute: (k, v) => (tip.attrs[k] = v) },
    doc = {
      addEventListener: (t, f, o) => heard.set(t, [f, o]),
      removeEventListener: (t, f) => heard.get(t)?.[0] === f && heard.delete(t),
    };
  return {
    on,
    heard,
    tip,
    innerHTML: "",
    ownerDocument: doc,
    classList: { toggle: (c, v) => (v ? on.add(c) : on.delete(c)) },
    querySelector: () => tip,
    contains: (t) => t === "dentro",
  };
}

test("globo del poder: se abre, se cierra solo, con otro toque o al tocar fuera", async () => {
  const out = marcador();
  assert.equal(hud.globo(out, true, 20), true);
  assert.ok(out.on.has("globo"));
  assert.equal(out.tip.attrs["aria-expanded"], "true");
  // Escucha fuera en captura y pasivo: no se come el toque del tiro.
  const [fuera, opts] = out.heard.get("pointerdown");
  assert.deepEqual(opts, { capture: true, passive: true });
  fuera({ target: "dentro" });
  assert.ok(out.on.has("globo"), "tocar el marcador no lo cierra por fuera");
  fuera({ target: "mesa" });
  assert.ok(!out.on.has("globo"));
  assert.equal(out.tip.attrs["aria-expanded"], "false");
  assert.ok(!out.heard.has("pointerdown"), "deja de escuchar al cerrarse");
  // Otro toque lo alterna; solo, se cierra a su tiempo.
  hud.globo(out, undefined, 20);
  assert.ok(out.on.has("globo"));
  hud.globo(out);
  assert.ok(!out.on.has("globo"));
  hud.globo(out, true, 10);
  await new Promise((r) => setTimeout(r, 40));
  assert.ok(!out.on.has("globo"));
});

test("globo del poder: el ícono es un botón y una vista sin poder lo cierra", () => {
  const sign = { classList: { toggle() {} } },
    out = marcador(),
    [, v] = onAir("chicas");
  hud.paint(v, sign, out);
  assert.match(out.innerHTML, /<button type="button" class="poder"/);
  assert.equal(typeof out.onclick, "function");
  hud.globo(out, true, 1e4);
  hud.paint(v, sign, out);
  assert.ok(out.on.has("globo"), "repintar con poder lo deja abierto");
  hud.paint(hud.street(street(), names), sign, out);
  assert.ok(!out.on.has("globo"));
  for (const rule of [
    "main.mesa output.globo .activa",
    "main.mesa output:has(.poder)",
    "pointer-events: none",
  ])
    assert.ok(css.includes(rule), rule);
  assert.match(
    css,
    /prefers-reduced-motion: reduce\) \{\s*main\.mesa output\.globo \.activa \{\s*animation: none/,
  );
});

test("globo del poder: tocar el marcador solo lo abre si el ícono se ve", () => {
  const sign = { classList: { toggle() {} } },
    out = marcador(),
    [, v] = onAir("chicas");
  hud.paint(v, sign, out);
  hud.globo(out, false);
  out.tip.getClientRects = () => [];
  out.onclick({ currentTarget: out });
  assert.ok(!out.on.has("globo"), "con la etiqueta a la vista no hace nada");
  out.tip.getClientRects = () => [{}];
  out.onclick({ currentTarget: out });
  assert.ok(out.on.has("globo"));
  hud.globo(out, false);
});

test("globo del poder: en altas y bajas y se cierra solo a los 3 s", async () => {
  assert.match(
    css,
    /main\.mesa output\.globo \.activa \{[^}]*text-transform: none/,
  );
  const out = marcador(),
    real = globalThis.setTimeout;
  let waited;
  globalThis.setTimeout = (f, ms) => ((waited = ms), 0);
  try {
    hud.globo(out, true);
  } finally {
    globalThis.setTimeout = real;
    hud.globo(out, false);
  }
  assert.equal(waited, 3000);
});

test("Canal 99 anuncia el saldo sin tapar el turno siguiente", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const [, v] = onAir("pancho");
  const sign = { classList: { toggle() {} } };
  const out = {};
  hud.paint(v, sign, out);
  assert.equal(sign.textContent, "Tu turno · 6 tiros");
  t.mock.timers.tick(1000);
  hud.paint(v, sign, out);
  t.mock.timers.tick(750);
  assert.equal(sign.textContent, "Tu turno");
  v.sides[0].fichas.left--;
  hud.paint(v, sign, out);
  assert.equal(sign.textContent, "Tu turno · 5 tiros");
  v.turn.text = "Su turno";
  hud.paint(v, sign, out);
  t.mock.timers.tick(2000);
  assert.equal(sign.textContent, "Su turno");
});
