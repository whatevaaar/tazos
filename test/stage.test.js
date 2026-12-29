// M9 (ADR 0005, §3.7): src/present/stage.js, el escenario. La forma Theme,
// el motivo que solo oye eventos de turno o de cierre, y lo que hace en
// pantalla (sobre objetos falsos mínimos). Un tema como los que el Club
// declarará en C4 entra solo con datos y su CSS.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createStage,
  problems,
  styles,
  look,
  ENTRADA,
  CORTE,
  MOTIF_EVENTS,
} from "../src/present/stage.js";
import { EVENTS } from "../src/match/engine.js";
import { patterns } from "../src/fx/haptic-patterns.js";

// Un examinador de mentira, con la forma de §3.7 (lo de C4 será así).
const examinador = () => ({
  css: "c-examen",
  palette: { ink: "#191722", accent: "#B4E000" },
  portrait: "assets/club/fichas/examen.webp",
  floor: "assets/club/floors/examen.webp",
  border: "assets/club/bordes/examen.webp",
  mark: "assets/club/marcas/examen.webp",
  intro: { look: "expediente", entrada: 800 },
  cut: { kind: "lupa", ms: 450 },
  motif: {
    asset: "assets/club/marcas/examen.webp",
    on: {
      turn: "barrido",
      "round-end": { cue: "pulso", feel: "select" },
      end: "cierre",
    },
  },
  sting: [{ at: 0, d: 0.2, f: 880, v: 0.1 }],
  feel: "reveal",
  outro: { win: "sello", lose: null },
});

// Lo mínimo del DOM que usa el escenario.
function el(tag) {
  const vars = new Map();
  const node = {
    tag,
    className: "",
    hidden: false,
    dataset: {},
    attrs: {},
    children: [],
    html: [],
    removed: false,
    offsetWidth: 1,
    style: {
      setProperty: (k, v) => vars.set(k, v),
      removeProperty: (k) => vars.delete(k),
      vars,
    },
    setAttribute: (k, v) => (node.attrs[k] = v),
    insertAdjacentHTML: (where, h) => node.html.push([where, h]),
    remove: () => (node.removed = true),
    append: (c) => node.children.push(c),
    querySelector: () => node.h1 ?? null,
  };
  return node;
}
const doc = { createElement: el, body: el("body") };
function rig() {
  const calls = { sting: [], feel: [], mounted: [] };
  const stage = createStage({
    floor: (key) => (key.includes("floors") ? "blob:" + key : null),
    sting: (s) => calls.sting.push(s),
    feel: (f, o) => calls.feel.push([f, o]),
    mount: (n) => calls.mounted.push(n),
    doc,
  });
  return { stage, calls };
}

test("Theme: un tema del Club entra solo con datos", () => {
  assert.deepEqual(problems(examinador(), { feels: patterns }), []);
  // El mínimo: un tema vacío o solo un piso (Tito).
  assert.deepEqual(problems({}), []);
  assert.deepEqual(problems({ floor: "assets/x.webp" }), []);
  assert.deepEqual(problems(null), ["theme"]);
});

test("Theme: lo que no cumple se nombra", () => {
  const bad = (patch) =>
    problems({ ...examinador(), ...patch }, { feels: patterns });
  assert.deepEqual(bad({ css: "examen" }), ["css"]);
  assert.deepEqual(bad({ css: null }), ["css"]);
  assert.deepEqual(bad({ extra: 1 }), ["extra"]);
  assert.deepEqual(bad({ intro: { look: "x", entrada: ENTRADA + 1 } }), [
    "intro.entrada",
  ]);
  assert.deepEqual(bad({ cut: { ms: CORTE + 1 } }), ["cut.ms"]);
  assert.deepEqual(bad({ feel: "inventado" }), ["feel"]);
  assert.deepEqual(bad({ sting: [] }), ["sting"]);
  // El sting cabe en la entrada.
  assert.deepEqual(bad({ sting: [{ at: 0.5, d: 0.5, f: 440 }] }), ["sting"]);
  assert.deepEqual(bad({ palette: { Ink: "#000" } }), ["palette.Ink"]);
  assert.deepEqual(bad({ outro: { win: "Sello!" } }), ["outro.win"]);
  // Sin clase, un tema con vestuario no tiene dónde poner su CSS.
  assert.deepEqual(problems({ cut: { ms: 300 } }), ["css"]);
});

test("Theme: el motivo solo oye eventos de turno o de cierre", () => {
  assert.deepEqual(MOTIF_EVENTS, ["turn", "round-end", "early", "end"]);
  // Todos son eventos que el motor emite.
  for (const type of MOTIF_EVENTS) assert.ok(EVENTS.includes(type), type);
  const motif = (on) => problems({ ...examinador(), motif: { on } });
  for (const type of ["contact", "capture", "throw", "miss", "blast"])
    assert.deepEqual(motif({ [type]: "x" }), ["motif.on." + type], type);
  assert.deepEqual(motif({}), ["motif.on"]);
  assert.deepEqual(motif({ turn: "" }), ["motif.on.turn"]);
  assert.deepEqual(motif({ turn: { cue: "x", feel: "nada" } }).length, 0);
  assert.deepEqual(
    problems(
      { ...examinador(), motif: { on: { turn: { cue: "x", feel: "nada" } } } },
      { feels: patterns },
    ),
    ["motif.on.turn.feel"],
  );
});

test("intro: viste la cortinilla y suena su firma", () => {
  const { stage, calls } = rig(),
    panel = el("section");
  panel.h1 = { textContent: "El Coleccionista", innerHTML: "" };
  const t = examinador();
  t.intro = { ...t.intro, words: true, frame: "<div class=marco></div>" };
  assert.equal(stage.intro(panel, t), true);
  assert.equal(panel.className, "cortinilla c-examen");
  assert.equal(
    panel.style.vars.get("--piso"),
    "url(blob:assets/club/floors/examen.webp)",
  );
  assert.equal(panel.style.vars.get("--tema-accent"), "#B4E000");
  assert.equal(
    panel.h1.innerHTML,
    "<span>El</span> <span>Coleccionista</span>",
  );
  assert.deepEqual(panel.html, [["afterbegin", "<div class=marco></div>"]]);
  assert.deepEqual(calls.sting, [t.sting]);
  assert.deepEqual(calls.feel, [["reveal", { ui: true }]]);
  // Una pantalla nueva no hereda nada.
  stage.clear(panel);
  assert.equal(panel.className, "");
  assert.equal(panel.style.vars.size, 0);
});

test("intro: sin cortinilla en el tema, la de siempre", () => {
  const { stage, calls } = rig(),
    panel = el("section");
  for (const t of [null, {}, { floor: "assets/x/floors/y.webp" }])
    assert.equal(stage.intro(panel, t), false);
  assert.equal(panel.className, "");
  assert.equal(calls.sting.length + calls.feel.length, 0);
});

test("cut: el corte se va solo y uno nuevo reemplaza al anterior", async () => {
  const { stage } = rig(),
    panel = el("section"),
    cut = el("div");
  cut.hidden = true;
  panel.className = "cortinilla c-examen";
  panel.style.setProperty("--piso", "url(x)");
  const t = { ...examinador(), cut: { ms: 20 } };
  assert.equal(stage.cut(cut, t, panel), 20);
  assert.equal(panel.className, "");
  assert.equal(panel.style.vars.size, 0);
  assert.equal(cut.className, "c-examen");
  assert.equal(cut.hidden, false);
  // Un corte nuevo antes de que se vaya el anterior: cuenta el nuevo.
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(stage.cut(cut, t), 20);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(cut.hidden, false);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(cut.hidden, true);
  // Sin corte en el tema: nada sale, y la cortinilla igual se va.
  panel.className = "cortinilla";
  assert.equal(stage.cut(cut, { floor: "assets/x.webp" }, panel), 0);
  assert.equal(cut.hidden, true);
  assert.equal(panel.className, "");
});

test("play/on: el motivo reacciona a los eventos del motor", () => {
  const { stage, calls } = rig();
  stage.play(examinador());
  const [m] = calls.mounted;
  assert.equal(m.className, "motivo-mesa c-examen");
  assert.equal(m.attrs["aria-hidden"], "true");
  assert.equal(m.style.pointerEvents, "none");
  // Un impacto no mueve el motivo.
  for (const type of ["contact", "capture", "throw", "miss"]) stage.on(type);
  assert.deepEqual(m.dataset, {});
  stage.on("turn", { who: 0 });
  assert.equal(m.dataset.cue, "barrido");
  stage.on("round-end", { round: 1 });
  assert.equal(m.dataset.cue, "pulso");
  assert.deepEqual(calls.feel, [["select", undefined]]);
  stage.on("end", { winner: 0 });
  assert.equal(m.dataset.cue, "cierre");
  assert.equal(m.dataset.outro, "sello");
  // Perder no tiene remate en este tema.
  stage.play(examinador());
  const [, again] = calls.mounted;
  assert.equal(m.removed, true);
  stage.on("end", { winner: 1 });
  assert.equal(again.dataset.outro, undefined);
  // Sin motivo (Canal 99, la calle): nada sobre la mesa.
  stage.play(null);
  assert.equal(again.removed, true);
  stage.play({ floor: "assets/x.webp" });
  assert.equal(calls.mounted.length, 2);
  stage.on("turn");
});

test("styles: el CSS que declara cada modo, una vez al final", () => {
  const body = el("body"),
    d = { createElement: el, body };
  const out = styles(
    { a: { id: "a" }, b: { id: "b", css: ".c-examen{color:red}" } },
    d,
  );
  assert.equal(out.length, 1);
  assert.deepEqual(body.children, out);
  assert.equal(out[0].dataset.modo, "b");
  assert.equal(out[0].textContent, ".c-examen{color:red}");
});

test("look: el tema de un id, nunca uno heredado", () => {
  const themes = { a: { floor: "x" } };
  assert.equal(look(themes, "a"), themes.a);
  assert.equal(look(themes, "toString"), null);
  assert.equal(look(null, "a"), null);
  assert.equal(look(themes, null), null);
});
