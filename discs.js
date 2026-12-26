import * as T from "three";
import { rotateFace, turn, CY } from "./camera.js";
import { finish, finishes, surface, edge } from "./finishes.js";

import { atlas, rows } from "./materials.js";
import { columns, count } from "./masks.js";
const masks = new T.Texture(atlas);
let renderer;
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
const pool = [];
function slot(n) {
  while (pool.length <= n) {
    const disc = new T.Mesh(geo, [
        new T.MeshToonMaterial({ gradientMap: steps }),
        ...[0, 1].map(() =>
          surface(new T.MeshToonMaterial({ gradientMap: steps })),
        ),
      ]),
      line = new T.Mesh(geo, ink);
    scene.add(line, disc);
    pool.push({ disc, line });
  }
  return pool[n];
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
function face(material, image, alternate, slide, style, id = 0) {
  const u = material.userData.optics;
  material.map = texture(image);
  u.subject.value = masks;
  u.cell.value = [
    id % columns,
    rows - 1 - Math.floor(id / columns),
    columns,
    rows,
  ];
  if (id >= count) style = 0;
  u.alternate.value = alternate ? texture(alternate) : material.map;
  u.slide.value = slide ?? 0;
  u.styleId.value = style;
  u.rimColor.value.set(finishes[style].rim);
  u.rimWidth.value = finishes[style].width;
}
export function discs(ctx, list, W, H, S, X, Z, yaw, artwork, reverse) {
  if (renderer === undefined) {
    masks.needsUpdate = true;
    const canvas = document.createElement("canvas");
    renderer = canvas.getContext("webgl2")
      ? new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
      : null;
  }
  if (!renderer || renderer.getContext().isContextLost()) return false;
  const w = ctx.canvas.width,
    h = ctx.canvas.height;
  if (renderer.domElement.width !== w || renderer.domElement.height !== h)
    renderer.setSize(w, h, false);
  Object.assign(cam, {
    left: -W / 2 / S,
    right: W / 2 / S,
    top: (H * CY) / S,
    bottom: (-H * (1 - CY)) / S,
  });
  cam.updateProjectionMatrix();
  list.forEach(({ b, i, r, slide }, n) => {
    const { disc, line } = slot(n),
      p = turn(b.translation(), yaw),
      q = rotateFace(b.rotation(), yaw);
    const style = finish(i, b.kind),
      key = i - (i % 1000) + (i % 100);
    disc.material[0].color.set(edge(i, finishes[style].side));
    face(
      disc.material[1],
      artwork(key),
      slide ? artwork(key + 10000) : null,
      slide,
      style,
      i % 100,
    );
    face(
      disc.material[2],
      reverse(key),
      slide ? reverse(key + 10000) : null,
      slide,
      0,
    );
    for (const m of [disc, line]) {
      m.visible = true;
      m.position.set(p.x - X, p.y, p.z - Z);
      m.quaternion.set(q.x, q.y, q.z, q.w);
    }
    disc.scale.set(r, 1, r);
    line.scale.set(r + 0.06, 1.45, r + 0.06);
  });
  for (let n = list.length; n < pool.length; n++)
    pool[n].disc.visible = pool[n].line.visible = false;
  renderer.render(scene, cam);
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  return true;
}
geo.rotateY(Math.PI / 2);
