import test from "node:test";
import assert from "node:assert/strict";
import { clearLayer } from "../src/render/layer.js";

test("la escala de cada capa se repone antes de limpiar y nunca se acumula", () => {
  const calls = [];
  const ctx = {
    canvas: { width: 708, height: 1536 },
    setTransform: (...args) => calls.push(["transform", ...args]),
    clearRect: (...args) => calls.push(["clear", ...args]),
  };
  clearLayer(ctx, 354, 768);
  clearLayer(ctx, 354, 768);
  // Con DPR fraccionario cada dimensión se redondea por separado.
  ctx.canvas.width = 487;
  ctx.canvas.height = 1055;
  clearLayer(ctx, 390, 844);
  assert.deepEqual(calls, [
    ["transform", 2, 0, 0, 2, 0, 0],
    ["clear", 0, 0, 354, 768],
    ["transform", 2, 0, 0, 2, 0, 0],
    ["clear", 0, 0, 354, 768],
    ["transform", 487 / 390, 0, 0, 1055 / 844, 0, 0],
    ["clear", 0, 0, 390, 844],
  ]);
});
