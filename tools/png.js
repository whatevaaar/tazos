// PNG sin dependencias, para tools/icons.js: color directo (RGB, sin canal
// alfa: lo que pide la App Store; o RGBA) o paleta de hasta 256 colores con difusión
// de error, que en un arte impreso no se nota y pesa la tercera parte.
import zlib from "node:zlib";

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10],
  DEPTH = 8,
  RGB = 2,
  PALETTE = 3,
  ALPHA = 6,
  LEVEL = 9,
  // Un entero de 32 bits, un byte, y los canales de RGB y RGBA.
  WORD = 4,
  BYTE = 256,
  CHANNELS = 3,
  RGBA = 4,
  HEAD = 13;

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]),
    size = Buffer.alloc(WORD),
    crc = Buffer.alloc(WORD);
  size.writeUInt32BE(data.length);
  crc.writeUInt32BE(zlib.crc32(body));
  return Buffer.concat([size, body, crc]);
}
// Cada renglón con el filtro que menos ruido deja (el criterio usual).
function filtered(raw, stride, height, bpp) {
  const rows = [];
  for (let y = 0; y < height; y++) {
    const at = (x, up) =>
      x < 0 || y - up < 0 ? 0 : raw[(y - up) * stride + x];
    const paeth = (a, b, c) => {
      const p = a + b - c,
        [pa, pb, pc] = [a, b, c].map((v) => Math.abs(p - v));
      return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    };
    const guess = [
      () => 0,
      (x) => at(x - bpp, 0),
      (x) => at(x, 1),
      (x) => (at(x - bpp, 0) + at(x, 1)) >> 1,
      (x) => paeth(at(x - bpp, 0), at(x, 1), at(x - bpp, 1)),
    ];
    let best = null;
    // Con paleta los índices no se parecen a sus vecinos: sin filtro.
    for (const [type, f] of (bpp > 1 ? guess : guess.slice(0, 1)).entries()) {
      const row = Buffer.alloc(stride + 1);
      row[0] = type;
      let cost = 0;
      for (let x = 0; x < stride; x++) {
        const v = (at(x, 0) - f(x) + BYTE) % BYTE;
        row[x + 1] = v;
        cost += Math.min(v, BYTE - v);
      }
      if (!best || cost < best.cost) best = { row, cost };
    }
    rows.push(best.row);
  }
  return Buffer.concat(rows);
}
function file(width, height, color, bpp, raw, extra = []) {
  const head = Buffer.alloc(HEAD);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, WORD);
  head.set([DEPTH, color], DEPTH);
  const data = zlib.deflateSync(filtered(raw, width * bpp, height, bpp), {
    level: LEVEL,
  });
  return Buffer.concat([
    Buffer.from(SIGNATURE),
    chunk("IHDR", head),
    ...extra,
    chunk("IDAT", data),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// rgba: los bytes de getImageData; el alfa se descarta (el arte es opaco).
function opaque(rgba) {
  const out = Buffer.alloc((rgba.length / RGBA) * CHANNELS);
  for (let i = 0, o = 0; i < rgba.length; i += RGBA)
    for (let k = 0; k < CHANNELS; k++) out[o++] = rgba[i + k];
  return out;
}
export const rgb = (rgba, width, height) =>
  file(width, height, RGB, CHANNELS, opaque(rgba));
// Los mismos bytes, con su canal alfa: el PNG de 32 bits que pide Android.
export const rgba = (bytes, width, height) =>
  file(width, height, ALPHA, RGBA, Buffer.from(bytes));

// Cuánto pesa que un color abunde: poco, para que los raros (los ojos
// amarillos del Yeti) no se pierdan entre los del fondo.
const RARE = 0.25;
// Corte por la mediana: la caja con más rango se parte en dos hasta juntar
// los colores pedidos.
function colorsOf(pixels, max) {
  const all = [];
  for (let i = 0; i < pixels.length; i += CHANNELS)
    all.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
  const box = (list) => {
    const spans = [0, 1, 2].map((k) => {
      let lo = BYTE,
        hi = 0;
      for (const c of list) {
        lo = Math.min(lo, c[k]);
        hi = Math.max(hi, c[k]);
      }
      return hi - lo;
    });
    const span = Math.max(...spans);
    return {
      list,
      k: spans.indexOf(span),
      weight: span * list.length ** RARE,
    };
  };
  const boxes = [box(all)];
  while (boxes.length < max) {
    boxes.sort((a, b) => b.weight - a.weight);
    const { list, k, weight } = boxes.shift();
    if (!weight) {
      boxes.push({ list, k, weight });
      break;
    }
    list.sort((a, b) => a[k] - b[k]);
    const half = list.length >> 1;
    boxes.push(box(list.slice(0, half)), box(list.slice(half)));
  }
  return boxes.map(({ list }) =>
    [0, 1, 2].map((k) =>
      Math.round(list.reduce((n, c) => n + c[k], 0) / list.length),
    ),
  );
}
// Floyd–Steinberg: a quién se reparte el error y cuánto.
const SPREAD = [
  [1, 0, 0.4375],
  [-1, 1, 0.1875],
  [0, 1, 0.3125],
  [1, 1, 0.0625],
];
export function indexed(rgba, width, height, max = 256) {
  const pixels = opaque(rgba),
    colors = colorsOf(pixels, max),
    work = Float32Array.from(pixels),
    out = Buffer.alloc(width * height),
    near = new Map();
  const nearest = (r, g, b) => {
    const key = [r >> 2, g >> 2, b >> 2].join();
    if (!near.has(key)) {
      let best = 0,
        least = Infinity;
      colors.forEach((c, i) => {
        const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
        if (d < least) [best, least] = [i, d];
      });
      near.set(key, best);
    }
    return near.get(key);
  };
  const clamp = (v) => Math.max(0, Math.min(BYTE - 1, Math.round(v)));
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * CHANNELS,
        want = [0, 1, 2].map((k) => clamp(work[at + k])),
        i = nearest(...want);
      out[y * width + x] = i;
      for (const [dx, dy, part] of SPREAD) {
        if (x + dx < 0 || x + dx >= width || y + dy >= height) continue;
        const to = at + (dy * width + dx) * CHANNELS;
        for (let k = 0; k < CHANNELS; k++)
          work[to + k] += (want[k] - colors[i][k]) * part;
      }
    }
  return file(width, height, PALETTE, 1, out, [
    chunk("PLTE", Buffer.from(colors.flat())),
  ]);
}
