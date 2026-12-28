// El álbum y la vitrina (src/ui/album.js), sobre el DOM mínimo de dom.js:
// qué se lista con cada filtro, qué queda visto y cómo se elige lanzador. Lo
// que llena cada hueco (albumSlots) está en physics.test.js; el reflejo y el
// lenticular, en el e2e de la vitrina.
import { test } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import { createAlbum } from "../src/ui/album.js";
import { catalog, fresh, names } from "../src/collection.js";
import { grant } from "../src/progress/bus.js";
import { migrate } from "../src/save.js";
import { seeded } from "../src/rng.js";

function rig(pieces = []) {
  const s = stage(),
    log = [],
    lit = [],
    state = migrate(fresh(seeded(1)), seeded(1));
  grant(state, pieces);
  s.kit.light = () => (a, tilt) => lit.push([a, tilt]);
  const album = createAlbum({
    ...{ state, kit: s.kit, panel: s.panel },
    save: () => log.push("save"),
    screen: s.screen,
    feel: (cue) => log.push(cue),
    home: () => log.push("home"),
    packs: {
      countdown: (b, show) => (show(""), (b.onclick = () => log.push("pack"))),
    },
  });
  const cells = () => s.panel.querySelectorAll("#grid button");
  return { ...s, log, lit, state, album, cells };
}
const has = (t, id) => t.cells().find((b) => b.dataset.id === "" + id);

test("álbum: Mis tazos junta copias; Álbum enseña los huecos y Me faltan, solo esos", () => {
  const t = rig([
    { id: 24, k: 0 },
    { id: 24, k: 2 },
  ]);
  t.album.open();
  const mine = new Set(t.state.bag.map((d) => d.id)).size;
  assert.equal(t.cells().length, mine);
  assert.match(has(t, 24).textContent, /×2/);
  assert.match(has(t, 24).textContent, /Nuevo/);
  assert.match(has(t, 0).textContent, /Lanzador/);
  assert.match(
    t.panel.querySelector(".totals").textContent,
    new RegExp(`^${mine}/${catalog(t.state.bag)} personajes`),
  );
  t.press("Álbum");
  assert.equal(t.cells().length, catalog(t.state.bag));
  const gap = has(t, 30);
  assert.ok(gap.disabled);
  assert.match(gap.textContent, /#31Por conseguir/);
  assert.match(has(t, 48).textContent, /Solo en Canal 99/);
  assert.match(has(t, 56).textContent, /Descubre los ocho/);
  t.press("Me faltan");
  assert.equal(t.cells().length, catalog(t.state.bag) - mine);
  assert.deepEqual(t.log, ["select", "select"], "filtrar no guarda");
});

test("álbum: los filtros se combinan, duran la visita y dicen si no hay nada", () => {
  const t = rig([{ id: 24, k: 2 }]),
    choose = (key, value) => {
      const s = t.panel.querySelector(`select[data-key="${key}"]`);
      s.value = value;
      s.onchange();
    };
  t.album.open();
  choose("kind", "3");
  assert.deepEqual(
    t.cells().map((b) => b.dataset.id),
    ["24"],
    "metálico",
  );
  t.album.open();
  assert.equal(t.cells().length, 1, "el filtro sigue al volver");
  choose("kind", "1");
  assert.match(t.panel.querySelector("#grid").textContent, /Aún no tienes/);
  choose("kind", "5");
  t.press("Álbum");
  assert.match(t.panel.querySelector("#grid").textContent, /Gana su maestría/);
});

test("álbum: el sobre se abre desde aquí y Menú principal sale", () => {
  const t = rig();
  t.album.open();
  assert.equal(t.button("Abrir sobre").className, "gold");
  t.press("Abrir sobre");
  t.press("Menú principal");
  assert.deepEqual(t.log, ["pack", "home"]);
});

test("vitrina: ver un tazo lo marca visto una vez y Volver regresa al mismo lugar", () => {
  const t = rig([{ id: 24, k: 0 }]),
    d = t.state.bag.at(-1);
  t.album.open();
  t.panel.querySelector("#grid").scrollTop = 40;
  has(t, 24).click();
  assert.equal(t.title(), names[24]);
  assert.deepEqual(t.log, ["save", "select"]);
  assert.ok(t.state.albumSeen.includes(d.uid));
  t.press("Volver al álbum");
  assert.equal(t.panel.querySelector("#grid").scrollTop, 40);
  assert.doesNotMatch(has(t, 24).textContent, /Nuevo/);
  has(t, 24).click();
  assert.equal(t.log.filter((x) => x === "save").length, 1);
});

test("vitrina: las flechas dan la vuelta al estante y las copias se eligen", () => {
  const t = rig([
      { id: 24, k: 0 },
      { id: 24, k: 2 },
    ]),
    [plain, metal] = t.state.bag.slice(-2);
  t.album.inspect(plain);
  const uids = () =>
    t.panel.querySelectorAll(".copies button").map((b) => +b.dataset.uid);
  assert.deepEqual(uids(), [metal.uid, plain.uid], "el metálico va primero");
  t.panel.querySelectorAll(".copies button")[0].click();
  assert.match(t.panel.querySelector(".copies .on").textContent, /Metálico/);
  const owned = new Set(t.state.bag.map((d) => d.id)).size;
  for (let i = 0; i < owned; i++) t.panel.querySelector(".next").click();
  assert.equal(t.title(), names[24], "una vuelta completa");
  t.panel.querySelector(".prev").click();
  assert.notEqual(t.title(), names[24]);
});

test("vitrina: Lanzar con este cambia el lanzador, lo guarda y ya no se ofrece", () => {
  const t = rig([{ id: 24, k: 0 }]),
    d = t.state.bag.at(-1);
  t.album.inspect(d, false, { back: ["Menú principal", () => {}] });
  t.press("Lanzar con este");
  assert.equal(t.state.launcher, d.uid);
  assert.deepEqual(t.log, ["save", "save", "select"]);
  assert.equal(t.button("Lanzar con este"), undefined);
  assert.ok(t.button("Menú principal"));
});

test("vitrina: un toque da la vuelta; un arrastre se queda en la cara más cercana", () => {
  const t = rig([{ id: 48, k: 0 }]),
    drag = (dx, dy = 0) => {
      const disc = t.panel.querySelector(".disc");
      disc.onpointermove({ clientX: 5, clientY: 5 });
      disc.onpointerdown({ clientX: 0, clientY: 0, pointerId: 1 });
      if (dx || dy) disc.onpointermove({ clientX: dx, clientY: dy });
      disc.onlostpointercapture();
      disc.onlostpointercapture();
      return t.lit.at(-1);
    };
  t.album.inspect(t.state.bag.at(-1));
  t.log.length = 0;
  assert.deepEqual(drag(100), [0, 0], "80 grados no alcanzan");
  assert.deepEqual(t.log, ["lens"], "la toma B, al inclinarlo");
  assert.deepEqual(drag(0), [180, 0]);
  assert.equal(t.log.at(-1), "flip");
  assert.deepEqual(drag(150), [360, 0]);
  drag(10, -400);
  assert.equal(t.lit.at(-2)[1], 25, "se inclina hasta 25 grados");
});
