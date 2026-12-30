// La impresión de cada pieza para las pantallas (src/render/prints.js): lo
// que se adelanta en los ratos libres.
import test from "node:test";
import assert from "node:assert/strict";

// materials.js crea su atlas al importarse.
globalThis.Image = class {
  addEventListener() {}
  decode = () => Promise.resolve();
};
const { prints } = await import("../src/render/prints.js");

test("adelantar un Maldito deja lista también su otra cara", () => {
  const asked = [],
    face = { toBlob: (done) => done(null) },
    canvas = { getContext: () => null, addEventListener() {} };
  globalThis.document = { createElement: () => canvas };
  try {
    const { printAhead } = prints(
      () => 0,
      (key) => (asked.push(key), face),
      { matches: false },
    );
    printAhead({ id: 5, k: 0 });
    assert.ok(!asked.some((k) => k.endsWith("@b")));
    printAhead({ id: 70, k: 0 });
    assert.ok(asked.includes("c70") && asked.includes("c70@b"));
  } finally {
    delete globalThis.document;
  }
});
