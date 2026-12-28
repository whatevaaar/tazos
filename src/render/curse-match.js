import { cursed } from "../dungeon.js";
import { paint } from "./curse.js";
import { Vector3, Quaternion } from "three";
const size = 320,
  half = size / 2,
  maxOffset = 0.88,
  full = 45,
  minimum = 0.12,
  travel = 300,
  frames = 8;
export function localPoint(body, at) {
  const v = new Vector3()
    .copy(at)
    .sub(body.translation())
    .applyQuaternion(new Quaternion().copy(body.rotation()).invert());
  const scale = (half * maxOffset) / Math.max(maxOffset, Math.hypot(v.x, v.z));
  return [half + scale * v.x, half + scale * v.z];
}
export const advanceCurse = (before, impulse) =>
  Math.min(1, before + Math.max(minimum, impulse / full));
// Keep presentation state outside the save and Rapier. Bodies are rebuilt on
// a restack, so key on the physical copy in the collection instead.
const identity = (d) =>
  d.uid != null ? "u" + d.uid : d.rid != null ? "r" + d.rid : d;
const prints = new Map();
let current;
function strike(d, body, hit) {
  if (!body || !cursed(d?.id)) return;
  const key = identity(d);
  let s = prints.get(key);
  if (!s) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    s = { c: canvas.getContext("2d"), target: 0, step: -1 };
    prints.set(key, s);
  }
  if (s.target === 1) return;
  if (!s.target) s.point = localPoint(body, hit.at);
  s.start = s.target;
  s.target = advanceCurse(s.start, hit.impulse);
  s.time = performance.now();
  s.step = -1;
}
export function impactCurse(hit, m, world, shot, launcher) {
  if (!m || hit.event !== "hit" || !hit.at) return;
  strike(m.table[hit.target], world.pieces[hit.target], hit);
  strike(launcher, shot, hit);
}
export function stains(list, m, art, reduce, dispose) {
  if (m !== current) {
    for (const s of prints.values()) dispose(s.c.canvas);
    prints.clear();
    current = m;
  }
  if (!prints.size) return false;
  const now = performance.now();
  let moving = false;
  for (const item of list) {
    const d = item.copy;
    if (!cursed(d?.id)) continue;
    const s = prints.get(identity(d));
    if (!s) continue;
    const step = reduce
      ? frames
      : Math.min(frames, Math.floor(((now - s.time) * frames) / travel));
    if (step < frames) moving = true;
    if (step !== s.step) {
      s.step = step;
      const p = s.start + ((s.target - s.start) * step) / frames;
      paint(s.c, d.id, art, ...s.point, p);
      s.c.canvas.dirty = true;
    }
    item.print = s.c.canvas;
  }
  return moving;
}
