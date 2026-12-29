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

// Los modos de verdad, en el orden de game.js; sus puertas solo anotan.
function shells(state, s, log) {
  const con = Object.fromEntries(
      Object.keys(modes).map((id) => [id, () => () => log.push(id)]),
    ),
    host = { ...{ kit: s.kit, panel: s.panel, con } };
  return [
    modes.canal99.shell({ ...host, state }),
    modes.club.shell({ ...host, state: () => state }),
    modes.calle.shell({ ...host, state }),
  ];
}
function rig(state = { ...account(), warmed: true }, left = "", welcome = 0) {
  phone();
  const s = stage(),
    log = [],
    go = (name) => () => log.push(name);
  const front = createHome({
    ...{ state, kit: s.kit, panel: s.panel, screen: s.screen },
    packs: {
      wait: () => left,
      countdown: (b, show) => (show(left, welcome), (b.onclick = go("sobre"))),
      gift: () => {},
    },
    album: { open: go("album"), inspect: (d) => log.push("ver " + d.uid) },
    entries: () => shells(state, s, log).map((m) => m.entry()),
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
  assert.match(first.textContent, /Canal 99/, "la campaña, antes de Jugar");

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
  assert.match(t.button("Álbum").textContent, /5\/97/);
  assert.equal(catalog(t.state.bag), 97);
  t.panel.querySelector(".hero").onclick();
  let stopped = 0;
  t.panel.querySelector(".hero").click = () => t.log.push("tecla");
  for (const key of ["Enter", " ", "Tab"])
    t.panel
      .querySelector(".hero")
      .onkeydown({ key, preventDefault: () => stopped++ });
  assert.equal(stopped, 2);
  t.panel.querySelector(".campana").click();
  for (const b of t.panel.querySelectorAll(".dock button")) b.click();
  t.panel.querySelector(".gear").click();
  assert.deepEqual(t.log, [
    "ver " + t.state.launcher,
    "tecla",
    "tecla",
    "canal99",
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

test("inicio: el botón Sobre anuncia los de bienvenida, sin mover a Calentar", () => {
  const t = rig(account(), "", 3);
  t.front.menu("");
  assert.match(t.button("Sobre").textContent, /3 de bienvenida\s*$/);
  assert.equal(t.button("Sobre").className, "ready welcome");
  assert.equal(t.button("Calentar").className, "gold");
});

test("Canal 99 aporta su tarjeta: campaña, programa al aire y a medias", () => {
  const { card } = modes.canal99.view,
    s = account();
  assert.equal(card(s).title, "Canal 99 · TeleChapas");
  assert.equal(card(s).ongoing, false);
  assert.equal(card(s).tazo, null);
  assert.equal(s.progress?.canal99, undefined, "verla no abre la cuenta");
  const tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 };
  s.progress = { canal99: { v: 1, found: [], prize: null, tour } };
  assert.equal(card(s).title, "Canal 99 · Programa 1 de 2");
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
  assert.deepEqual(
    t.panel.querySelectorAll("h2").map((h) => h.textContent),
    ["Campañas", "Partidas rápidas", "Práctica"],
  );
  const rows = t.panel.querySelectorAll(".modo");
  assert.deepEqual(
    rows.map((b) => b.querySelector("span").textContent),
    ["Canal 99", "De a mentís", "De a devis", "Reta con un amigo", "Calentar"],
  );
  for (const b of rows) {
    // El lector dice el nombre y, aparte, lo que significa.
    const [name, note] = b.children;
    assert.equal(b.getAttribute("aria-labelledby"), name.attrs.id);
    assert.equal(b.getAttribute("aria-describedby"), note.attrs.id);
    assert.ok(note.textContent.length > 10, name.textContent);
    b.click();
  }
  t.press("Volver");
  const street = ["calle", "calle", "calle"];
  assert.deepEqual(t.log, ["canal99", ...street, "calentar", "home"]);
});

// ── Las dos campañas ────────────────────────────────────────────────────
const invited = (state, at = "opened") => (
  state.inbox.push({ id: modes.club.unlock.id, state: at, at: 1 }),
  state
);
const veteran = () => ({ ...account(), warmed: true });
const examined = (s, at = 0) => {
  modes.club.run.begin(s, { seed: 5, now: 1 }).at = at;
  return s;
};
const tuned = (s) => {
  const tour = { id: 1, seed: 5, eps: ["pancho", "tito"], at: 0 };
  (s.progress ??= {}).canal99 = { v: 1, found: [], prize: null, tour };
  return s;
};
const titles = (t) =>
  t.panel.querySelectorAll(".campana strong").map((b) => b.textContent);
const cards = (state) => {
  const t = rig(state);
  t.front.menu("");
  return titles(t);
};
const CANAL = "Canal 99 · TeleChapas",
  CLUB = "El Club de la Última Chapa";

test("antes de la invitación, nada delata al Club", () => {
  const pending = invited(veteran(), "pending");
  for (const state of [account(), veteran(), pending]) {
    const t = rig(state);
    t.front.menu("");
    assert.deepEqual(titles(t), [CANAL]);
    assert.equal(t.panel.querySelector(".campanas").childNodes.length, 1);
    const home = t.panel.textContent;
    t.front.modes();
    assert.equal(t.panel.querySelectorAll(".modo").length, 5);
    assert.doesNotMatch(home + t.panel.textContent, /Club|carta|examen/i);
    assert.equal(state.progress?.club, undefined, "mirar no crea el slot");
  }
});

test("la carta sin abrir ocupa su lugar, sin decir de quién es", () => {
  const t = rig(invited(veteran(), "delivered"));
  t.front.menu("");
  assert.deepEqual(titles(t), ["Una carta para ti", CANAL]);
  assert.doesNotMatch(t.panel.textContent, /Club|prueba/i);
  t.panel.querySelector(".campana").click();
  t.front.modes();
  assert.doesNotMatch(t.panel.textContent, /Club|prueba/i);
  t.press("Una carta para ti");
  assert.deepEqual(t.log, ["club", "club"]);
});

test("la carta va antes que una campaña a medias; en «A jugar», no", () => {
  const t = rig(tuned(invited(veteran(), "delivered")));
  t.front.menu("");
  assert.deepEqual(titles(t), [
    "Una carta para ti",
    "Canal 99 · Programa 1 de 2",
  ]);
  t.front.modes();
  const rows = t.panel.querySelectorAll(".modo span").map((b) => b.textContent);
  assert.deepEqual(rows.slice(0, 2), ["Canal 99", "Una carta para ti"]);
});

test("Canal 99 presume lo ganado solo sin programación en curso", () => {
  const { card } = modes.canal99.view,
    s = tuned(veteran()),
    slot = s.progress.canal99;
  slot.wins = 2;
  assert.match(card(s).note, /^Sigue: /);
  slot.tour = null;
  assert.equal(card(s).note, "2 programaciones ganadas");
  s.mastery = { stats: { perfect: 1 } };
  assert.equal(card(s).note, "2 programaciones ganadas\u00a0· 1 sin revancha");
  slot.wins = 1;
  assert.match(card(s).note, /^1 programación ganada\s/);
  slot.wins = 0;
  assert.equal(card(s).note, "Cinco programas por ganar");
});

test("orden: primero lo que está a medias; si no, el de siempre", () => {
  const open = () => invited(veteran()),
    halfway = "El Club · Prueba 2 de 4",
    aired = "Canal 99 · Programa 1 de 2";
  assert.deepEqual(cards(open()), [CANAL, CLUB]);
  assert.deepEqual(cards(examined(open(), 1)), [halfway, CANAL]);
  const both = tuned(examined(open(), 1));
  assert.deepEqual(cards(both), [aired, halfway]);
  both.progress.club.run = null;
  assert.deepEqual(cards(both), [aired, CLUB]);
  // «A jugar» sigue el mismo orden.
  const t = rig(examined(open(), 1));
  t.front.modes();
  assert.match(t.panel.querySelector(".modo").textContent, /^El Club/);
});

test("un tercer modo entra con la misma entrada, sin tocar el inicio", () => {
  const s = stage(),
    log = [],
    open = () => log.push("tercero"),
    host = { ...{ state: veteran(), kit: s.kit, panel: s.panel } },
    card = { title: "Tercero", note: "Nuevo", art: "", cls: "x", open },
    third = { group: "campana", ongoing: true, card };
  const front = createHome({
    ...{ ...host, screen: s.screen },
    packs: { wait: () => "", countdown: () => {}, gift: () => {} },
    entries: () => [
      ...shells(host.state, s, log).map((m) => m.entry()),
      { ...third, rows: [["Tercero", open, "x", "Nuevo"]] },
    ],
  });
  front.menu("");
  assert.deepEqual(titles(s), ["Tercero", CANAL]);
  s.panel.querySelector(".campana").click();
  front.modes();
  s.press("Tercero");
  assert.deepEqual(log, ["tercero", "tercero"]);
});

test("el Club dice en qué va, y no destapa a quien sigue cubierto", () => {
  const { card } = modes.club.portada,
    names = Object.values(modes.club.encounters).map((e) => e.opponent.name),
    s = examined(invited(veteran())),
    p = s.progress.club,
    kit = { art: () => undefined };
  assert.match(card(null, kit).note, /Cuatro pruebas/);
  for (const [at, name] of names.entries()) {
    p.run.at = at;
    const c = card(p, kit),
      all = Object.values(c).join(" ");
    assert.equal(c.title, "El Club · Prueba " + (at + 1) + " de 4");
    assert.equal(c.note, "Sigue: " + name + "\u00a0· te queda 1 chapa");
    for (const other of names)
      if (other !== name) assert.ok(!all.includes(other));
    // Sin el paquete: la marca, y una <img> sin src que espera su retrato.
    const id = modes.club.config.ORDER[at];
    assert.ok(c.art.includes('data-activo="assets/club/fichas/' + id));
    assert.ok(c.art.includes("<svg") && !c.art.includes("src="));
  }
  assert.match(card(p, { art: (k) => "blob:" + k }).art, / src="blob:/);
  p.run.match = {};
  assert.match(card(p, kit).note, /^A media prueba: .*\s· 1 chapa$/);
  p.run = null;
  p.last = { enc: "fortuna", outcome: "fail" };
  assert.match(card(p, kit).note, /llegaste a la 2 de 4/);
  p.member = { number: "0003", rank: "<b>Socio titular" };
  p.best = 6;
  assert.equal(card(p, kit).title, "El Club · Socio Nº 0003");
  assert.equal(
    card(p, kit).note,
    "&lt;b&gt;Socio titular\u00a0· récord: 6 chapas",
  );
  p.run = { at: 4, done: true, pool: [] };
  assert.match(card(p, kit).title, /Aprobado/);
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
