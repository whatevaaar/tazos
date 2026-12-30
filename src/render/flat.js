import { cursed } from "../dungeon.js";
import { printed as cursedPrint } from "./curse-match.js";
import { maskId } from "../artkeys.js";
// The tazos without WebGL: a disc in Canvas 2D, turned and squashed as the
// camera sees it, with its thickness, its print and its rim. With WebGL they
// are src/render/discs.js's.
import { variant } from "../artkeys.js";
import { rotateFace } from "../match/camera.js";
import { edge, finish, finishes } from "./finishes.js";
import { DEPTH, RISE } from "./view.js";

const ROUND = 7,
  PAPER = "#fff2cd";
// The thickness: this many layers under the face, each this far down (radii).
const LAYERS = 5,
  LAYER = 0.023;
// The second take shows through strips; on a small tazo, it fades in (px).
const STRIPS = 24,
  SMALL = 48;
// Finishes from here on need a print of their own (finishes.js).
const PRINTED = 2;

// faces: artwork(key), reverse(key) (faces.js) and print(key, style), the
// finish of a face. outline: how thick a marked tazo's is (units).
export function createFlat(view, faces, outlineWidth) {
  const { artwork, reverse, print } = faces;
  const prints = new Map();
  function printed(key, style) {
    if (style < PRINTED) return artwork(key);
    const id = key + "#" + style;
    if (!prints.has(id)) prints.set(id, print(key, style));
    return prints.get(id);
  }
  function takeB(c, image, r, slide) {
    c.save();
    if (r < SMALL) c.globalAlpha = slide;
    else {
      const half = STRIPS / 2;
      c.beginPath();
      for (let n = 0; n < STRIPS; n++)
        c.rect(-r + (n * r) / half, -r, (slide * r) / half, 2 * r);
      c.clip();
    }
    c.drawImage(image, -r, -r, 2 * r, 2 * r);
    c.restore();
  }
  // The outline goes under the print, in the same local transform. Every
  // entry, including the held launcher, supplies its rigid body.
  return function disc(
    c,
    x,
    y,
    r,
    key,
    body,
    slide = 0,
    outline = null,
    curse = null,
  ) {
    const { x: a, y: h, z: j, w: k } = rotateFace(body.rotation(), view.yaw),
      style = finish(key, body.kind),
      material = finishes[style];
    const A = 1 - 2 * (h * h + j * j),
      B = 2 * DEPTH * (a * j - h * k) - 2 * RISE * (a * h + j * k),
      C = 2 * (a * j + h * k),
      D = DEPTH * (1 - 2 * (a * a + h * h)) - 2 * RISE * (h * j - a * k);
    c.save();
    c.translate(x, y);
    for (let n = LAYERS; n >= 0; n--) {
      c.save();
      c.translate(0, n * r * LAYER);
      c.transform(A, B, C, D, 0, 0);
      c.beginPath();
      c.arc(0, 0, r, 0, ROUND);
      if (outline) {
        c.strokeStyle = outline;
        c.lineWidth = view.S * 2 * outlineWidth;
        c.stroke();
      }
      c.fillStyle = n > 0 ? edge(key, material.side) : PAPER;
      c.fill();
      if (!n) {
        c.clip();
        const front = A * D - B * C > 0,
          image = front ? artwork : reverse,
          rim = front ? material : finishes[0];
        if (!front) c.scale(1, -1);
        c.drawImage(
          front
            ? curse
              ? cursedPrint(curse, artwork)
              : printed(key, style)
            : image(key),
          ...[-r, -r, 2 * r, 2 * r],
        );
        if (slide) takeB(c, image(variant(key, { take: "b" })), r, slide);
        c.beginPath();
        c.arc(0, 0, r, 0, ROUND);
        c.strokeStyle = rim.rim;
        c.lineWidth = r * 2 * rim.width;
        if (!front || !cursed(maskId(key))) c.stroke();
      }
      c.restore();
    }
    c.restore();
  };
}
