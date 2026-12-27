import test from "node:test";
import assert from "node:assert/strict";
import { sleeves, effect } from "../src/modes/club/mesa.js";

test("solo la funda intacta sigue a su pieza, se conserva el contexto", () => {
  const calls = [];
  const ctx = new Proxy(
    {},
    {
      get:
        (_, name) =>
        (...args) =>
          calls.push([name, ...args]),
    },
  );
  const piece = { translation: () => [26, 55] };
  sleeves(
    ctx,
    [piece, piece],
    [{}, { funda: true }, { funda: true }],
    (p) => p,
    45,
  );
  assert.deepEqual(
    calls.filter((a) => a[0] === "translate"),
    [["translate", 26, 55]],
  );
  assert.deepEqual(calls.at(-1), ["restore"]);
});

test("la señal pertenece a la mesa y desaparece al terminar", () => {
  const root = {
    ownerDocument: {
      createElement: () => ({
        style: {},
        remove() {
          this.removed = true;
        },
      }),
    },
    append(el) {
      this.el = el;
    },
  };
  for (const ala of [true, false]) {
    effect(root, "volado", { ala }, null);
    assert.equal(root.el.textContent, ala ? "Ala" : "Luna");
  }
  effect(root, "quiebre", {}, [10, 20], "cara.webp");
  const el = root.el;
  assert.deepEqual(el.style, {
    left: "10px",
    top: "20px",
    background: "center / cover url(cara.webp)",
  });
  el.onanimationend({ target: el, pseudoElement: "::after" });
  assert.ok(!el.removed);
  el.onanimationend({ target: el });
  assert.ok(el.removed);
});
