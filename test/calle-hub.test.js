// Las pantallas de la calle (src/modes/calle/hub.js), sobre el DOM mínimo de
// dom.js: qué se puede apostar, en qué orden se guarda y se pone la mesa, y
// qué dice cada salida. La partida entera, en e2e/devis.js.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import { modes, rivals } from "../src/modes/index.js";
import { finish, fresh } from "../src/collection.js";
import { settleProgress } from "../src/mastery.js";
import { grant } from "../src/progress/bus.js";
import { migrate } from "../src/save.js";
import { bind } from "../src/ui/screens.js";
import { finishName } from "../src/ui.js";
import { seeded } from "../src/rng.js";

function rig() {
  const s = stage(),
    log = [],
    state = migrate(fresh(seeded(1)), seeded(1));
  state.foe = "lola";
  const mine = grant(
    state,
    [24, 25, 26].map((id) => ({ id, k: 0, got: { how: "sobre", at: 0 } })),
  );
  let match = null;
  const street = modes.calle.shell({
    ...{ state, panel: s.panel, kit: { ...s.kit, finishName } },
    save: () => log.push("save"),
    paint: (p, on) => s.screen(p.title, p.body, bind(p.actions, on)),
    feel: (cue) => log.push(cue),
    say: (event) => log.push("dice " + event),
    home: () => log.push("home"),
    table: (m) => ((match = m), log.push(m ? "mesa" : "sin mesa")),
    notice: (t) => log.push(t),
    con: { calle: (fn) => fn },
    ended: (m, how) => (
      log.push("fin " + how),
      settleProgress(state, m, modes.calle, how)
    ),
  });
  const cell = (d) =>
    s.panel
      .querySelectorAll("#grid button")
      .find(
        (b) =>
          b.textContent.startsWith("chapa " + d.id) &&
          b.textContent.includes("Protegida") === !!d.safe,
      );
  return { ...s, log, state, mine, street, cell, match: () => match };
}
const all = (t) => t.panel.querySelector('[data-ver="todos"]').click();
const chosen = (t) => t.panel.querySelectorAll("#grid .selected").length;

test("la calle: sus tres renglones en «A jugar»", () => {
  const t = rig(),
    { group, rows } = t.street.entry();
  assert.equal(group, "rapida");
  assert.deepEqual(
    rows.map((r) => r[0]),
    ["De a mentís", "De a devis", "Reta con un amigo"],
  );
  for (const [i, title] of [
    "De a mentís",
    "De a devis",
    "Reta con un amigo",
  ].entries()) {
    rows[i][1]();
    assert.equal(t.title(), title);
  }
});

test("de a devis: empieza vacía, tres a lo más y algo en riesgo", () => {
  const t = rig(),
    safe = t.state.bag.filter((d) => d.safe && d.uid !== t.state.launcher);
  t.street.prepare(true);
  all(t);
  assert.deepEqual(t.log, ["sin mesa", "save"], "surte a los rivales y guarda");
  assert.equal(chosen(t), 0);
  assert.equal(t.button("Jugar con Lola").disabled, true);
  for (const d of safe.slice(0, 3)) t.cell(d).click();
  assert.equal(chosen(t), 3);
  assert.equal(t.button("Jugar con Lola").disabled, true);
  assert.match(
    t.panel.querySelector(".offer small").textContent,
    /Arriesga al menos una/,
  );
  // El cuarto no entra; sacar uno hace lugar.
  t.log.length = 0;
  t.cell(t.mine[0]).click();
  assert.equal(chosen(t), 3);
  assert.deepEqual(t.log, [], "lo que no cambia no vibra");
  t.cell(safe[0]).click();
  t.cell(t.mine[0]).click();
  assert.equal(t.button("Jugar con Lola").disabled, false);
  assert.deepEqual(t.log, ["select", "select"]);
});

// Las fichas de Repetidos, en orden: qué dicen y sus botones.
const fichas = (t) =>
  t.panel.querySelectorAll("#grid .repe").map((el) => ({
    id: Number(el.querySelector(".face").dataset.id),
    times: el.querySelector(".count").textContent,
    says: el.querySelector(".cuantas").textContent,
    put: () => el.querySelector(".pon").click(),
    take: el.querySelector(".quita"),
  }));
const tab = (t, id) => t.panel.querySelector(`[data-ver="${id}"]`);
const add = (t, ...list) =>
  grant(
    t.state,
    list.map((d) => ({ k: 0, ...d, got: { how: "sobre", at: 0 } })),
  );

test("de a devis: abre en Repetidos, una ficha por personaje y acabado", () => {
  const t = rig();
  // Tres Devoralunas de plástico más y dos Kraken metálicos.
  add(
    t,
    { id: 24 },
    { id: 24 },
    { id: 24 },
    { id: 30, k: 2 },
    { id: 30, k: 2 },
  );
  t.state.foe = "chuy";
  t.street.prepare(true);
  assert.equal(tab(t, "repes").getAttribute("aria-pressed"), "true");
  assert.equal(tab(t, "repes").textContent, "Repetidas (7)");
  assert.equal(tab(t, "todos").textContent, "Todas (15)");
  // Más copias primero; a igualdad, el plástico antes que el metálico.
  assert.deepEqual(
    fichas(t).map((f) => [f.id, f.times, f.says]),
    [
      [24, "×4", "Te sobran 3"],
      [1, "×2", "Te sobra 1"],
      [2, "×2", "Te sobra 1"],
      [4, "×2", "Te sobra 1"],
      [30, "×2", "Te sobra 1"],
    ],
  );
  assert.equal(t.panel.querySelector(".aviso"), null);
});

test("de a devis: tocar la ficha pone una, «−» la quita, y siempre conservas una", () => {
  const t = rig();
  t.street.prepare(true);
  t.log.length = 0;
  fichas(t)[0].put();
  let [first] = fichas(t);
  assert.equal(first.says, "Pones 1 de 1");
  assert.match(t.panel.textContent, /Llevas 1 de 3/);
  first.put();
  assert.equal(fichas(t)[0].says, "Pones 1 de 1", "la protegida se queda");
  assert.deepEqual(t.log, ["select"], "lo que no cambia no vibra");
  fichas(t)[0].take.click();
  [first] = fichas(t);
  assert.deepEqual([first.says, first.take], ["Te sobra 1", null]);
  for (const i of [0, 1, 2]) fichas(t)[i].put();
  assert.equal(t.button("Jugar con Lola").disabled, false);
  // Con tres puestos no entra otro.
  add(t, { id: 24 });
  t.street.prepare(true);
  for (const i of [0, 1, 2, 3]) fichas(t)[i].put();
  assert.equal(fichas(t).filter((f) => f.take).length, 3);
});

test("de a devis: filtro y rival no pierden lo elegido ni el lugar de la lista", () => {
  const t = rig(),
    grid = () => t.panel.querySelector("#grid");
  t.street.prepare(true);
  fichas(t)[0].put();
  grid().scrollTop = 40;
  tab(t, "todos").click();
  assert.equal(grid().scrollTop, 0);
  assert.equal(chosen(t), 1, "se ve puesto en Todos");
  t.cell(t.mine[0]).click();
  grid().scrollTop = 90;
  t.panel.querySelector('[data-who="chuy"]').click();
  assert.equal(grid().scrollTop, 90);
  tab(t, "repes").click();
  assert.equal(grid().scrollTop, 40);
  assert.match(t.panel.textContent, /Llevas 2 de 3/);
  fichas(t)[1].put();
  t.press("Jugar con " + rivals.chuy.name);
  t.press("Cambiar");
  assert.equal(grid().scrollTop, 40);
  assert.match(t.panel.textContent, /Llevas 3 de 3/);
});

test("de a devis: sin repetidos abre en Todos; con pocos, lo dice", () => {
  const t = rig();
  t.state.bag = t.state.bag.filter((d) => d.safe || d.id >= 24);
  t.street.prepare(true);
  assert.equal(tab(t, "todos").getAttribute("aria-pressed"), "true");
  assert.match(t.cell(t.mine[0]).textContent, /¡Única! · en riesgo/);
  tab(t, "repes").click();
  assert.match(t.panel.querySelector(".aviso").textContent, /No tienes/);
  add(t, { id: 24 });
  t.street.prepare(true);
  assert.equal(fichas(t).length, 1);
  assert.match(t.panel.querySelector(".aviso").textContent, /no llegas a tres/);
});

test("de a mentís no lleva filtro", () => {
  const t = rig();
  t.street.prepare(false);
  assert.equal(t.panel.querySelector(".filtro"), null);
});

test("de a devis: otro rival se guarda, y se sella manteniendo", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const t = rig();
  t.street.prepare(true);
  all(t);
  t.panel.querySelector('[data-who="chuy"]').click();
  assert.equal(t.state.foe, "chuy");
  for (const d of t.mine) t.cell(d).click();
  t.press("Jugar con " + rivals.chuy.name);
  assert.equal(t.title(), "¿Va?");
  assert.equal(t.panel.querySelectorAll(".ritual .mine .token").length, 3);
  t.press("Cambiar");
  assert.equal(chosen(t), 3);
  t.press("Jugar con " + rivals.chuy.name);
  const hold = t.panel.querySelector(".hold"),
    down = () => hold.onpointerdown({ preventDefault() {} });
  down();
  mock.timers.tick(800);
  hold.onpointerup();
  mock.timers.tick(800);
  hold.onclick({ detail: 1 });
  assert.equal(t.match(), null, "ni soltar antes ni un toque la sellan");
  t.log.length = 0;
  down();
  mock.timers.tick(900);
  const m = t.match();
  assert.equal(t.state.active, m);
  assert.equal(m.real, true);
  assert.equal(m.rival, "chuy");
  assert.deepEqual(t.log, [
    "save",
    "mesa",
    "Volado · " + (m.turn ? "empieza " + rivals.chuy.name : "empiezas tú"),
    "dice start",
    "wager",
  ]);
  mock.timers.reset();
});

test("de a mentís: recuerda los tres últimos y la revancha va directo a la mesa", () => {
  const t = rig();
  t.street.prepare(false);
  assert.equal(chosen(t), 3, "ya vienen puestos");
  t.press("Jugar con Lola");
  const first = t.state.practice;
  assert.equal(first.length, 3);
  assert.equal(t.match().real, false);
  t.state.active = null;
  t.street.prepare(false, false, true);
  assert.deepEqual(t.state.practice, first);
  assert.equal(t.state.active, t.match());
});

test("la reta: nombres limpios, seis tazos prestados y a la mesa", () => {
  const t = rig();
  t.street.entry().rows[2][1]();
  t.panel.querySelector("#one").value = '<b>"Ana"</b>';
  t.panel.querySelector("#two").value = "  ";
  t.press("¡A jugar!");
  const m = t.match();
  assert.deepEqual(m.duo, ["Ana", "Dos"]);
  assert.deepEqual(t.state.duo, m.duo);
  assert.equal(m.table.length, 6);
  assert.ok(m.table.every((d) => d.uid == null));
  assert.deepEqual(t.log, [
    "save",
    "mesa",
    `Volado · empieza ${m.duo[m.turn]} · pásale el teléfono`,
  ]);
  // Al terminar, Otra repite la reta con los mismos dos.
  t.state.active = null;
  t.street.results(m, finish(t.state), new Set());
  t.press("Otra");
  assert.deepEqual(t.match().duo, ["Ana", "Dos"]);
  assert.notEqual(t.match(), m);
});

// Una partida de a devis en la mesa, con tus tres tazos en juego.
function playing(real) {
  const t = rig();
  t.street.prepare(real);
  if (real) {
    all(t);
    for (const d of t.mine) t.cell(d).click();
    t.press("Jugar con Lola");
    t.panel.querySelector(".hold").onclick({ detail: 0 });
  } else t.press("Jugar con Lola");
  t.log.length = 0;
  return t;
}

test("abandonar de a devis cede lo que quedaba y lo dice", () => {
  const t = playing(true),
    { exits, how } = t.street.pause(),
    had = t.state.bag.length;
  assert.match(how, /En juego: tus 3 chapas/);
  assert.equal(exits[0][0], "Abandonar y ceder las restantes");
  exits[0][1]();
  assert.equal(t.state.active, null);
  assert.equal(t.state.bag.length, had - 3);
  assert.equal(t.title(), "Abandonaste");
  assert.deepEqual(t.log, ["fin quit", "save", "defeat"]);
  t.press("Revancha");
  assert.equal(t.title(), "Revancha");
  assert.equal(t.panel.querySelector(".foes"), null, "contra el mismo");
  assert.match(t.panel.textContent, /Lola acepta .*\. Tiene 3 que te ganó\./);
});

test("abandonar de a mentís regresa al inicio sin mover nada", () => {
  const t = playing(false),
    { exits, how } = t.street.pause(),
    had = t.state.bag.length;
  assert.doesNotMatch(how, /En juego/);
  assert.equal(exits[0][0], "Abandonar");
  exits[0][1]();
  assert.equal(t.state.bag.length, had);
  assert.deepEqual(t.log, ["fin quit", "save", "home"]);
});

test("el resultado de un tiro retomado al recargar no vibra", () => {
  const t = playing(true),
    m = t.state.active,
    owned = new Set(t.state.bag.map((d) => d.id));
  m.won = [m.table.filter((d) => !d.uid), m.table.filter((d) => d.uid)];
  m.table = [];
  t.street.results(m, finish(t.state), owned, true);
  assert.equal(t.title(), "Tablas");
  assert.deepEqual(t.log, []);
  t.press("Menú principal");
  assert.deepEqual(t.log, ["home"]);
});

test("de a devis: lo que el rival no acepta va apagado, con su motivo, y no entra", () => {
  const t = rig();
  add(t, { id: 30, k: 2 }, { id: 30, k: 2 });
  t.state.foe = "tono";
  t.street.prepare(true);
  // Primero lo que sí; el aviso, porque con sus repetidas no llega a tres.
  assert.deepEqual(
    fichas(t).map((f) => [f.id, f.says]),
    [
      [30, "Te sobra 1"],
      [1, "No acepta plástico"],
      [2, "No acepta plástico"],
      [4, "No acepta plástico"],
    ],
  );
  assert.match(t.panel.querySelector(".aviso").textContent, /no llegas a tres/);
  t.log.length = 0;
  fichas(t)[1].put?.();
  all(t);
  const no = t.cell(t.mine[0]);
  assert.ok(no.classList.contains("no"));
  no.click();
  assert.equal(chosen(t), 0);
  assert.deepEqual(t.log, []);
});

test("de a devis: cambiar de rival quita solo lo que no vale", () => {
  const t = rig(),
    [metal] = add(t, { id: 30, k: 2 }),
    safe = t.state.bag.find((d) => d.safe && d.uid !== t.state.launcher);
  t.state.foe = "chuy";
  t.street.prepare(true);
  all(t);
  for (const d of [metal, t.mine[0], safe]) t.cell(d).click();
  assert.equal(chosen(t), 3);
  t.panel.querySelector('[data-who="lola"]').click();
  assert.match(t.panel.textContent, /Llevas 2 de 3/);
  assert.match(t.cell(metal).textContent, /No acepta metálico/);
  assert.match(t.panel.textContent, /Lola acepta plástico y jumbo/);
});

test("de a devis: sin nada que acepte lo dice, y la revancha deja elegir a otro", () => {
  const t = rig(),
    aviso = () => t.panel.querySelector(".offer small").textContent;
  t.state.foe = "tono";
  t.street.prepare(true, true);
  assert.equal(aviso(), "No tienes nada que Toño acepte: elige a otro");
  assert.equal(t.panel.querySelectorAll(".foes button").length, 5);
  assert.match(
    t.panel.querySelector('[data-who="tono"]').textContent,
    /Nada tuyo le sirve/,
  );
  t.panel.querySelector('[data-who="memo"]').click();
  assert.equal(aviso(), "Memo pone");
  // Sin nada en riesgo no hay con quién: se dice qué hacer.
  t.state.bag = t.state.bag.filter((d) => d.safe);
  t.street.prepare(true);
  assert.match(aviso(), /Solo tienes protegidas/);
});

test("de a devis: se juega lo que se vio en «¿Va?»", () => {
  const t = rig();
  t.street.prepare(true);
  all(t);
  for (const d of t.mine) t.cell(d).click();
  t.press("Jugar con Lola");
  const vistas = t.panel
    .querySelectorAll(".ritual .theirs .face")
    .map((f) => Number(f.dataset.id));
  // Mientras decides, alguien gastó el cupo (otra hora, otro día).
  t.state.rivals.lola.nuevas = { last: Date.now(), n: 1 };
  t.panel.querySelector(".hold").onclick({ detail: 0 });
  assert.deepEqual(
    t
      .match()
      .table.filter((d) => !d.uid)
      .map((d) => d.id),
    vistas,
  );
});
