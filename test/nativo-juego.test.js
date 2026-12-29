// Lo que el juego le pregunta a la app (src/nativo/juego.js, ADR 0009): en la
// web, lo de siempre; en la app, lo nativo, y pausa al salir.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { almacen, atento, cargar, motor } from "../src/nativo/juego.js";
import { offer } from "../install.js";

function pone(nombre, value) {
  Object.defineProperty(globalThis, nombre, {
    value,
    configurable: true,
    writable: true,
  });
}
const vacio = () => ({ length: 0, key: () => null, getItem: () => null });
afterEach(() => {
  delete globalThis.__nativo;
  delete globalThis.document;
});

test("en la web: localStorage, la vibración del navegador y nada que atender", () => {
  const local = vacio();
  pone("localStorage", local);
  pone("navigator", { vibrate: () => true });
  assert.equal(almacen(), local);
  assert.ok(motor().available);
  assert.equal(cargar().warning, "");
  atento(null, () => assert.fail("no pausa"));
});

test("en la app: lo nativo, su aviso y nada que instalar", () => {
  const storage = vacio(),
    vibra = {};
  globalThis.__nativo = { storage, vibra, aviso: "" };
  assert.equal(almacen(), storage);
  assert.equal(motor(), vibra);
  assert.equal(cargar().status, "nueva");
  globalThis.__nativo.aviso = "No se borró";
  assert.equal(cargar().warning, "No se borró");
  assert.equal(offer(), "app");
});

test("al salir calla y pausa, salvo con una pregunta o la pausa ya pedida", () => {
  let cambia,
    pausas = 0,
    paros = 0;
  const nodos = {
    "#ask": { hidden: true },
    "#corte": { hidden: true },
    "#home": { getAttribute: () => null },
  };
  globalThis.document = { querySelector: (s) => nodos[s] };
  globalThis.__nativo = { alCambiar: (f) => (cambia = f) };
  atento({ stop: () => paros++ }, () => pausas++);
  cambia(false);
  assert.deepEqual([pausas, paros], [1, 1]);
  cambia(true);
  assert.equal(pausas, 1, "al volver no hace nada más");
  nodos["#ask"].hidden = false;
  cambia(false);
  nodos["#ask"].hidden = true;
  nodos["#home"].getAttribute = () => "true";
  cambia(false);
  assert.deepEqual([pausas, paros], [1, 3]);
});
