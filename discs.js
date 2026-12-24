import * as T from "three";
import { rotateFace, turn, CY } from "./camera.js";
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
    const disc = new T.Mesh(geo),
      line = new T.Mesh(geo, ink);
    scene.add(line, disc);
    pool.push({ disc, line });
  }
  return pool[n];
}
function face(paint) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 384;
  const c = cv.getContext("2d");
  paint(c);
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshToonMaterial({ map, gradientMap: steps });
}
function mats(i, k, paint, back) {
  const key = i + ":" + k;
  if (!cache.has(key))
    cache.set(key, [
      new T.MeshToonMaterial({
        color: [0x237973, 0xffb31a, 0x909aae][k],
        gradientMap: steps,
      }),
      face((c) => {
        paint(c, i);
        c.strokeStyle = ["#ffe3a8", "#ffbe21", "#ced5df"][k];
        c.lineWidth = k === 2 ? 32 : 9;
        c.beginPath();
        c.arc(192, 192, 192, 0, 7);
        c.stroke();
      }),
      face((c) => back(c, i)),
    ]);
  return cache.get(key);
}
export function discs(ctx, list, W, H, S, X, Z, yaw, paint, back) {
  if (renderer === undefined) {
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
  list.forEach(({ b, i, r }, n) => {
    const { disc, line } = slot(n),
      p = turn(b.translation(), yaw),
      q = rotateFace(b.rotation(), yaw);
    disc.material = mats(i, b.kind, paint, back);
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
