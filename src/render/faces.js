import { PRINT_SIZE } from "./print-size.js";
import { cursed } from "../dungeon.js";
import { rim } from "./curse.js";
// The face of each tazo, painted once per art key (src/artkeys.js) and kept:
// its art, the second take of the two-take finishes and Canal 99's marks. The
// WebGL faces, the prints and the menus all start from these canvases.
//
// art = {
//   img, atlas     the two built-in sheets (index.html): 0–2 and 3–11
//   editions       the mastery fronts (editions.webp, 2×2)
//   fronts, flips  each generation's fronts, and Canal 99's second takes
//   drawFront      paints one front (art.js)
//   late           (optional) called when a face it gave the first one for
//                  arrives (the Malditos')
//   backs, statik  each family's back, and the lenticulars' second one
// }
import { parseArtKey, variant } from "../artkeys.js";
import { family, PACKED, twoTake } from "../collection.js";
import { editions } from "../mastery.js";

// The canvas of a face (px), its centre and a whole turn, with some over.
const SIZE = 384,
  MID = SIZE / 2,
  ROUND = 7;
// Where each face is cut from: columns, the pitch of a cell, its margin and
// its side (px). `first` is the first design of the sheet.
const SHEET = { first: 0, columns: 3, pitch: 400, gap: 5, side: 390 },
  ATLAS = { first: 3, columns: 3, pitch: 320, gap: 4, side: 312 },
  FRONTS = 12;
// The mastery fronts already include their own circular rim: the art runs a
// little past the edge (px).
const EDITION = { columns: 2, at: -3, side: 390 };
const INK = "#16130f";

// Canal 99 marks (artkeys.js MARKS): an intact and a broken shield, the
// professor's target, and Mugre's and Pelusa's towers.
const MARK = { shield: 1, target: 2, mugre: 3, cracked: 5 };
const TINT = {
  [MARK.target]: "#e2552b",
  [MARK.mugre]: "#6bd34d",
  4: "#ff7ad9",
};
const BAND = { radius: 178, width: 26 },
  OUTLINE = 8;
const TARGET = { radius: 46, from: 110, to: 274, width: 14 },
  TRIANGLE = [
    [192, 8],
    [232, 70],
    [152, 70],
  ],
  DOT = { y: 44, radius: 34 };

// Capitán Mandíbula's armour: the steel (a gradient from corner to corner),
// its rivets, the shield on top and the cracks.
const STEEL = {
  whole: ["#ffffff", "#9fb2c4", "#eef4f9", "#7b8ea1"],
  broken: ["#6e7781", "#3b4148", "#5d646c", "#2b3036"],
};
const ARMOR = { radius: 170, ink: 40, steel: 30 };
// Broken, the band is four shards: a quarter turn each, with a gap.
const SHARD = { count: 4, turn: 1.571, from: 0.32, to: 1.36 };
const RIVET = { count: 12, from: 0.26, radius: 7, ink: 3, lost: 3 };
const RIVETS = { whole: "#f6f9fc", broken: "#2b3036" };
const CREST = {
  y: 46,
  ink: 7,
  whole: "#cfe0ee",
  broken: "#4b5259",
  path: [
    ["moveTo", -34, -30],
    ["lineTo", 34, -30],
    ["lineTo", 30, 10],
    ["quadraticCurveTo", 18, 32, 0, 42],
    ["quadraticCurveTo", -18, 32, -30, 10],
  ],
  cross: [
    [-4, -20, 8, 44],
    [-22, -4, 44, 8],
  ],
  split: {
    color: "#ff6a2b",
    width: 6,
    path: [
      ["moveTo", -6, -30],
      ["lineTo", 6, -10],
      ["lineTo", -8, 6],
      ["lineTo", 5, 24],
      ["lineTo", -2, 42],
    ],
  },
};
// Cracks running in from the band: angle and length. Each one bends to one
// side halfway and to the other at its tip.
const CRACK = {
  color: "#16130fcc",
  width: 5,
  radius: 155,
  half: 0.5,
  bend: 0.3,
  tip: 0.2,
  at: [
    [0.32, 70],
    [1.9, 56],
    [3.46, 64],
    [5.03, 50],
  ],
};
const trace = (c, path) => {
  for (const [op, ...at] of path) c[op](...at);
};

// Readable from above at a glance.
export function stamp(c, mark) {
  c.save();
  if (mark === MARK.shield || mark === MARK.cracked)
    armor(c, mark === MARK.cracked);
  else {
    const color = TINT[mark];
    c.lineWidth = BAND.width;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(MID, MID, BAND.radius, 0, ROUND);
    c.stroke();
    c.fillStyle = color;
    c.strokeStyle = INK;
    c.lineWidth = OUTLINE;
    c.beginPath();
    if (mark === MARK.target) {
      // The professor's target: a crosshair.
      c.arc(MID, MID, TARGET.radius, 0, ROUND);
      c.moveTo(MID, TARGET.from);
      c.lineTo(MID, TARGET.to);
      c.moveTo(TARGET.from, MID);
      c.lineTo(TARGET.to, MID);
      c.lineWidth = TARGET.width;
      c.strokeStyle = color;
      c.stroke();
    } else if (mark === MARK.mugre) {
      // Mugre: a triangle on top.
      const [a, b, d] = TRIANGLE;
      c.moveTo(...a);
      c.lineTo(...b);
      c.lineTo(...d);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      // Pelusa: a dot on top.
      c.arc(MID, DOT.y, DOT.radius, 0, ROUND);
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}
// Fase 65. Intact: a bright steel band with rivets and a shield on top, over
// art left crisp (it used to be washed out under a white glaze). Broken: the
// band in pieces, dark, cracked through.
function armor(c, broken) {
  const look = broken ? "broken" : "whole",
    steel = c.createLinearGradient(0, 0, SIZE, SIZE);
  STEEL[look].forEach((v, i, all) =>
    steel.addColorStop(i / (all.length - 1), v),
  );
  c.lineWidth = ARMOR.ink;
  c.strokeStyle = INK;
  c.beginPath();
  c.arc(MID, MID, ARMOR.radius, 0, ROUND);
  c.stroke();
  c.lineWidth = ARMOR.steel;
  c.strokeStyle = steel;
  if (broken) {
    // Four shards with gaps, and the gaps charred.
    for (let k = 0; k < SHARD.count; k++) {
      const at = k * SHARD.turn;
      c.beginPath();
      c.arc(MID, MID, ARMOR.radius, at + SHARD.from, at + SHARD.to);
      c.stroke();
    }
  } else {
    c.beginPath();
    c.arc(MID, MID, ARMOR.radius, 0, ROUND);
    c.stroke();
  }
  rivets(c, look);
  // The shield on top: whole, or split by a jagged crack.
  c.save();
  c.translate(MID, CREST.y);
  c.beginPath();
  trace(c, CREST.path);
  c.closePath();
  c.fillStyle = CREST[look];
  c.fill();
  c.lineWidth = CREST.ink;
  c.stroke();
  if (broken) {
    c.strokeStyle = CREST.split.color;
    c.lineWidth = CREST.split.width;
    c.beginPath();
    trace(c, CREST.split.path);
    c.stroke();
  } else {
    c.fillStyle = INK;
    for (const bar of CREST.cross) c.fillRect(...bar);
  }
  c.restore();
  if (broken) cracks(c);
}
// Around the band; some are gone when it breaks.
function rivets(c, look) {
  c.fillStyle = RIVETS[look];
  c.strokeStyle = INK;
  c.lineWidth = RIVET.ink;
  for (let k = 0; k < RIVET.count; k++) {
    const a = (k / RIVET.count) * Math.PI * 2 + RIVET.from;
    if (look === "broken" && k % RIVET.lost === 2) continue;
    c.beginPath();
    c.arc(
      MID + Math.cos(a) * ARMOR.radius,
      MID + Math.sin(a) * ARMOR.radius,
      RIVET.radius,
      0,
      ROUND,
    );
    c.fill();
    c.stroke();
  }
}
function cracks(c) {
  c.strokeStyle = CRACK.color;
  c.lineWidth = CRACK.width;
  c.beginPath();
  for (const [a, l] of CRACK.at) {
    const x = MID + Math.cos(a) * CRACK.radius,
      y = MID + Math.sin(a) * CRACK.radius;
    c.moveTo(x, y);
    c.lineTo(
      x - Math.cos(a - CRACK.bend) * l * CRACK.half,
      y - Math.sin(a - CRACK.bend) * l * CRACK.half,
    );
    c.lineTo(x - Math.cos(a + CRACK.tip) * l, y - Math.sin(a + CRACK.tip) * l);
  }
  c.stroke();
}

export function createFaces(art) {
  const faces = new Map(),
    told = new Set();
  // One cell of a built-in sheet, over the whole canvas.
  const cut = (c, image, { first, columns, pitch, gap, side }, id) =>
    c.drawImage(
      image,
      (id % columns) * pitch + gap,
      Math.floor((id - first) / columns) * pitch + gap,
      side,
      side,
      0,
      0,
      SIZE,
      SIZE,
    );
  function edition(c, i, key) {
    if (i >= EDITION.columns ** 2)
      throw new RangeError("editions.webp: " + key);
    const side = art.editions.naturalWidth / EDITION.columns,
      x = (i % EDITION.columns) * side,
      y = i >= EDITION.columns ? side : 0;
    c.drawImage(
      art.editions,
      ...[x, y, side, side],
      ...[EDITION.at, EDITION.at, EDITION.side, EDITION.side],
    );
  }
  function pending(key) {
    const { id, take } = parseArtKey(key);
    if (take !== "b" || !cursed(id)) return false;
    const image = art.flips[id - PACKED];
    if (image.naturalWidth > 0) return false;
    if (art.late && !told.has(image)) {
      told.add(image);
      image.addEventListener("load", art.late, { once: true });
    }
    return true;
  }
  function artwork(key) {
    if (faces.has(key)) return faces.get(key);
    // A Maldito's other face comes in a later package (calle/index.js): until
    // then it is the first one, and it is not kept.
    if (pending(key)) return artwork(variant(key, { take: "a" }));
    const v = document.createElement("canvas");
    const { id, edition: i, mark, take } = parseArtKey(key);
    const side =
      i == null &&
      id >= FRONTS &&
      art.fronts[id - FRONTS]?.naturalWidth === PRINT_SIZE
        ? PRINT_SIZE
        : SIZE;
    v.width = v.height = side;
    // Fase 72: kept in memory, not on the GPU. These faces are painted once
    // and then read back (WebGL upload, the metal and foil prints, the WebP
    // of each face): from a GPU canvas each read waited on the GPU (seconds
    // per face with a software GPU).
    const c = v.getContext("2d", { willReadFrequently: true });
    c.beginPath();
    c.arc(side / 2, side / 2, side / 2, 0, ROUND);
    c.clip();
    if (i != null) edition(c, i, key);
    else if (id >= FRONTS) art.drawFront(c, art.fronts[id - FRONTS], side);
    else if (id >= ATLAS.first) cut(c, art.atlas, ATLAS, id);
    else cut(c, art.img, SHEET, id);
    if (take === "b") c.drawImage(art.flips[id - PACKED], 0, 0, side, side);
    if (cursed(id)) rim(c, id);
    if (mark) {
      if (side !== SIZE) c.scale(side / SIZE, side / SIZE);
      stamp(c, mark);
    }
    faces.set(key, v);
    return v;
  }
  function reverse(key) {
    const { id, edition: i, take } = parseArtKey(key);
    return take === "b" && twoTake(id) !== "eclipse"
      ? art.statik
      : art.backs[family(editions[i]?.id ?? id)];
  }
  return { artwork, reverse };
}
