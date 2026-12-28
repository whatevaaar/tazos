// El inicio, «A jugar» y Ajustes (src/ui/home.js y settings.js), sobre el DOM
// mínimo de dom.js: quién lleva la mano según el guardado, qué aporta cada
// modo y qué guarda cada ajuste.
import { test } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import { createHome } from "../src/ui/home.js";
import { createSettings } from "../src/ui/settings.js";
import { catalog, fresh } from "../src/collection.js";
import { progress } from "../src/mastery.js";
import { modes } from "../src/modes/index.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";

// Un navegador sin diálogo de instalación; `ua` lo cambia.
function phone(ua = "Chrome") {
  Object.defineProperty(globalThis, "navigator", {
    value: { userAgent: ua, maxTouchPoints: 5 },
    configurable: true,
  });
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.window = {}; // sin AudioContext: no suena nada
}
const account = () => migrate(fresh(seeded(1)), seeded(1));

function rig(state = { ...account(), warmed: true }, left = "") {
  phone();
  const s = stage(),
    log = [],
    go = (name) => () => log.push(name);
  const front = createHome({
    ...{ state, kit: s.kit, panel: s.panel, screen: s.screen },
    packs: {
      wait: () => left,
      countdown: (b, show) => (show(left), (b.onclick = go("sobre"))),
      gift: () => {},
    },
    album: { open: go("album"), inspect: (d) => log.push("ver " + d.uid) },
    campaign: () => ({ ...modes.canal99.view.card(state), open: go("canal") }),
    ways: () => [
      ["Canal 99", go("canal"), "tv", modes.canal99.view.card(state).way],
      ["Volver", go("home"), "small"],
    ],
    home: go("home"),
    warm: go("calentar"),
    logros: go("logros"),
    settings: go("ajustes"),
  });
  return { ...s, log, state, front };
}

test("inicio: Jugar lleva la mano; a alguien nuevo, Calentar", () => {
  const old = rig();
  old.front.menu("");
  assert.equal(old.button("Jugar").className, "gold play");
  assert.equal(old.button("Calentar"), undefined);
  assert.ok(!old.panel.classList.contains("novato"));
  const first = old.panel.querySelectorAll("button")[1];
  assert.match(first.textContent, /CANAL 99/, "la campaña, antes de Jugar");

  const neu = rig(account());
  neu.front.menu("");
  assert.equal(neu.button("Calentar").className, "gold");
  assert.equal(neu.button("Jugar").className, "play");
  assert.ok(neu.panel.classList.contains("novato"));
  neu.press("Calentar");
  assert.deepEqual(neu.log, ["calentar"]);
});

test("inicio: cada cosa lleva a su lugar, y el lanzador, a su página", () => {
  const t = rig();
  t.front.menu("Se reparó tu guardado");
  assert.match(t.panel.textContent, /Se reparó tu guardado/);
  assert.match(t.button("Álbum").textContent, /5\/65/);
  assert.equal(catalog(t.state.bag), 65);
  t.panel.querySelector(".hero").onclick();
  let stopped = 0;
  t.panel.querySelector(".hero").click = () => t.log.push("tecla");
  for (const key of ["Enter", " ", "Tab"])
    t.panel
      .querySelector(".hero")
      .onkeydown({ key, preventDefault: () => stopped++ });
  assert.equal(stopped, 2);
  t.panel.querySelector(".channel button").click();
  for (const b of t.panel.querySelectorAll(".dock button")) b.click();
  t.panel.querySelector(".gear").click();
  assert.deepEqual(t.log, [
    "ver " + t.state.launcher,
    "tecla",
    "tecla",
    "canal",
    "album",
    "sobre",
    "logros",
    "ajustes",
  ]);
});

test("inicio: el sobre en espera y los logros nuevos se ven", () => {
  const t = rig(undefined, "5 h");
  progress(t.state).packs.push(0);
  t.front.menu("");
  assert.equal(t.button("Sobre").className, "later");
  assert.match(t.button("Sobre").textContent, /en 5 h/);
  assert.match(t.button("Logros").textContent, /1 sobre$/);
  assert.equal(t.button("Logros").className, "new-feats");
  progress(t.state).news.push("first");
  t.front.menu("");
  assert.match(t.button("Logros").textContent, /¡Nuevo!/);
});

test("Canal 99 aporta su tarjeta: campaña, programa al aire y a medias", () => {
  const { card } = modes.canal99.view,
    s = account();
  assert.equal(card(s).title, "CANAL 99 · CAMPAÑA");
  assert.equal(card(s).tazo, null);
  assert.equal(s.progress?.canal99, undefined, "verla no abre la cuenta");
  const tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 };
  s.progress = { canal99: { v: 1, found: [], prize: null, tour } };
  assert.equal(card(s).title, "CANAL 99 · PROGRAMA 1/2");
  assert.match(card(s).note, /^Sigue: .*Pancho/);
  assert.match(card(s).way, /^Sigues en: /);
  assert.deepEqual(card(s).tazo, { id: 48, k: 0 });
  s.progress.canal99.parked = {};
  assert.match(card(s).note, /^A medio programa: /);
  assert.match(card(s).way, /^A medio programa: /);
});

test("A jugar: cada renglón con lo que significa, si lo trae", () => {
  const t = rig();
  t.front.modes();
  assert.equal(t.title(), "A jugar");
  assert.match(t.button("Canal 99").dataset.note, /ayer no existía/);
  assert.equal(t.button("Volver").dataset.note, undefined);
  t.press("Volver");
  assert.deepEqual(t.log, ["home"]);
});

function knobs({ available = true, ua } = {}) {
  phone(ua);
  const s = stage(),
    log = [],
    state = account();
  let lesson = true;
  const settings = createSettings({
    ...{ state, panel: s.panel, screen: s.screen },
    save: () => log.push("save"),
    feel: (cue) => log.push(cue),
    haptics: { available, configure: (v) => log.push(v.level + v.ui) },
    tutorial: { on: () => lesson, set: (on) => (lesson = on) },
    install: async () => log.push("instalar"),
    home: () => log.push("home"),
  });
  return { ...s, log, state, settings };
}

test("Ajustes: cada cambio se guarda y se ve", () => {
  const t = knobs();
  t.settings.open();
  t.press("Sonido: sí");
  assert.equal(t.state.quiet, true);
  t.press("Sonido: no");
  assert.equal(t.state.quiet, false);
  t.press("Vibración: normal");
  assert.equal(t.state.haptics.level, "strong");
  t.press("Vibración: intensa");
  assert.equal(t.state.haptics.level, "off");
  t.press("Vibración en menús: sí");
  assert.equal(t.state.haptics.ui, false);
  t.press("Tutorial: sí");
  assert.ok(t.button("Tutorial: no"));
  assert.match(t.button("Tutorial").dataset.note, /Calentar/);
  t.press("Volver");
  assert.deepEqual(t.log, [
    "save",
    "save",
    "strongtrue",
    "save",
    "impact",
    "offtrue",
    "save",
    "impact",
    "offfalse",
    "save",
    "home",
  ]);
});

test("Ajustes: sin vibración lo dice, y en iPhone explica cómo instalar", () => {
  const t = knobs({ available: false, ua: "iPhone" });
  t.settings.open();
  t.press("Vibración no disponible");
  assert.deepEqual(t.log, []);
  t.press("Instalar en el teléfono");
  assert.equal(t.title(), "Instálalo");
  assert.equal(t.panel.querySelectorAll(".steps li").length, 3);
  t.press("Listo");
  assert.deepEqual(t.log, ["home"]);
});

test("Ajustes: la fila de Sonido de la pausa cambia y regresa", () => {
  const t = knobs();
  let back = 0;
  const [text, tap, cls] = t.settings.soundRow(() => back++);
  assert.equal(text, "Sonido: sí");
  assert.equal(cls, "small sound");
  tap();
  assert.equal(back, 1);
  assert.equal(t.state.quiet, true);
  assert.equal(t.settings.soundRow(() => {})[2], "small sound off");
});
