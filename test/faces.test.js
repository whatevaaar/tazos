// Las caras de los tazos (src/render/faces.js) con un contexto que anota:
// de qué hoja sale cada una, qué marca lleva encima y que se pinta una vez.
// Lo mismo dentro del juego, llamada por llamada, en e2e/dibujo.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createFaces, stamp } from "../src/render/faces.js";
import { artKey, tazoArt } from "../src/artkeys.js";
import { MEMBER } from "../src/collection.js";
import { pen } from "./dom.js";

function rig() {
  const made = [];
  globalThis.document = {
    createElement: () => {
      const c = pen();
      made.push(c);
      return { getContext: () => c };
    },
  };
  const list = (n, name) => Array.from({ length: n }, (_, i) => name + i),
    faces = createFaces({
      img: "hoja",
      atlas: "atlas",
      editions: { naturalWidth: 1000, toString: () => "ediciones" },
      fronts: list(60, "frente"),
      flips: list(10, "toma"),
      backs: list(9, "reverso"),
      statik: "estática",
      drawFront: (c, image, size) => c.drawImage(image, 0, 0, size, size),
    });
  const images = (key) => {
    faces.artwork(key);
    return made.at(-1).log.filter(([op]) => op === "drawImage");
  };
  return { faces, made, images };
}

test("caras: cada diseño sale de su hoja", () => {
  const { images } = rig();
  assert.deepEqual(images("c1"), [
    ["drawImage", "hoja", 405, 5, 390, 390, 0, 0, 384, 384],
  ]);
  assert.deepEqual(images("c7"), [
    ["drawImage", "atlas", 324, 324, 312, 312, 0, 0, 384, 384],
  ]);
  assert.deepEqual(images("c12"), [["drawImage", "frente0", 0, 0, 384, 384]]);
  assert.deepEqual(images("e3")[0].slice(2), [
    ...[500, 500, 500, 500],
    ...[-3, -3, 390, 390],
  ]);
  assert.throws(() => images("e4"), /editions\.webp: e4/);
});

test("caras: la toma B va encima, y su reverso es la estática", () => {
  const { faces, images } = rig(),
    b = artKey({ id: 48, take: "b" });
  assert.deepEqual(
    images(b).map(([, image]) => image),
    ["frente36", "toma0"],
  );
  assert.equal(faces.reverse(b), "estática");
  assert.equal(faces.reverse("c48"), "reverso6");
  assert.equal(faces.reverse(artKey({ id: MEMBER, take: "b" })), "reverso7");
  // Una edición de maestría lleva el reverso de su personaje (la Medusa).
  assert.equal(faces.reverse("e2"), "reverso2");
});

test("caras: un Maldito sin su segunda cara muestra la primera, y no se guarda", () => {
  const made = [];
  globalThis.document = {
    createElement: () => {
      const c = pen({ width: 384 });
      made.push(c);
      return { getContext: () => c };
    },
  };
  globalThis.Path2D = class {
    arc() {}
  };
  const waits = [],
    late = () => {},
    other = {
      naturalWidth: 0,
      toString: () => "otra",
      addEventListener: (...a) => waits.push(a),
    },
    faces = createFaces({
      late,
      fronts: Array(90).fill({ naturalWidth: 512 }),
      flips: Array(60).fill(other),
      drawFront: (c, image) => c.drawImage(image),
    }),
    b = artKey({ id: 70, take: "b" });
  try {
    assert.equal(faces.artwork(b), faces.artwork("c70"));
    faces.artwork(b);
    // Avisa una vez cuando llegue, para que la mesa la vuelva a pedir.
    assert.deepEqual(waits, [["load", late, { once: true }]]);
    // Llega el paquete: ahora sí, la otra.
    other.naturalWidth = 512;
    assert.equal(faces.artwork(b).width, 512);
    assert.notEqual(faces.artwork(b), faces.artwork("c70"));
    const drawn = made.at(-1).log.filter(([op]) => op === "drawImage");
    assert.equal(drawn.at(-1)[1], other);
    assert.equal(faces.artwork(b), faces.artwork(b));
  } finally {
    delete globalThis.Path2D;
  }
});

test("caras: se pintan una vez por llave, y la marca es otra llave", () => {
  const { faces, made } = rig(),
    plain = faces.artwork("c0");
  assert.equal(faces.artwork("c0"), plain);
  assert.equal(made.length, 1);
  assert.notEqual(faces.artwork(tazoArt({ id: 0, shield: true })), plain);
  assert.equal(made.length, 2);
});

test("marcas: cada una se distingue por su color y su forma", () => {
  const draw = (mark) => {
    const c = pen();
    stamp(c, mark);
    assert.equal(c.count("save"), c.count("restore"), "deja todo como estaba");
    return c;
  };
  const [target, mugre, pelusa] = [2, 3, 4].map(draw);
  for (const [c, color] of [
    [target, "#e2552b"],
    [mugre, "#6bd34d"],
    [pelusa, "#ff7ad9"],
  ])
    assert.ok(c.log.some(([k, v]) => k === "fillStyle" && v === color));
  assert.equal(target.count("fill"), 0, "la mira no tapa el arte");
  assert.equal(mugre.count("closePath"), 1, "un triángulo");
  assert.equal(pelusa.count("arc"), 2, "el aro y un punto");
});

test("marcas: el escudo roto pierde remaches y se agrieta", () => {
  const whole = pen(),
    broken = pen();
  stamp(whole, 1);
  stamp(broken, 5);
  // El aro y su acero, doce remaches; roto: cuatro trozos y ocho.
  assert.equal(whole.count("arc"), 2 + 12);
  assert.equal(broken.count("arc"), 1 + 4 + 8);
  assert.equal(whole.count("fillRect"), 2, "la cruz del escudo");
  assert.equal(broken.count("fillRect"), 0);
  assert.ok(
    broken.log.some(([, v]) => v === "#ff6a2b"),
    "la grieta",
  );
});
