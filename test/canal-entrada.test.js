// La entrada a un programa (src/modes/canal99/entrada.js y reglas.js): lo
// nuevo se detiene y es corto; lo que ya jugaste pasa solo.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { stage } from "./dom.js";
import * as tv from "../src/modes/canal99/canal.js";
import * as entrada from "../src/modes/canal99/entrada.js";
import { css } from "../src/modes/canal99/entrada-css.js";
import { minis } from "../src/modes/canal99/minis.js";
import { wireRegla } from "../src/ui/regla.js";
import * as reglas from "../src/modes/canal99/reglas.js";

const palabras = (s) => s.split(/\s+/).filter(Boolean).length;
const eps = Object.keys(tv.shows),
  comunes = eps.filter((ep) => ep !== "tito");

test("cada regla cabe en 8 palabras y tiene su miniatura", () => {
  assert.deepEqual(Object.keys(reglas.cortas), eps);
  for (const ep of eps) {
    assert.ok(palabras(reglas.cortas[ep]) <= 8, ep);
    assert.equal(!!minis[ep], ep !== "tito", ep);
  }
  assert.equal(reglas.poderes.length, tv.girls.length);
  for (const p of reglas.poderes) assert.ok(palabras(p) <= 4, p);
  for (const ep of comunes)
    assert.ok(css.includes(`#franja[data-ep="${ep}"]`), ep);
});

test("la cortinilla: a la vista lo corto, lo completo tras «?»", () => {
  for (const ep of comunes) {
    const { panel, screen, kit } = stage(),
      p = entrada.page(ep, { teach: ep === "pancho" }, kit);
    screen(p.title, p.body, [["¡A jugar!", () => {}, "gold"]]);
    wireRegla(panel);
    const vista = panel.querySelector(".vista"),
      completa = panel.querySelector(".completa"),
      duda = panel.querySelector(".duda");
    assert.ok(palabras(vista.textContent) <= 13, ep);
    assert.equal(!!panel.querySelector(".meta"), ep === "pancho");
    assert.ok(completa.hidden);
    assert.ok(completa.textContent.includes(tv.shows[ep].rule));
    assert.ok(completa.textContent.includes(tv.format(ep)));
    duda.click();
    assert.equal(duda.getAttribute("aria-expanded"), "true");
    assert.ok(vista.hidden && !completa.hidden);
    assert.ok(panel.classList.contains("leyendo"));
    duda.click();
    assert.ok(!vista.hidden && completa.hidden);
  }
});

test("Tito enseña sus tres mangas en caras; sus reglas, tras «?»", () => {
  const { panel, screen, kit } = stage(),
    review = ["mugre", "rocco", tv.FIN],
    p = entrada.show(review, kit);
  screen(p.title, p.body, []);
  assert.equal(panel.querySelectorAll(".trio i").length, 3);
  assert.equal(panel.querySelectorAll(".completa .repaso li").length, 3);
  assert.match(p.body, /url\(url-49\).*url\(url-52\).*url\(back-6\)/);
  assert.match(
    entrada.repaso(review, 1),
    /class="done".*class="now".*class=""/,
  );
});

test("un programa jugado ya no detiene; Tito siempre", () => {
  const c = { flags: {} };
  assert.equal(reglas.visto(c, "rocco"), false);
  assert.equal(reglas.visto(null, "rocco"), false);
  for (const ep of ["rocco", "rocco", "tito", "nadie"]) reglas.jugado(c, ep);
  assert.equal(reglas.visto(c, "rocco"), true);
  assert.equal(reglas.visto(c, "tito"), false);
  assert.deepEqual(c.flags.vistos, ["rocco"]);
});

test("la franja: pasa en dos segundos, o se quita al tocar", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { kit } = stage(),
      main = document.querySelector("main"),
      on = {};
    main.addEventListener = (type, fn) => (on[type] = fn);
    const franja = entrada.createFranja({ kit });
    franja.quita();
    franja.pasa("mugre");
    const el = main.children.at(-1);
    assert.equal(el.getAttribute("role"), "status");
    assert.equal(el.hidden, false);
    assert.match(el.textContent, /^Mugre y Pelusa“¡Era mi turno, animal!”$/);
    mock.timers.tick(entrada.PASA);
    assert.equal(el.hidden, true);
    franja.pasa("rocco");
    assert.equal(main.children.length, 1, "una sola");
    on.pointerdown();
    assert.equal(el.hidden, true);
  } finally {
    mock.timers.reset();
  }
});
