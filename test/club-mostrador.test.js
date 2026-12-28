import test from "node:test";
import assert from "node:assert/strict";
import { mostrador } from "../src/modes/club/mostrador.js";
import { begin } from "../src/modes/club/run.js";
import { ofertas } from "../src/modes/club/cambista.js";
function abrir(at, seed = 1) {
  const s = { bag: [], next: 1, granted: [] };
  const r = begin(s, { seed, revision: 3 });
  r.at = at;
  r.log.push({ enc: "coleccionista", start: 4, end: 4, winner: 0 });
  r.pool[0].origen = "El Coleccionista";
  const boton = {},
    ui = { s, r, boton, save: 0, hoja: 0 };
  const host = {
    kit: { url: (d) => String(d.id) },
    save: () => ui.save++,
    panel: {
      querySelector: () => boton,
      querySelectorAll: (selector) =>
        selector === "button.oferta-club" ? ui.ofertas : ui.piezas,
    },
  };
  mostrador(
    host,
    s,
    (page, on) => {
      ui.ofertas = page.actions
        .filter((a) => a[2] === "oferta-club")
        .map(() => ({ dataset: {}, setAttribute() {} }));
      ui.pagina = page;
      ui.on = on;
      ui.piezas = Array.from(
        { length: page.body.split('class="premio"').length - 1 },
        () => ({
          style: {},
          addEventListener() {},
          setAttribute(k, v) {
            this[k] = v;
          },
        }),
      );
    },
    () => ui.hoja++,
    () => 10,
  );
  return ui;
}
test("Selección reversible y confirmación de la apuesta de Cero", () => {
  const u = abrir(3);
  u.on.elegir();
  assert.ok(u.boton.disabled);
  u.on.seleccion(2);
  assert.equal(u.piezas[2]["aria-pressed"], "true");
  u.on.seleccion(2);
  assert.equal(u.piezas[2]["aria-pressed"], "false");
  for (const i of [1, 2, 3, 0]) u.on.seleccion(i);
  assert.equal(u.boton.disabled, false);
  u.on.confirmar();
  assert.deepEqual(u.r.elegidos, [2, 3, 4]);
  assert.equal(u.hoja, 1);
});
test("Volver de la selección no gasta ni entrega. Retirarse confirma una sola pieza", () => {
  const u = abrir(1);
  u.on.elegir();
  u.on.seleccion(0);
  u.on.menu();
  assert.equal(u.save, 0);
  u.on.salir();
  assert.equal(u.piezas.length, 1);
  u.on.seleccion(0);
  u.on.confirmar();
  assert.equal(u.pagina.title, "Para tu álbum");
  assert.equal(u.s.bag.length, 1);
  assert.equal(u.save, 1);
});
test("El precio visible coincide con las piezas que exige cada oferta", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const u = abrir(2, seed);
    const o = ofertas(u.r)[0];
    assert.ok(u.ofertas[0].dataset.precio);
    u.on.trato0();
    assert.equal(u.pagina.title, o.nombre);
    for (let i = 0; i < (o.seguro ? 2 : o.precio); i++) {
      assert.equal(u.boton.disabled, true);
      u.on.seleccion(i);
    }
    assert.equal(u.boton.disabled, false);
    u.on.confirmar();
    assert.equal(u.save, 1);
    assert.equal(u.r.compra, 2);
    assert.equal(u.hoja, 1);
  }
});
