// The Malditos on the table: every hit opens a wound in the piece it lands on
// and in the launcher, and they keep it for the whole match. Only how it
// looks: nothing here reaches the save, the rules or Rapier.
import { artKey } from "../artkeys.js";
import { cursed } from "../dungeon.js";
import { paint } from "./curse.js";
import { createCurse, grow, wound } from "./curse-wounds.js";
import { Vector3, Quaternion } from "three";

// What the hit that completes a piece sounds like, over the hit itself: clip,
// volume and rate (src/fx/effects.js sound).
export const CHIME = [4, 0.4, 1.9];
// How far from the centre a wound can open: past this it would be on the rim.
const RIM = 0.88;
// Where the hit landed, on the face: x to the right and y up.
/** @returns {[number, number]} */
export function localPoint(body, at) {
  const v = new Vector3()
      .copy(at)
      .sub(body.translation())
      .applyQuaternion(new Quaternion().copy(body.rotation()).invert()),
    k = RIM / Math.max(RIM, Math.hypot(v.x, v.z));
  return [k * v.x, 0 - k * v.z];
}
// Bodies are rebuilt on a restack: the key is the copy in the collection.
const identity = (d) =>
  d.uid != null ? "u" + d.uid : d.rid != null ? "r" + d.rid : d;
const curses = new Map();
let current;
function of(m) {
  // Every match starts clean. Leaving the table for a moment does not end one.
  if (m && m !== current) {
    curses.clear();
    current = m;
  }
}
function strike(d, body, hit) {
  if (!body || !cursed(d?.id)) return false;
  const key = identity(d);
  if (!curses.has(key)) curses.set(key, createCurse(d.id));
  const point = localPoint(body, hit.at);
  return wound(curses.get(key), point, hit.impulse, performance.now());
}
// → whether this hit completed a piece.
export function impactCurse(hit, m, world, shot, launcher) {
  if (!m || hit.event !== "hit" || !hit.at) return false;
  of(m);
  const target = strike(m.table[hit.target], world.pieces[hit.target], hit);
  return strike(launcher, shot, hit) || target;
}

// The other face of each design, by id, already on the GPU. They go up one at
// a time, in the idle gaps of a calm table: never in the middle of a throw.
const ready = new Map();
const idle = (f) =>
  globalThis.requestIdleCallback
    ? requestIdleCallback(f, { timeout: 500 })
    : setTimeout(f, 0);
let quiet = false,
  asked = false;
// → whether one is on its way. Until its package lands (faces.js tells when),
// art() gives the first face for the other one: nothing to do yet.
function prepare(list, art, upload) {
  for (const { copy } of list) {
    if (!cursed(copy?.id)) continue;
    const face = art(artKey({ id: copy.id, take: "b" }));
    if (ready.get(copy.id) === face || face === art(artKey({ id: copy.id })))
      continue;
    if (!asked) {
      asked = true;
      idle(() => {
        asked = false;
        if (!quiet) return;
        upload(face);
        ready.set(copy.id, face);
      });
    }
    return true;
  }
  return false;
}
// Gives each piece of the list its curse, moved to now. calm: no launcher in
// flight. → whether the next frame would show something new.
export function stains(list, m, art, reduce, upload, calm = true) {
  of(m);
  quiet = !!m && calm;
  let moving = quiet && prepare(list, art, upload);
  if (!curses.size) return moving;
  const now = performance.now();
  for (const item of list) {
    const d = item.copy,
      s = cursed(d?.id) && curses.get(identity(d));
    if (!s) continue;
    if (grow(s, now, reduce.matches)) moving = true;
    s.other = ready.get(d.id) ?? art(artKey({ id: d.id }));
    item.curse = s;
  }
  return moving;
}

// The same piece in Canvas 2D: the table without WebGL, and the pieces that
// leave it (the flight to the pile and the pile itself).
const SMALL = 256;
const pages = new WeakMap();
function page(s, art) {
  let page = pages.get(s);
  if (!page) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SMALL;
    pages.set(s, (page = { c: canvas.getContext("2d"), stamp: null }));
  }
  if (page.stamp !== s.stamp || page.other !== s.other) {
    paint(page.c, art, s);
    Object.assign(page, { stamp: s.stamp, other: s.other, url: null });
  }
  return page;
}
export const printed = (s, art) => page(s, art).c.canvas;
// The face of a piece as this match left it, or undefined if nothing hit it.
export function stained(d, art) {
  const s = cursed(d.id) && curses.get(identity(d));
  if (!s) return undefined;
  // Off the table nothing moves it any more: straight to how it ends.
  grow(s, performance.now(), true);
  const it = page(s, art);
  return (it.url ??= it.c.canvas.toDataURL("image/webp"));
}
