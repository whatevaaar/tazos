import test from "node:test";
import assert from "node:assert/strict";
import { ICE, iceLayers } from "../src/render/ice.js";
import { AQUA, registerAtlas } from "../src/render/aqua.js";

function canvas() {
  const images = [];
  const canvas = { images, getContext: () => ctx };
  const ctx = {
    canvas,
    drawImage(image) {
      images.push(image);
    },
    scale() {},
    stroke() {},
    clip() {},
    beginPath() {},
    arc() {},
    fillRect() {},
    fill() {},
    save() {},
    restore() {},
    moveTo() {},
    lineTo() {},
  };
  return canvas;
}

test("Hielo Loco · las capas se reutilizan y la tinta cubre los tres cubos", async (t) => {
  globalThis.document = { createElement: canvas };
  globalThis.Path2D = class {};
  globalThis.Image = class {
    async decode() {}
  };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.Path2D;
    delete globalThis.Image;
  });
  const { printFace } = await import("../src/render/materials.js");
  const original = { width: 384 },
    atlas = { width: 1024 };
  registerAtlas(atlas);
  const layers = iceLayers(original);
  assert.equal(iceLayers(original), layers);
  assert.notEqual(layers.foreground, layers.background);
  assert.deepEqual(layers.foreground.images, [original]);
  assert.equal(layers.background.images.length, 0);
  for (const layer of [layers.foreground, layers.background]) {
    assert.equal(layer.width, original.width);
    assert.equal(layer.height, original.width);
  }
  const face = printFace(original, ICE, AQUA);
  assert.deepEqual(face.images, [
    layers.background,
    atlas,
    atlas,
    atlas,
    layers.foreground,
  ]);
  assert.equal(printFace(original, ICE, 0), original);
});
