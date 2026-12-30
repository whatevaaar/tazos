import { PRINT_SIZE } from "./print-size.js";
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
// Until the table is calm the fracture is painted at half size, on a canvas of
// its own: the glow is a blur, and with it one frame cost more than the whole
// table (HANDOFF, Mazmorra Infinita). Then comes the print that stays, at
// full size and exactly as it always was (the step after `frames`).
const FULL = frames + 1;
function board(side) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  return canvas.getContext("2d", { willReadFrequently: true });
}
function halved(image) {
  const c = board(half);
  c.drawImage(image, 0, 0, half, half);
  return c.canvas;
}
// Both faces of each design at half size, made once: scaling them on every
// frame cost as much as the glow.
const small = new Map();
const smaller = (art) => (key) => {
  const image = art(key);
  if (!small.has(image)) small.set(image, halved(image));
  return small.get(image);
};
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
    s = {
      c: board(PRINT_SIZE),
      draft: board(half),
      // What the disc shows: null until its first fracture is painted.
      shown: null,
      target: 0,
      step: -1,
    };
    prints.set(key, s);
  }
  if (s.target === 1) return;
  // Keep the old fractures underneath the next contact, even across a restack.
  if (s.shown) {
    const previous = s.c.canvas.cloneNode();
    previous
      .getContext("2d", { willReadFrequently: true })
      .drawImage(s.shown, 0, 0, PRINT_SIZE, PRINT_SIZE);
    s.previous = previous;
    s.under = halved(previous);
  }
  s.point = localPoint(body, hit.at);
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
// calm: no launcher in flight, so a costly frame does not show.
export function stains(list, m, art, reduce, dispose, calm = true) {
  if (m !== current) {
    for (const s of prints.values())
      for (const c of [s.c, s.draft]) dispose(c.canvas);
    prints.clear();
    current = m;
  }
  if (!prints.size) return false;
  const now = performance.now();
  let moving = false,
    busy = false;
  for (const item of list) {
    const d = item.copy;
    if (!cursed(d?.id)) continue;
    const s = prints.get(identity(d));
    if (!s) continue;
    if (s.step < FULL) {
      const at = reduce
          ? frames
          : Math.min(frames, Math.floor(((now - s.time) * frames) / travel)),
        step = at === frames && (calm || reduce) ? FULL : at;
      // The launcher and the piece it hits break at once: one print a frame.
      const wait = step !== s.step && busy;
      if (wait || step < FULL) moving = true;
      if (!wait && step !== s.step) {
        busy = !reduce;
        s.step = step;
        const spread = s.target === 1 ? 1 : s.target - s.start,
          p = (spread * at) / frames,
          last = step === FULL,
          c = last ? s.c : s.draft;
        if (last) paint(c, d.id, art, ...s.point, p, 0, s.previous);
        else paint(c, d.id, smaller(art), ...s.point, p, 0, s.under);
        if (last) s.previous = s.under = null;
        s.shown = c.canvas;
        s.shown.dirty = true;
      }
    }
    if (s.shown) item.print = s.shown;
  }
  return moving;
}
