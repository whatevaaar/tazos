// El motor nativo de vibración (src/nativo/vibra.js): los pulsos del catálogo
// vueltos golpes, con sus pausas, y los ajustes de siempre por encima.
import { test } from "node:test";
import assert from "node:assert/strict";
import { estilo, motorNativo } from "../src/nativo/vibra.js";
import { createHaptics } from "../src/fx/haptics.js";

function reloj() {
  let id = 0;
  const cola = new Map();
  return {
    cola,
    setTimeout: (f, ms) => (cola.set(++id, [ms, f]), id),
    clearTimeout: (t) => cola.delete(t),
    corre() {
      for (const [k, [, f]] of [...cola]) (cola.delete(k), f());
    },
  };
}

test("más largo el pulso, más fuerte el golpe", () => {
  assert.deepEqual([9, 13, 14, 26, 27, 60].map(estilo), [
    ...["LIGHT", "LIGHT", "MEDIUM", "MEDIUM", "HEAVY", "HEAVY"],
  ]);
});

test("una secuencia son golpes con sus pausas; la siguiente la corta", () => {
  const r = reloj(),
    golpes = [],
    m = motorNativo((e) => golpes.push(e), r);
  m.play([18, 90, 23, 90, 28]);
  assert.deepEqual(golpes, ["MEDIUM"], "el primero, al momento");
  assert.deepEqual(
    [...r.cola.values()].map(([ms]) => ms),
    [108, 221],
  );
  m.play([9]);
  r.corre();
  assert.deepEqual(golpes, ["MEDIUM", "LIGHT"]);
});

test("respeta Ajustes, y parar cancela lo que falta", () => {
  const r = reloj(),
    golpes = [],
    h = createHaptics(
      motorNativo((e) => golpes.push(e), r),
      () => 0,
    );
  assert.ok(h.available);
  h.configure({ level: "off" });
  assert.equal(h.play("victory"), false);
  h.configure({ level: "normal", ui: false });
  assert.equal(h.play("select", { ui: true }), false);
  assert.ok(h.play("victory"));
  h.stop();
  r.corre();
  assert.equal(golpes.length, 1);
});

test("si el teléfono falla, el juego sigue", async () => {
  const lanza = motorNativo(() => {
      throw new Error("sin motor");
    }),
    rechaza = motorNativo(() => Promise.reject(new Error("sin motor")));
  assert.ok(lanza.play([20]));
  assert.ok(rechaza.play([20]));
  await null;
});
