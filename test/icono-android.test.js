// El ícono de Android (tools/icono-android.js, tools/icons.js): lo que piden
// Google Play y los íconos adaptables, medido en los archivos de verdad.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import {
  DENSITIES,
  DIR,
  LAYER,
  PLAY,
  RADIUS,
  SAFE,
  YETI,
} from "../tools/icono-android.js";

// Un PNG de 8 bits, RGB o RGBA: { size, alpha, at(x, y) } con at = [r,g,b,a].
function png(file) {
  const b = fs.readFileSync(file),
    size = b.readUInt32BE(16),
    color = b[25],
    data = [];
  assert.equal(b.readUInt32BE(20), size, file + ": cuadrado");
  assert.equal(b[24], 8, file + ": 8 bits por canal");
  assert.ok(color === 2 || color === 6, file + ": RGB o RGBA");
  for (let i = 8; i < b.length; i += b.readUInt32BE(i) + 12)
    if (b.toString("latin1", i + 4, i + 8) === "IDAT")
      data.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const n = color === 6 ? 4 : 3,
    row = size * n,
    raw = zlib.inflateSync(Buffer.concat(data)),
    out = Buffer.alloc(row * size);
  const near = (a, u, c) => {
    const [pa, pu, pc] = [u - c, a - c, a + u - 2 * c].map(Math.abs);
    return pa <= pu && pa <= pc ? a : pu <= pc ? u : c;
  };
  for (let y = 0; y < size; y++) {
    const kind = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const at = y * row + x,
        a = x < n ? 0 : out[at - n],
        u = y ? out[at - row] : 0,
        c = x < n || !y ? 0 : out[at - row - n],
        add = [0, a, u, (a + u) >> 1, near(a, u, c)][kind];
      out[at] = raw[y * (row + 1) + 1 + x] + add;
    }
  }
  return {
    ...{ size, alpha: color === 6, bytes: b.length },
    at: (x, y) => {
      const i = y * row + x * n;
      return [...out.subarray(i, i + 3), n === 4 ? out[i + 3] : 255];
    },
  };
}
const layer = (density, name) =>
  png(`${DIR}res/mipmap-${density}/ic_launcher_${name}.png`);
// Recorre los pixeles con su distancia al centro, en dp.
function each(im, fn) {
  const mid = (im.size - 1) / 2,
    dp = LAYER / im.size;
  for (let y = 0; y < im.size; y++)
    for (let x = 0; x < im.size; x++)
      fn(im.at(x, y), dp * Math.hypot(x - mid, y - mid));
}

test("ficha de Play: 512, 32 bits, sin transparencia y bajo 1024 KB", () => {
  const im = png(DIR + "play-512.png");
  assert.equal(im.size, PLAY.size);
  assert.ok(im.alpha, "PNG de 32 bits");
  assert.ok(im.bytes <= PLAY.bytes);
  each(im, ([, , , a]) => assert.equal(a, 255));
});

test("cada densidad trae sus tres capas, a 108 dp", () => {
  for (const [density, size] of Object.entries(DENSITIES))
    for (const name of ["background", "foreground", "monochrome"])
      assert.equal(layer(density, name).size, size, density + " " + name);
});

test("el fondo llena la capa; el frente y el monocromo caben en la zona segura", () => {
  for (const density of Object.keys(DENSITIES)) {
    assert.ok(!layer(density, "background").alpha, "fondo sin huecos");
    // Medio pixel de borde suavizado.
    const edge = RADIUS + LAYER / DENSITIES[density] / 2;
    assert.ok(edge < SAFE / 2 + 1 / 2);
    each(layer(density, "foreground"), ([, , , a], r) => {
      if (r > edge + 1 / 2) assert.equal(a, 0, `${density}: algo a ${r} dp`);
      // La chapa entera, con su aro: sin mordidas hasta la orilla.
      if (r < RADIUS - 1) assert.equal(a, 255, `${density}: hueco a ${r} dp`);
    });
    each(layer(density, "monochrome"), ([, , , a], r) => {
      if (r > edge + 1 / 2) assert.equal(a, 0, `${density}: algo a ${r} dp`);
    });
  }
});

test("el monocromo es una figura, no una mancha ni ruido", () => {
  const im = layer("xxxhdpi", "monochrome");
  let on = 0,
    soft = 0,
    all = 0;
  each(im, ([, , , a], r) => {
    if (r > RADIUS) return;
    all++;
    if (a > 127) on++;
    if (a > 0 && a < 255) soft++;
  });
  assert.ok(on / all > 0.4 && on / all < 0.8, "lleno: " + on / all);
  assert.ok(soft / all < 0.1, "bordes: " + soft / all);
  for (const { points } of YETI.steps)
    assert.match(points, /^\d+,\d+( \d+,\d+){2,}$/);
});

test("los XML nombran las tres capas, y nada de esto llega al sitio ni a iOS", () => {
  for (const name of ["ic_launcher", "ic_launcher_round"]) {
    const xml = fs.readFileSync(
      `${DIR}res/mipmap-anydpi-v26/${name}.xml`,
      "utf8",
    );
    for (const kind of ["background", "foreground", "monochrome"])
      assert.ok(
        xml.includes(
          `<${kind} android:drawable="@mipmap/ic_launcher_${kind}"/>`,
        ),
      );
  }
  // tools/build.js copia icons/ y empaqueta los .webp de assets/.
  const files = fs.readdirSync(DIR, { recursive: true }).map(String);
  assert.ok(!files.some((f) => f.endsWith(".webp")));
  assert.ok(!fs.readdirSync("icons").some((f) => /play|launcher/.test(f)));
});
