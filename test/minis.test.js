// Las miniaturas (src/ui/minis.js) y las de cada modo: que sean datos
// completos, cortas y con su cuadro quieto.
import test from "node:test";
import assert from "node:assert/strict";
import { element } from "./dom.js";
import { anima, cuadros, lugar, quieta, VUELTA } from "../src/ui/minis.js";
import { DIBUJOS } from "../src/ui/minis-dibujos.js";
import { minis as club } from "../src/modes/club/minis.js";
import { minis as canal } from "../src/modes/canal99/minis.js";
import { ads, RETIRED } from "../src/modes/canal99/canal.js";

const arte = {
  caras: {
    ...{ mia: "u-mia", rival: "u-rival", suya: "u-suya" },
    ...{ blanco: "u-blanco", otra: "u-otra", tercera: "u-tercera" },
  },
  reverso: "u-reverso",
};
const TODAS = { ...canal, ...club };

test("cada miniatura: pasos en orden, formas y papeles que existen", () => {
  for (const [id, { clave, piezas }] of Object.entries(TODAS)) {
    assert.ok(clave > 0 && clave < 1, id);
    for (const p of piezas) {
      const t = p.pasos.map((x) => x[0]);
      assert.equal(t[0], 0, id);
      assert.deepEqual(
        t,
        [...t].sort((a, b) => a - b),
        id,
      );
      assert.ok(t.at(-1) <= 1, id);
      if (p.chapa) assert.ok(arte.caras[p.chapa], id + " " + p.chapa);
      if (p.dibujo) assert.ok(DIBUJOS[p.dibujo], id + " " + p.dibujo);
    }
  }
  assert.ok(VUELTA < 4000);
});

test("cada comercial que se regala tiene su miniatura y su frase corta", () => {
  for (const [id, ad] of Object.entries(ads)) {
    assert.ok(ad.note.split(" ").length <= 8, id);
    assert.equal(!!canal[id], !RETIRED.includes(id), id);
  }
});

test("cuadros: cierra la vuelta y solo se desvanece lo que lo pide", () => {
  const solida = cuadros([
    [0, 10, 20],
    [0.5, 30, 40, { rx: 180, s: 2 }],
  ]);
  assert.equal(solida.length, 3);
  assert.equal(solida[2].offset, 1);
  assert.equal(solida[2].transform, solida[1].transform);
  assert.ok(!("opacity" in solida[0]));
  assert.equal(
    solida[1].transform,
    "translate(15cqw,20cqw) scale(2,2) rotate(0deg) rotateX(180deg)",
  );
  const vela = cuadros([
    [0, 0, 0, { o: 0 }],
    [1, 0, 0, { sy: 3 }],
  ]);
  assert.deepEqual(
    vela.map((c) => c.opacity),
    [0, 1],
  );
  assert.match(vela[1].transform, /scale\(1,3\)/);
});

test("quieta: el cuadro de en medio, y los extremos", () => {
  const pasos = [
    [0, 0, 0, { o: 0 }],
    [0.5, 100, 40, { rz: 90 }],
  ];
  assert.deepEqual(quieta(pasos, 0.25), {
    transform: "translate(25cqw,10cqw) scale(1,1) rotate(45deg) rotateX(0deg)",
    opacity: 0.5,
  });
  assert.equal(quieta(pasos, 0.9).opacity, 1);
  assert.equal(quieta([[0, 2, 2]], 0.5).opacity, 1);
});

test("anima: llena sus lugares, y sin movimiento no anima nada", () => {
  globalThis.document = { createElement: element };
  for (const reduce of [false, true]) {
    const root = element();
    let n = 0;
    const animate = Object.getPrototypeOf(root).animate;
    Object.getPrototypeOf(root).animate = () => n++;
    root.innerHTML =
      Object.keys(TODAS).map(lugar).join("") + lugar("no-existe");
    anima(root, TODAS, arte, reduce);
    Object.getPrototypeOf(root).animate = animate;
    const hosts = root.querySelectorAll(".mini");
    assert.equal(hosts.length, Object.keys(TODAS).length + 1);
    assert.equal(hosts.at(-1).children.length, 0);
    assert.equal(hosts[0].getAttribute("aria-hidden"), "true");
    assert.ok(hosts[0].querySelector(".cara"));
    assert.equal(n > 0, !reduce);
  }
});
