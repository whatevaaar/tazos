// tools/png.js: lo que escribe se puede leer, sin canal alfa y con los
// colores que tocan.
import { test } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { indexed, rgb, rgba } from "../tools/png.js";

// Las partes de un PNG: { tipo: datos }, con su suma comprobada.
function parts(png) {
  const out = {};
  for (let at = 8; at < png.length;) {
    const size = png.readUInt32BE(at),
      body = png.subarray(at + 4, at + 8 + size);
    assert.equal(png.readUInt32BE(at + 8 + size), zlib.crc32(body));
    out[body.subarray(0, 4).toString()] = body.subarray(4);
    at += size + 12;
  }
  return out;
}
const RED = [200, 10, 20],
  BLUE = [0, 30, 250];
// w × h, la mitad de arriba roja y la de abajo azul, con alfa como un canvas.
const halves = (w, h) =>
  Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : (i < w * h * 2 ? RED : BLUE)[i % 4],
  );

test("rgb: color directo de 8 bits, sin alfa", () => {
  const { IHDR, IDAT, ...rest } = parts(rgb(halves(6, 4), 6, 4));
  assert.deepEqual([IHDR.readUInt32BE(0), IHDR.readUInt32BE(4)], [6, 4]);
  assert.deepEqual([IHDR[8], IHDR[9]], [8, 2]);
  assert.equal(rest.tRNS, undefined);
  const raw = zlib.inflateSync(IDAT);
  assert.equal(raw.length, 4 * (6 * 3 + 1));
  // El primer píxel va tal cual con cualquier filtro sin vecinos.
  assert.deepEqual([...raw.subarray(1, 4)], RED);
});

test("indexed: paleta exacta cuando los colores caben", () => {
  const { IHDR, PLTE, IDAT } = parts(indexed(halves(6, 4), 6, 4, 8)),
    raw = zlib.inflateSync(IDAT),
    color = (x, y) => {
      const i = raw[y * 7 + 1 + x] * 3;
      return [...PLTE.subarray(i, i + 3)];
    };
  assert.equal(IHDR[9], 3);
  assert.deepEqual(color(0, 0), RED);
  assert.deepEqual(color(5, 1), RED);
  assert.deepEqual(color(0, 3), BLUE);
});

test("rgba: 32 bits, con la transparencia tal cual", () => {
  const bytes = halves(6, 4);
  bytes[3] = 7;
  const { IHDR, IDAT } = parts(rgba(bytes, 6, 4)),
    raw = zlib.inflateSync(IDAT);
  assert.deepEqual([IHDR[8], IHDR[9]], [8, 6]);
  assert.equal(raw.length, 4 * (6 * 4 + 1));
  assert.deepEqual([...raw.subarray(1, 5)], [...RED, 7]);
});
