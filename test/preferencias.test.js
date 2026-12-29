// src/cuenta/preferencias.js: lo que se elige en Ajustes, en el guardado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { eligeSonido, eligeVibracion } from "../src/cuenta/preferencias.js";
import { preferences } from "../src/fx/haptic-patterns.js";

test("eligeSonido guarda `quiet` y nada más", () => {
  const s = { bag: [] };
  eligeSonido(s, false);
  assert.deepEqual(s, { bag: [], quiet: true });
  eligeSonido(s, true);
  assert.deepEqual(s, { bag: [], quiet: false });
});

test("eligeVibracion guarda y devuelve la preferencia ya corregida", () => {
  const s = {};
  for (const valor of [undefined, { level: "nada" }, preferences({})]) {
    const queda = eligeVibracion(s, valor);
    assert.equal(s.haptics, queda);
    assert.deepEqual(queda, preferences(valor));
  }
});
