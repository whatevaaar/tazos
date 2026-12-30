import { ICE, iceLayers } from "./ice.js";
import { cursed } from "../dungeon.js";
import { applyCurse, cracksTexture, glow } from "./curse-shader.js";
import { PRINT_SIZE } from "./print-size.js";
import { floating } from "./aqua.js";
import {
  AQUA,
  drink,
  detail,
  projectLiquid,
  animateLiquid,
  liquid,
  applyLiquid,
} from "./aqua.js";
import * as T from "three";
import { rotateFace, turn, CY } from "../match/camera.js";
import { finish, finishes, surface, edge } from "./finishes.js";

import { firma } from "../cuadro.js";
import { atlas, rows } from "./materials.js";
import { columns, count } from "./masks.js";
import { artKey, maskId, variant } from "../artkeys.js";
import { twoTake } from "../collection.js";
const masks = new T.Texture(atlas);
let renderer;
const pintada = firma();
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300),
  cache = new Map(),
  geo = new T.CylinderGeometry(1, 1, 0.18, 48);
cam.position.set(0, 80, 60);
cam.lookAt(0, 0, 0);
const sun = new T.DirectionalLight(0xfff7e8, 2);
sun.position.set(-3, 6, 2);
scene.add(sun, new T.AmbientLight(0xffffff, 1.7));
// Cel shading in three flat steps, like the printed art.
const steps = new T.DataTexture(
  new Uint8Array([120, 190, 255]),
  3,
  1,
  T.RedFormat,
);
steps.minFilter = steps.magFilter = T.NearestFilter;
steps.needsUpdate = true;
// Ink outline: a slightly larger back-facing shell behind every disc.
const ink = new T.MeshBasicMaterial({ color: 0x16130f, side: T.BackSide });
export const CLUB_OUTLINE = 0.035;
const OUTLINE = 0.06,
  CLUB_HEIGHT = 1.2;
const pool = [];
function slot(n) {
  while (pool.length <= n) {
    const disc = new T.Mesh(geo, [
        new T.MeshToonMaterial({ gradientMap: steps }),
        ...[0, 1].map(() =>
          surface(new T.MeshToonMaterial({ gradientMap: steps })),
        ),
      ]),
      line = new T.Mesh(geo, ink.clone());
    scene.add(line, disc);
    pool.push({ disc, line, plain: disc.material[1], wounded: null });
  }
  return pool[n];
}
// Its front: the material every face shares, or the one with the fracture.
function dress(own, open) {
  if (open)
    own.wounded ??= surface(
      new T.MeshToonMaterial({ gradientMap: steps }),
      true,
    );
  own.disc.material[1] = open ? own.wounded : own.plain;
}
// Colours parsed once, not per disc and per frame.
const tints = new Map();
function tint(css) {
  if (!tints.has(css)) tints.set(css, new T.Color(css));
  return tints.get(css);
}
function texture(image) {
  if (!cache.has(image)) {
    const map = new T.Texture(image);
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    cache.set(image, map);
  }
  return cache.get(image);
}
// id: the face's cell in the masks atlas; null (an edition) has none.
function face(material, image, alternate, slide, style, id = 0) {
  const u = material.userData.optics;
  material.map = texture(image);
  const layers = style === AQUA && id === ICE ? iceLayers(image) : null;
  u.layered.value = !!layers;
  u.subject.value = layers ? texture(layers.background) : masks;
  u.cell.value = [
    id % columns,
    rows - 1 - Math.floor(id / columns),
    columns,
    rows,
  ];
  if (id == null || id >= count) style = 0;
  u.alternate.value = layers
    ? texture(layers.foreground)
    : alternate
      ? texture(alternate)
      : material.map;
  u.slide.value = slide ?? 0;
  u.styleId.value = style;
  if (style === AQUA) {
    const spec = drink(id);
    u.aqua.value[3] = spec.index;
    u.floaters.value = texture(floating);
    u.drinkColor.value.copy(tint(spec.color));
    u.fizz.value = spec.fizz;
  }
  u.pancho.value = id === 48;
  u.eclipse.value = twoTake(id) === "eclipse";
  u.rimColor.value.copy(tint(finishes[style].rim));
  u.rimWidth.value = finishes[style].width;
}
// A Maldito with its wounds open: the first face, the other and where the
// fracture goes. Once it is whole there is only the other, like any face.
const opening = (curse) => !!curse && (!curse.whole || curse.flash > 0);
function cursedFace(material, base, curse) {
  const u = material.userData.optics,
    open = opening(curse);
  face(material, open || !curse ? base : curse.other, curse?.other, 0, 0);
  if (curse && u.wounds) applyCurse(u, curse);
  u.rimWidth.value = 0;
}
// One reusable offscreen pass for cached prints and the inspection view.
// A snapshot must be consumed before the next call (drawImage/toBlob/toDataURL).
const still = new Map(),
  baths = new WeakMap();
let printer;
function makePrinter() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: false });
  if (!context) return null;
  const gpu = new T.WebGLRenderer({ canvas, context });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3);
  camera.position.z = 1;
  const materials = [false, true].map((wounded) =>
    surface(new T.MeshBasicMaterial(), wounded),
  );
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), materials[0]);
  const printScene = new T.Scene();
  printScene.add(plane);
  masks.needsUpdate = true;
  // The fracture's program takes a while to build: apart, in an idle gap.
  // Until then there is no print, and the inspection draws in Canvas 2D.
  let built = null;
  function build(image) {
    built = false;
    setTimeout(async () => {
      cracksTexture();
      materials[1].map = texture(image);
      plane.material = materials[1];
      await gpu.compileAsync(printScene, camera);
      built = true;
    });
  }
  return (side, paint, first = null) => {
    if (context.isContextLost()) return null;
    if (first && built === null) build(first);
    if (first && !built) return null;
    if (canvas.width !== side) gpu.setSize(side, side, false);
    plane.material = materials[+!!first];
    paint(plane.material);
    gpu.render(printScene, camera);
    return canvas;
  };
}
function print(...args) {
  if (printer === undefined) printer = makePrinter();
  return printer?.(...args) ?? null;
}
const PRINTED = 384;
export function finishPrint(image, id, style, x = 0, y = 0, state) {
  if (style < 2 || id == null || id >= count) return null;
  return print(PRINTED, (material) => {
    face(material, image, null, 0, style, id);
    if (style === AQUA) {
      if (!still.has(id)) still.set(id, liquid(drink(id)));
      applyLiquid(material.userData.optics, state ?? still.get(id));
    }
    material.userData.optics.inspection.value = [x, y, 1];
  });
}
// The inspection of a Maldito (curse.js): the same fracture as on the table.
export function cursePrint(artwork, curse) {
  const base = artwork(artKey({ id: curse.id }));
  curse.other = artwork(artKey({ id: curse.id, take: "b" }));
  return print(
    PRINT_SIZE,
    (material) => cursedFace(material, base, curse),
    base,
  );
}

// Fase 72: the WebGL canvas is its own layer, stacked right over the table
// canvas (floor and shadows) and under `over` (chalk, aim, effects). It was
// copied into the table canvas with drawImage every frame: a GPU sync and
// copy that took most of the frame on a throw (79% of the main thread with
// the CPU at 4x), on every show.
function setup() {
  if (renderer !== undefined) return renderer;
  masks.needsUpdate = true;
  const canvas = document.createElement("canvas");
  renderer = canvas.getContext("webgl2")
    ? new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
    : null;
  if (renderer) {
    canvas.className = "discs";
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextrestored", pintada.olvida);
  }
  return renderer;
}
export const live = () => !!setup() && !renderer.getContext().isContextLost();
// The Canvas2D fallback draws the tazos in the table canvas: the GL layer
// must not keep an old frame over them.
export function hideDiscs() {
  if (renderer) renderer.domElement.hidden = true;
  pintada.olvida();
}
// Fase 72: upload every face a match can show and compile the program before
// its first throw (the cortinilla or the manga card covers it), instead of
// in the middle of the first frames that show each tazo.
export function warmDiscs(keys, artwork, reverse) {
  if (!live()) return;
  for (const key of keys)
    for (const image of [artwork(key), reverse(key)])
      renderer.initTexture(texture(image));
  if (floating?.naturalWidth) renderer.initTexture(texture(floating));
  renderer.initTexture(masks);
  // The program is shared by every slot: one textured slot compiles it.
  const [key] = keys,
    { disc, line } = slot(0);
  if (key == null) return;
  face(disc.material[1], artwork(key), null, 0, 0, maskId(key));
  face(disc.material[2], reverse(key), null, 0, 0);
  disc.visible = line.visible = true;
  renderer.compile(scene, cam);
}
let cracked = false;
// One more face, while the table is calm (curse-match.js); and with the first
// one, the cracks and the program that opens them.
export function warmFace(image) {
  if (!live()) return;
  renderer.initTexture(texture(image));
  if (cracked) return;
  cracked = true;
  renderer.initTexture(cracksTexture());
  const own = slot(0),
    { disc } = own;
  dress(own, true);
  // With a print, as it will be drawn: without one it is another program.
  own.wounded.map = texture(image);
  disc.visible = true;
  renderer.compile(scene, cam);
  pintada.olvida();
}
// Whether this frame would draw what is already there: same view, same tazos,
// same pose, same faces and same wounds. A drink moves on its own and an image
// still loading has to be asked again.
function same(list, now, artwork, reverse) {
  let still = true;
  for (const { b, i, r, slide, outline, curse } of list) {
    const p = b.translation(),
      q = b.rotation(),
      key = variant(i, { holo: false, aqua: false }),
      faces = [artwork(key), reverse(key)];
    if (finish(i, b.kind) === AQUA || faces.some((f) => f.complete === false))
      still = false;
    now.push(b.kind, i, r, slide, outline, ...faces);
    now.push(curse?.stamp, curse?.other);
    now.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
  }
  return pintada.igual(now) && still;
}
// The camera looks from above and one side (cam.position, unit length): of a
// tazo's two faces only one can be seen, and the other was sent to the GPU to
// be thrown away. Both, near edge-on and until each texture is up there.
const EYE = { y: 0.8, z: 0.6 },
  EDGE_ON = 0.01,
  sent = new WeakSet();
function oneFace([, front, back], { x, y, z, w }) {
  const up = EYE.y * (1 - 2 * (x * x + z * z)) + EYE.z * 2 * (y * z + w * x);
  for (const [m, away] of [
    [front, up < -EDGE_ON],
    [back, up > EDGE_ON],
  ]) {
    m.visible = !away || !sent.has(m.map);
    sent.add(m.map);
  }
}
export function discs(ctx, list, W, H, S, X, Z, yaw, artwork, reverse) {
  if (!live()) return false;
  const canvas = renderer.domElement,
    w = ctx.canvas.width,
    h = ctx.canvas.height;
  if (canvas.previousElementSibling !== ctx.canvas) ctx.canvas.after(canvas);
  canvas.hidden = false;
  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    pintada.olvida();
  }
  // Test hook (test/e2e/mobile.js): what each frame drew, face and finish.
  // Only in Tazos.html: tools/build.js leaves it out of dist/ (production).
  globalThis.__discs?.push(
    list.map(({ b, i, hand }) => [i, finish(i, b.kind), !!hand]),
  );
  if (same(list, [W, H, S, X, Z, yaw], artwork, reverse)) return true;
  Object.assign(cam, {
    left: -W / 2 / S,
    right: W / 2 / S,
    top: (H * CY) / S,
    bottom: (-H * (1 - CY)) / S,
  });
  cam.updateProjectionMatrix();
  if (list.some((item) => finish(item.i, item.b.kind) === AQUA)) {
    for (const item of list)
      projectLiquid(item, turn(item.b.translation(), yaw));
  }
  list.forEach(({ b, i, r, slide, outline, curse }, n) => {
    const own = slot(n),
      { disc, line } = own,
      p = turn(b.translation(), yaw),
      q = rotateFace(b.rotation(), yaw);
    const style = finish(i, b.kind),
      key = variant(i, { holo: false, aqua: false }),
      second = slide && variant(key, { take: "b" });
    dress(own, opening(curse));
    line.material.color.copy(outline ? tint(outline) : ink.color);
    disc.material[0].color.set(tint(edge(i, finishes[style].side)));
    face(
      disc.material[1],
      artwork(key),
      slide ? artwork(second) : null,
      slide,
      style,
      maskId(i),
    );
    if (cursed(maskId(i))) {
      cursedFace(disc.material[1], artwork(key), curse);
      if (curse?.flash) line.material.color.lerp(glow(curse.id), curse.flash);
      disc.material[0].color.set("#211631");
    }
    if (style === AQUA) {
      if (!baths.has(b)) baths.set(b, liquid(drink(maskId(i))));
      const axis = Math.atan2(
        2 * (q.w * q.y + q.x * q.z),
        1 - 2 * (q.y * q.y + q.z * q.z),
      );
      animateLiquid(
        disc.material[1].userData.optics,
        baths.get(b),
        drink(maskId(i)),
        b,
        axis,
        detail(list, n),
        performance.now(),
      );
    }
    face(
      disc.material[2],
      reverse(key),
      slide ? reverse(second) : null,
      slide,
      0,
    );
    oneFace(disc.material, q);
    for (const m of [disc, line]) {
      m.visible = true;
      m.position.set(p.x - X, p.y, p.z - Z);
      m.quaternion.set(q.x, q.y, q.z, q.w);
    }
    disc.scale.set(r, 1, r);
    const radius =
      r + (outline ? CLUB_OUTLINE : OUTLINE) * (1 + 2 * (curse?.flash ?? 0));
    line.scale.set(radius, outline ? CLUB_HEIGHT : 1.45, radius);
  });
  for (let n = list.length; n < pool.length; n++)
    pool[n].disc.visible = pool[n].line.visible = false;
  renderer.render(scene, cam);
  return true;
}
geo.rotateY(Math.PI / 2);

export const inHand = (b, copy, i, r) => ({
  b,
  copy,
  i,
  r,
  hand: true,
});
