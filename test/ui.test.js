// UX-3: piezas de pantalla de src/ui.js y src/ui-css.js (arreglos rápidos
// de la auditoría UI). Lo de DOM corre sobre objetos falsos mínimos.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh } from "../src/collection.js";
import { KEY, loadSave } from "../src/save.js";
import { seeded } from "../src/rng.js";
import { surrender } from "../src/modes/canal99/view.js";
import { house } from "../src/modes/calle/view.js";
import * as ui from "../src/ui.js";
import { addStyles, css } from "../src/ui-css.js";

const dir = new URL("./fixtures/saves/", import.meta.url);
const memory = (value) => {
  const m = new Map(value == null ? [] : [[KEY, value]]);
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};
const quiet = { warn() {}, error() {} };
const boot = (raw) =>
  loadSave(memory(raw), { rand: seeded(7), now: 1.8e12, log: quiet }).state;

test("novato: una cuenta nueva sí, hasta jugar Calentar", () => {
  const s = fresh(seeded(1));
  assert.equal(ui.novato(s), true);
  s.warmed = true;
  assert.equal(ui.novato(s), false);
});

test("novato: abrir el sobre gratis o mirar Canal 99 no lo quita", () => {
  const s = fresh(seeded(1));
  s.bag.push({ id: 30, k: 0, uid: 9, got: { how: "sobre", at: 1 } });
  s.bag.push({ id: 60, k: 0, uid: 10, got: { how: "regalo-aqua", at: 1 } });
  s.last = 1;
  s.progress = {
    canal99: { tours: 0, wins: 0, found: [], tour: null, prize: null },
    // Entrar al expediente sin presentarse.
    club: { attempts: 0, passed: 0, run: null },
  };
  s.mastery = { stats: {}, earned: {}, packs: [], news: [] };
  assert.equal(ui.novato(s), true);
});

test("novato: cualquier rastro de juego lo quita", () => {
  const cases = [
    (s) => (s.coach = 3),
    (s) => (s.duo = ["Ana", "Beto"]),
    (s) => (s.active = { table: [], won: [[], []] }),
    (s) => (s.progress = { canal99: { tour: { at: 0 } } }),
    (s) => (s.progress = { canal99: { tours: 1 } }),
    (s) => (s.progress = { canal99: { parked: {} } }),
    (s) => (s.progress = { club: { attempts: 1, run: null } }),
    (s) => (s.mastery = { stats: { wins: 1 } }),
    (s) => s.bag.push({ id: 3, k: 0, uid: 20, got: { how: "reta" } }),
    (s) => s.bag.push({ id: 3, k: 0, uid: 20 }),
  ];
  for (const mark of cases) {
    const s = fresh(seeded(1));
    mark(s);
    assert.equal(ui.novato(s), false, mark.toString());
  }
  assert.equal(ui.novato({}), true);
});

test("novato: ningún guardado viejo con juego ve el inicio atenuado", () => {
  // Ninguna forma histórica trae `warmed`: cuentan los rastros de juego.
  // campos-de-menos y version-futura no traen ninguno (la del futuro se
  // juega en memoria con una cuenta nueva): para el juego son nuevas.
  const played = [
    "actual-fase73.json",
    "campos-de-mas.json",
    "v1-fase6.json",
    "v2-antes-album.json",
    "v2-fase12-tres-rivales.json",
    "v2-fase7-un-rival.json",
    "v2-tito-sin-plan.json",
  ];
  for (const name of played) {
    const state = boot(fs.readFileSync(new URL(name, dir), "utf8"));
    assert.equal(ui.novato(state), false, name);
  }
  for (const name of ["campos-de-menos.json", "version-futura.json"]) {
    const state = boot(fs.readFileSync(new URL(name, dir), "utf8"));
    assert.equal(ui.novato(state), true, name);
  }
  assert.equal(ui.novato(boot(null)), true, "sin guardado");
});

test("textos: rendirse, deslizar y copias numeradas", () => {
  assert.equal(surrender(true), "Si te rindes, vas a la revancha.");
  assert.equal(surrender(false), "Si te rindes, se corta la señal.");
  assert.equal(ui.swipe(true), "Arrastra");
  assert.equal(ui.swipe(false), "Desliza");
  assert.equal(ui.verb, "Desliza");
  const a = { uid: 1 },
    b = { uid: 2 },
    fin = () => "Plástico";
  assert.equal(ui.copyName(a, [a], fin, 1), "Plástico · Lanzador");
  assert.equal(ui.copyName(b, [a, b], fin, 1), "Copia 2 · Plástico");
  assert.equal(ui.copyName(a, [a, b], fin, 1), "Copia 1 · Plástico · Lanzador");
  assert.equal(ui.launchWith(a, [a], 1), "Es tu lanzador");
  assert.equal(ui.launchWith(b, [b], 1), "Lanzar con esta");
  assert.equal(ui.launchWith(a, [a, b], 1), "Lanzas con la copia 1");
  assert.equal(ui.launchWith(b, [a, b], 1), "Lanzar con la copia 2");
});

test("coachTop: bajo el HUD si cabe antes de la torre", () => {
  assert.equal(ui.coachTop({ hud: 100, pile: 300, card: 90 }), 108);
  assert.equal(ui.coachTop({ hud: 100, pile: 200, card: 90 }), null);
  assert.equal(ui.coachTop({ hud: 100, pile: 200, card: 84, gap: 8 }), 108);
});

// Un elemento falso con lo justo para action, nudge y seat.
function el(tag, rect = {}) {
  const classes = new Set();
  return {
    tag,
    style: {},
    children: [],
    textContent: "",
    hidden: false,
    offsetWidth: 0,
    rect: { top: 0, bottom: 0, width: 10, height: 10, ...rect },
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
    },
    getBoundingClientRect() {
      return this.rect;
    },
    append(...k) {
      this.children.push(...k);
    },
  };
}

test("action: botón con su acción, o etiqueta sin ella", () => {
  const doc = { createElement: (t) => el(t) };
  const fn = () => {};
  const b = ui.action(["Jugar", fn, "gold"], doc);
  assert.equal(b.tag, "button");
  assert.equal(b.onclick, fn);
  assert.equal(b.className, "gold");
  const l = ui.action(["Es tu lanzador", null, "label"], doc);
  assert.equal(l.tag, "span");
  assert.equal(l.onclick, undefined);
  assert.equal(ui.action(["Sin clase", fn], doc).className, "");
});

test("nudge: se sacude, vibra, dice cuánto falta y vuelve sola", async () => {
  const line = el("span");
  line.textContent = "en 5 h";
  const b = el("button");
  b.querySelector = () => line;
  const buzzed = [];
  ui.nudge(b, "Vuelve en 5 h", (...a) => buzzed.push(a), 5);
  assert.ok(b.classList.contains("nudge"));
  assert.equal(line.textContent, "Vuelve en 5 h");
  assert.deepEqual(buzzed, [["select", { ui: true }]]);
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(!b.classList.contains("nudge"));
  assert.equal(line.textContent, "en 5 h");
  // Sin span, el texto es el del botón; si el contador lo cambió en el
  // camino, no se pisa. Sin háptico también funciona.
  const plain = el("button");
  plain.querySelector = () => null;
  plain.textContent = "Sobre en 5 h";
  ui.nudge(plain, "Vuelve en 5 h", undefined, 5);
  plain.textContent = "Sobre en 4 h";
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(plain.textContent, "Sobre en 4 h");
});

test("seat: normal, compacta o pegada a la torre; se re-sienta con #say", () => {
  const observers = [];
  globalThis.MutationObserver = class {
    constructor(fn) {
      this.fn = fn;
      observers.push(this);
    }
    observe(target, options) {
      this.target = target;
      this.options = options;
    }
  };
  const header = el("header", { bottom: 60 }),
    gone = el("button", { bottom: 500, width: 0, height: 0 }),
    say = el("div", { bottom: 120 }),
    canvas = el("canvas", { top: 0 }),
    main = el("main", { top: 0 }),
    coach = el("div");
  main.querySelector = (q) => (q === "#say" ? say : canvas);
  main.querySelectorAll = () => [header, gone, say];
  coach.parentElement = main;
  // Normal: 90 de alto entre 120 y 300.
  coach.offsetHeight = 90;
  ui.seat(coach, 300);
  assert.equal(coach.style.top, "128px");
  assert.ok(!coach.classList.contains("compact"));
  assert.equal(observers.length, 1);
  assert.equal(observers[0].target, say);
  // Compacta: la normal no cabe, la compacta (60) sí.
  Object.defineProperty(coach, "offsetHeight", {
    get: () => (coach.classList.contains("compact") ? 60 : 90),
    configurable: true,
  });
  ui.seat(coach, 200);
  assert.equal(coach.style.top, "128px");
  assert.ok(coach.classList.contains("compact"));
  // Ni así: arriba de la torre, tapando el HUD.
  ui.seat(coach, 180);
  assert.equal(coach.style.top, "112px");
  // #say cambia: se vuelve a sentar con la última torre, una sola vez
  // observado; oculto no se mueve.
  say.rect.bottom = 60;
  observers[0].fn();
  assert.equal(coach.style.top, "68px");
  coach.hidden = true;
  say.rect.bottom = 120;
  observers[0].fn();
  assert.equal(coach.style.top, "68px");
  assert.equal(observers.length, 1);
  delete globalThis.MutationObserver;
});

test("ui-css: estilos al final del body, una regla por arreglo", () => {
  const body = el("body"),
    doc = { body, createElement: (t) => el(t) };
  const s = addStyles(doc);
  assert.equal(body.children[0], s);
  assert.equal(s.id, "ux3");
  assert.equal(s.textContent, css);
  for (const rule of [
    "#coach.compact",
    "section:has(.regla) .actions",
    "section > span.label",
    "section.novato .dock .ready:not(.welcome)",
    "@keyframes nudge",
    "prefers-reduced-motion",
  ])
    assert.ok(css.includes(rule), rule);
});

test("seat: si solo cabe sin el diálogo, el diálogo se calla (UX-2)", () => {
  globalThis.MutationObserver = class {
    observe() {}
  };
  const header = el("header", { bottom: 60 }),
    say = el("div", { bottom: 120 }),
    canvas = el("canvas", { top: 0 }),
    main = el("main", { top: 0 }),
    coach = el("div");
  main.querySelector = (q) => (q === "#say" ? say : canvas);
  main.querySelectorAll = (q) => (q === "#say" ? [say] : [header]);
  coach.parentElement = main;
  coach.offsetHeight = 90;
  // Bajo el diálogo no cabe (120 + 90 + 16 > 200); bajo el encabezado sí.
  ui.seat(coach, 200);
  assert.equal(coach.style.top, "68px");
  assert.ok(say.classList.contains("tapado"));
  // Con el diálogo oculto ya cabe sin callarlo.
  say.hidden = true;
  ui.seat(coach, 200);
  assert.equal(coach.style.top, "68px");
  assert.ok(!say.classList.contains("tapado"));
  // Si cabe con el diálogo, se queda.
  say.hidden = false;
  ui.seat(coach, 300);
  assert.equal(coach.style.top, "128px");
  assert.ok(!say.classList.contains("tapado"));
  delete globalThis.MutationObserver;
  assert.ok(css.includes("#say.tapado"));
  assert.ok(css.includes("section.pausa .actions"));
});

test("seat: pegada a la torre calla el diálogo y no reescribe su clase (sin bucle)", () => {
  // En el DOM, classList.remove escribe el atributo aunque la clase no
  // esté, y el observador de #say vuelve a llamar a seat: bucle sin fin.
  const observers = [];
  globalThis.MutationObserver = class {
    constructor(fn) {
      observers.push(fn);
    }
    observe() {}
  };
  const header = el("header", { bottom: 60 }),
    say = el("div", { bottom: 120 }),
    canvas = el("canvas", { top: 0 }),
    main = el("main", { top: 0 }),
    coach = el("div");
  let writes = 0;
  const { remove, toggle } = say.classList;
  say.classList.remove = (c) => (writes++, remove(c));
  say.classList.toggle = (c, on) => {
    if (say.classList.contains(c) !== on) writes++;
    return toggle(c, on);
  };
  main.querySelector = (q) => (q === "#say" ? say : canvas);
  main.querySelectorAll = (q) => (q === "#say" ? [say] : [header]);
  coach.parentElement = main;
  coach.offsetHeight = 90;
  ui.seat(coach, 100);
  assert.ok(say.classList.contains("tapado"));
  writes = 0;
  for (let i = 0; i < 3; i++) observers[0]();
  assert.equal(writes, 0);
  assert.equal(coach.style.top, "2px");
  delete globalThis.MutationObserver;
});

test("pausa: una para todos los modos; cada uno trae su regla", () => {
  const calle = ui.pausa({
    rule: "Tres chapas por lado. Si volteas, repites.",
  });
  assert.match(calle, /^<div class="regla"><b>La regla<\/b><small>Tres chapas/);
  assert.doesNotMatch(calle, /Cómo se gana/);
  assert.match(calle, /class="ensena">¿Cómo se lanza\?<\/button><\/div>$/);
  const tele = ui.pausa({ rule: "Con todo", extra: "<ol></ol>", how: "Gana" });
  assert.match(tele, /Con todo<\/small><ol><\/ol><b class="como">Cómo se gana/);
  // Sonido como ícono y las salidas en una fila, sin columnas fijas: la
  // calle trae una salida y Canal 99 dos.
  assert.match(css, /section\.pausa \.actions \{\s*flex-flow: row wrap/);
  assert.match(
    css,
    /section\.pausa \.actions button\.sound \{\s*flex: 0 0 48px/,
  );
  assert.doesNotMatch(css, /grid-template-columns: 48px 1fr 1fr/);
});

test("pausa de la calle: cómo se gana y, de a devis, lo que está en juego", () => {
  const mentis = ui.pausa(house(false)),
    devis = ui.pausa(house(true));
  assert.match(mentis, /Tres chapas por lado/);
  assert.match(mentis, /Cómo se gana<\/b><small>Gana quien se lleve más\./);
  assert.doesNotMatch(mentis, /En juego/);
  assert.match(devis, /Gana quien se lleve más\.<br>En juego: tus 3 chapas\./);
});

test("Vitrina: segunda toma, copia activa y procedencia al cambiar de tazo", () => {
  const tito = { id: 55, uid: 1, k: 0 };
  const other = { ...tito, uid: 2 };
  const props = {
    background: '" style="background-image:url(frente)',
    alternate: "toma-b.webp",
    back: "reverso.webp",
    group: "Canal 99",
    generation: "",
    launcher: other.uid,
    origin: (o) => "Premio " + o.uid,
  };
  const html = ui.vitrina(tito, [tito, other], props);
  assert.match(html, /class="lent lenticular".*url\(toma-b.webp\)/);
  assert.match(html, /url\(reverso.webp\)/);
  assert.match(html, /#56 · Canal 99/);
  assert.match(html, /data-uid="1" class="on"/);
  assert.match(html, /data-uid="2" class=""/);
  assert.match(html, /Copia 2 · Lenticular · Lanzador/);
  assert.match(html, /Premio 1.*Premio 2/);
  const metal = { id: 0, uid: 3, k: 2 };
  const plain = ui.vitrina(metal, [metal], {
    ...props,
    alternate: null,
    group: "Críptidos",
    generation: " · Gen I",
  });
  assert.match(plain, /class="disc metal"/);
  assert.match(plain, /#1 · Críptidos · Gen I/);
  assert.doesNotMatch(plain, /class="lent|Copia 1|Lanzador/);
});
