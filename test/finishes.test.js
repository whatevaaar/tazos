import test from "node:test";
import assert from "node:assert/strict";
import { MeshToonMaterial, ShaderLib } from "three";
import { surface } from "../src/render/finishes.js";

test("El shader conserva iluminación y no comparte la transición entre copias", () => {
  const first = surface(new MeshToonMaterial()),
    second = surface(new MeshToonMaterial());
  const program = { ...ShaderLib.toon, uniforms: {} };
  first.onBeforeCompile(program);
  program.uniforms.slide.value = 0.75;
  assert.equal(first.userData.optics.slide.value, 0.75);
  assert.equal(second.userData.optics.slide.value, 0);
  assert.match(program.vertexShader, /eyeTilt = vec2/);
  assert.match(program.fragmentShader, /texture2D\(subject,uv\)/);
  assert.match(program.fragmentShader, /#include <lights_toon_fragment>/);
  assert.match(program.fragmentShader, /texture2D\(alternate,vMapUv\)/);
});

function globals(t, values) {
  for (const [key, value] of Object.entries(values)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
}
test("El álbum conserva el centro protegido del foil y distingue acero y plástico", async (t) => {
  const original = { width: 2 };
  const source = new Uint8ClampedArray(16).fill(128);
  const mask = new Uint8ClampedArray(16);
  mask[12] = 255;
  let current;
  const ctx = {
    drawImage(image) {
      current = image === original ? source : mask;
    },
    clearRect() {},
    getImageData() {
      return { data: current.slice() };
    },
    putImageData(img) {
      this.output = img.data;
    },
  };
  globals(t, {
    Image: class {
      async decode() {}
    },
    document: { createElement: () => ({ getContext: () => ctx }) },
  });
  const { printFace } = await import("../src/render/materials.js");
  assert.equal(printFace(original, 0, 0), original);
  assert.equal(printFace(original, 999, 3), original);
  printFace(original, 0, 3);
  const foil = ctx.output;
  assert.deepEqual(foil.slice(12), source.slice(12));
  assert.notDeepEqual(foil.slice(0, 3), source.slice(0, 3));
  printFace(original, 0, 2);
  assert.notDeepEqual(ctx.output, foil);
  assert.equal(ctx.output[3], 128);
});
test("El comparador cambia de ID, conserva dos referencias y avisa si falta WebGL", async (t) => {
  const inputs = [10, 0, 132, 48].map((value) => ({
    value,
    nextElementSibling: {},
  }));
  const labels = [];
  const ctx = {
    scale() {},
    fillRect() {},
    fillText(text) {
      labels.push(text);
    },
  };
  const elements = {
    canvas: { clientWidth: 358, getContext: () => ctx },
    a: {},
    span: {},
  };
  let repaint,
    group,
    available = true;
  const shadow = {
    querySelector: (key) => elements[key],
    querySelectorAll: () => inputs,
    addEventListener: (_, cb) => {
      repaint = cb;
    },
  };
  globals(t, {
    document: {
      createElement: () => ({ style: {}, attachShadow: () => shadow }),
      body: { append() {} },
    },
    window: { addEventListener() {} },
    devicePixelRatio: 2,
    cancelAnimationFrame() {},
    requestAnimationFrame() {
      return 1;
    },
  });
  const { compare } = await import("../src/render/compare.js");
  compare(null, null, (_, items) => {
    group = items;
    return available;
  });
  assert.deepEqual(
    group.map((d) => d.i),
    ["c48", "c48+holo", "c48", "c48", "c48", "c48", "c57", "c57"],
  );
  assert.ok(group[4].slide < group[5].slide);
  // C5: la fila del Eclipse (el tazo del Club), también por inclinación.
  assert.ok(group[6].slide < group[7].slide);
  assert.equal(labels.length, 8);
  assert.match(labels[4], /Lenticular ↻/);
  assert.match(labels[6], /^Eclipse ↻ \d+%$/);
  inputs[3].value = 0;
  inputs[2].value = 48;
  repaint();
  assert.equal(elements.span.textContent, "Yeti");
  assert.deepEqual(
    group.map((d) => d.i),
    ["c0", "c0+holo", "c0", "c0", "c48", "c48", "c57", "c57"],
  );
  assert.ok(group[3].r > group[0].r);
  available = false;
  repaint();
  assert.match(labels.at(-1), /WebGL/);
});

test("Aqua · la impresión tapa agua y flotantes y conserva el fondo mojado", async (t) => {
  globals(t, {
    Image: class {
      async decode() {}
    },
  });
  const { restoreInk } = await import("../src/render/materials.js");
  const wet = new Uint8ClampedArray([
    0, 40, 200, 255, 0, 40, 200, 255, 0, 40, 200, 255,
  ]);
  const dry = new Uint8ClampedArray([
    200, 40, 0, 255, 200, 40, 0, 255, 200, 40, 0, 255,
  ]);
  restoreInk(wet, dry, [255, 255, 255, 255, 0, 0, 0, 255, 128, 128, 128, 255]);
  assert.deepEqual([...wet.slice(0, 4)], [200, 40, 0, 255]);
  assert.deepEqual([...wet.slice(4, 8)], [0, 40, 200, 255]);
  assert.ok(wet[8] > 90 && wet[8] < 110);
  const program = { ...ShaderLib.toon, uniforms: {} };
  surface(new MeshToonMaterial()).onBeforeCompile(program);
  const shader = program.fragmentShader,
    sprite = shader.indexOf("textureGrad(floaters");
  assert.ok(
    sprite > 0 &&
      shader.indexOf("mix(diffuseColor.rgb,foreground.rgb,foreground.a") >
        sprite,
  );
});
