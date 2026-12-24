import * as T from "three";
import { rotateFace, turn } from "./camera.js";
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
function face(paint) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 384;
  const c = cv.getContext("2d");
  paint(c);
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshPhongMaterial({ map, specular: 0x222222 });
}
function mats(i, k, paint) {
  const key = i + ":" + k;
  if (!cache.has(key))
    cache.set(key, [
      new T.MeshPhongMaterial({
        color: [0x237973, 0xffb31a, 0x909aae][k],
        specular: k === 2 ? 0xffffff : 0x333333,
      }),
      face((c) => {
        paint(c, i);
        c.strokeStyle = ["#ffe3a8", "#ffbe21", "#ced5df"][k];
        c.lineWidth = k === 2 ? 32 : 9;
        c.beginPath();
        c.arc(192, 192, 192, 0, 7);
        c.stroke();
      }),
      face((c) => {
        c.fillStyle = "#14242a";
        c.fillRect(0, 0, 384, 384);
        c.fillStyle = "#ffd04b";
        c.font = "80px Anton";
        c.textAlign = "center";
        c.fillText("TAZOS", 192, 224);
      }),
    ]);
  return cache.get(key);
}
export function discs(ctx, list, W, H, S, X, Z, yaw, paint) {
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
    top: (H * 0.39) / S,
    bottom: (-H * 0.61) / S,
  });
  cam.updateProjectionMatrix();
  while (scene.children.length > 2) scene.remove(scene.children.at(-1));
  for (const { b, i, r } of list) {
    const mesh = new T.Mesh(geo, mats(i, b.kind, paint)),
      p = turn(b.translation(), yaw),
      q = rotateFace(b.rotation(), yaw);
    mesh.position.set(p.x - X, p.y, p.z - Z);
    mesh.scale.set(r, 1, r);
    mesh.quaternion.set(q.x, q.y, q.z, q.w);
    scene.add(mesh);
  }
  renderer.render(scene, cam);
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  return true;
}
geo.rotateY(Math.PI / 2);
