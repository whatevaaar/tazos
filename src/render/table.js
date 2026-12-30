// What lies under the tazos: the banqueta or a show's floor, the chalk
// circle, Rocco's walls and each tazo's shadow. It draws; what is played on
// it, and when, is game.js's.
import { CY } from "../match/camera.js";
import { RING, WALL } from "../match/physics.js";
import { firma } from "../cuadro.js";
import { DEPTH } from "./view.js";
import { clearLayer } from "./layer.js";

const INK = "#16130f",
  YELLOW = "#ffd34d",
  // A whole turn, with some over.
  ROUND = 7;

// Banqueta: the tone and its halftone (px): dots grow toward the edges from
// this far off a centre that sits up and to the left.
const SLAB = {
  tone: "#6f695e",
  dot: "#2b2721",
  x: 0.45,
  y: 0.4,
  step: 8,
  from: 0.28,
  grow: 7.5,
  least: 0.35,
  most: 0.62,
};
// Light speckles: one every `area` px, this big (px).
const SPECKS = { color: "#8a8376", area: 900, size: 1, more: 1.4 };
// Long inked hairline cracks: how many, how many strokes each, how much they
// turn and how far each stroke goes (px).
const CRACKS = {
  color: "#1d1a1699",
  width: 1.3,
  count: 3,
  strokes: 22,
  turn: 0.9,
  half: 0.5,
  dx: 14,
  dy: 9,
};
// Slab joints, in world units: one every `every`, this many each way, this
// long; dark ink and, a little below, a light edge (px).
const JOINTS = { each: 4, every: 13, offset: 6.5, reach: 60 },
  LINES = [
    { color: "#1d1a16b0", width: 3, dy: 0 },
    { color: "#8a8376", width: 1.5, dy: 2.5 },
  ];
// The chalk: two passes, each its own colour and width. The radius waves
// with the angle and now and then the chalk lifts.
const CHALK = {
  passes: [
    { color: "#f6f1e2a8", width: 3, out: 0 },
    { color: "#f6f1e250", width: 1.6, out: 0.07 },
  ],
  steps: 120,
  last: 118,
  wide: { n: 3, by: 0.07 },
  fine: { n: 8, by: 0.035 },
  lift: { n: 5, over: 0.93 },
};
// Rocco's walls, in world units, and how they are painted (px).
const SIDE = { x: 3.4, height: 1.2 },
  BRICK = {
    color: "#7a6f60",
    ink: 3,
    near: 0.55,
    tape: 7,
    dash: [10, 10],
  },
  SIGN = {
    text: "REBOTA AQUÍ: VALE DOBLE",
    font: "15px Anton, sans-serif",
    ink: 4,
    down: 6,
    clear: 20,
    corners: 4,
  };
// A show's floor: one tile is TILE world units, its centre on the pile, and
// it turns and slides with the view like the slab joints do.
const TILE = 10;
// Toned down and darker at the edges, so the tazos stay the loudest thing.
const VIGNETTE = { in: "#0d181833", out: "#0d1818b0", reach: 0.6 };
// The key light of Tito's studio, over the circle.
const LIGHT = { in: "#fff1c43a", out: "#fff1c400", reach: 1.15 };
// Where a tazo's shadow falls and how it softens with its height: units, and
// the blur in device px.
const CAST = {
  ...{ x: 0.06, right: 0.09, y: 0.07, down: 0.04 },
  ...{ blur: 4, soft: 10, most: 40 },
};
const SHADOW = { in: "#00000055", out: "#00000000" };

// Worn concrete, drawn once per size: flat tone, halftone shading instead of
// a soft gradient, speckles so it does not read as plastic, inked cracks.
export function concrete(W, H) {
  const t = document.createElement("canvas");
  t.width = W;
  t.height = H;
  const g = t.getContext("2d"),
    cx = W * SLAB.x,
    cy = H * SLAB.y,
    { step } = SLAB;
  g.fillStyle = SLAB.tone;
  g.fillRect(0, 0, W, H);
  g.fillStyle = SLAB.dot;
  for (let y = 0; y < H + step; y += step)
    for (let x = (y / step) % 2 ? step / 2 : 0; x < W + step; x += step) {
      const d = Math.hypot((x - cx) / W, (y - cy) / H),
        r = Math.max(0, (d - SLAB.from) * SLAB.grow);
      if (r < SLAB.least) continue;
      g.beginPath();
      g.arc(x, y, Math.min(step * SLAB.most, r), 0, ROUND);
      g.fill();
    }
  g.fillStyle = SPECKS.color;
  for (let i = 0; i < (W * H) / SPECKS.area; i++) {
    g.beginPath();
    g.arc(
      Math.random() * W,
      Math.random() * H,
      SPECKS.size + Math.random() * SPECKS.more,
      0,
      ROUND,
    );
    g.fill();
  }
  g.strokeStyle = CRACKS.color;
  g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < CRACKS.count; i++) {
    let x = Math.random() * W,
      y = Math.random() * H,
      dir = Math.random() * Math.PI * 2;
    g.lineWidth = CRACKS.width;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < CRACKS.strokes; j++) {
      dir += (Math.random() - CRACKS.half) * CRACKS.turn;
      g.lineTo(
        (x += Math.cos(dir) * CRACKS.dx),
        (y += Math.sin(dir) * CRACKS.dy),
      );
    }
    g.stroke();
  }
  return t;
}
// Fase 72: a floor's pattern is made from a canvas copy of it, painted once.
// Made from the <img>, the browser went back to the image on every frame
// (decode and upload of a 1024 px tile): with the CPU at 4x a throw ran at
// ~40 ms a frame on every show; from the copy, at 60 fps.
function tile(img) {
  const t = document.createElement("canvas");
  t.width = img.naturalWidth;
  t.height = img.naturalHeight;
  t.getContext("2d").drawImage(img, 0, 0);
  return t;
}

// view: src/render/view.js. roof(): the lowest edge of the HUD.
export function createTable(view, roof) {
  const { project } = view,
    patterns = new Map(),
    // Two slightly different passes that never quite close.
    wobble = CHALK.passes.map(() => ({
      p: Math.random() * ROUND,
      q: Math.random() * ROUND,
      gap: Math.random() * ROUND,
      start: Math.random() * ROUND,
    }));
  const pintada = firma();
  let slab;

  function line(c, from, to, dy) {
    const [x1, y1] = project(from),
      [x2, y2] = project(to);
    c.moveTo(x1, y1 + dy);
    c.lineTo(x2, y2 + dy);
  }
  // Slab joints live in the world, so they turn and slide with the view.
  function joints(c) {
    const { each, every, offset, reach } = JOINTS;
    c.save();
    for (const { color, width, dy } of LINES) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let k = -each; k <= each; k++) {
        const v = k * every + offset;
        line(c, { x: v, y: 0, z: -reach }, { x: v, y: 0, z: reach }, dy);
        line(c, { x: -reach, y: 0, z: v }, { x: reach, y: 0, z: v }, dy);
      }
      c.stroke();
    }
    c.restore();
  }
  // The banqueta, or a show's floor (img) once it is in: true if it is.
  function floor(c, img) {
    if (!img?.complete || !img.naturalWidth) {
      c.drawImage(slab, 0, 0);
      joints(c);
      return false;
    }
    const { W, H, S, X, Z, yaw } = view,
      cos = Math.cos(yaw) * S,
      sin = Math.sin(yaw) * S;
    let p = patterns.get(img);
    if (!p) patterns.set(img, (p = c.createPattern(tile(img), "repeat")));
    p.setTransform(
      new DOMMatrix([
        cos,
        -DEPTH * sin,
        sin,
        DEPTH * cos,
        W / 2 - S * X,
        H * CY - DEPTH * S * Z,
      ])
        .translate(-TILE / 2, -TILE / 2)
        .scale(TILE / img.naturalWidth),
    );
    c.fillStyle = p;
    c.fillRect(0, 0, W, H);
    c.fillStyle = glow(
      c,
      W / 2,
      H * CY,
      0,
      Math.hypot(W, H) * VIGNETTE.reach,
      VIGNETTE,
    );
    c.fillRect(0, 0, W, H);
    return true;
  }
  // Full-screen screen blending forced a canvas readback and doubled
  // frame time on throws in Tito’s show (CPU throttled 4x vs. the scene
  // without it). The two washes never move on screen, so they are CSS now,
  // painted once (`#tv.tito` in index.html); only the key light follows the
  // pile, added ("lighter" blends without a read back) over its own square.
  function light(c) {
    const [x, y] = project({ x: 0, y: 0, z: 0 }),
      r = RING * view.S * LIGHT.reach,
      g = glow(c, x, y, 0, r, LIGHT);
    c.save();
    c.globalCompositeOperation = "lighter";
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  // Rocco's two walls (fase 65): real slabs, not a chalk line, and the one at
  // the far side of the screen says it is the one to bank off. Whichever wall
  // the camera puts at the back is that one.
  function walls(c) {
    const at = (z) => ({
        foot: [-SIDE.x, SIDE.x].map((x) => project({ x, y: 0, z })),
        top: [-SIDE.x, SIDE.x].map((x) => project({ x, y: SIDE.height, z })),
      }),
      low = ({ foot }) => foot[0][1] + foot[1][1],
      sides = [at(-WALL), at(WALL)].sort((a, b) => low(a) - low(b));
    sides.forEach(({ foot, top }, n) => {
      c.save();
      c.globalAlpha = n ? BRICK.near : 1;
      c.beginPath();
      c.moveTo(...foot[0]);
      c.lineTo(...foot[1]);
      c.lineTo(...top[1]);
      c.lineTo(...top[0]);
      c.closePath();
      c.fillStyle = BRICK.color;
      c.fill();
      c.lineWidth = BRICK.ink;
      c.strokeStyle = INK;
      c.stroke();
      // Yellow-and-black hazard tape along the top.
      c.lineWidth = BRICK.tape;
      c.strokeStyle = YELLOW;
      c.beginPath();
      c.moveTo(...top[0]);
      c.lineTo(...top[1]);
      c.stroke();
      c.setLineDash(BRICK.dash);
      c.strokeStyle = INK;
      c.stroke();
      c.restore();
      if (!n) sign(c, foot, top);
    });
  }
  // On the face of the wall, clear of the nav above it. Fase 68: on short
  // phones the wall sits behind the nav row (the lower third, the sponsor):
  // the label then reads just under that row.
  function sign(c, foot, top) {
    const x = (foot[0][0] + foot[1][0]) / 2,
      y = Math.max(
        (top[0][1] + top[1][1] + foot[0][1] + foot[1][1]) / SIGN.corners +
          SIGN.down,
        roof() + SIGN.clear,
      );
    c.save();
    c.font = SIGN.font;
    c.textAlign = "center";
    c.lineWidth = SIGN.ink;
    c.strokeStyle = INK;
    c.strokeText(SIGN.text, x, y);
    c.fillStyle = YELLOW;
    c.fillText(SIGN.text, x, y);
    c.restore();
  }
  function circle(c, walled) {
    const { wide, fine, lift } = CHALK;
    c.save();
    if (walled) walls(c);
    c.lineCap = "round";
    CHALK.passes.forEach(({ color, width, out }, n) => {
      const { p, q, gap, start } = wobble[n];
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let i = 0; i <= CHALK.last; i++) {
        const a = start + (i / CHALK.steps) * Math.PI * 2,
          r =
            RING +
            wide.by * Math.sin(a * wide.n + p) +
            fine.by * Math.sin(a * fine.n + q) +
            out,
          [x, y] = project({ x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r });
        const skip = Math.sin(a * lift.n + gap) > lift.over;
        c[i && !skip ? "lineTo" : "moveTo"](x, y);
      }
      c.stroke();
    });
    c.restore();
  }
  // A soft shadow on the floor.
  function shade(c, x, y, rx, blur) {
    // shadowBlur counted device pixels and spread about twice its sigma.
    const soft = blur / (c.canvas.width / view.W),
      outer = rx + soft;
    c.save();
    c.translate(x, y);
    c.scale(1, DEPTH);
    c.fillStyle = glow(c, 0, 0, Math.max(0, rx - soft / 2), outer, SHADOW);
    c.fillRect(-outer, -outer, 2 * outer, 2 * outer);
    c.restore();
  }
  // The whole layer. img: the show's floor, if any; studio: Tito's light;
  // walled: Rocco's walls; cloth(): a mode's own table instead of the chalk;
  // list: what casts a shadow; alone: nobody else draws on this canvas. While
  // you aim, or the «+1» rise, nothing here moves: it is not drawn again.
  function paint(c, { img, studio, walled, cloth, list, alone }) {
    const { W, H, S, X, Z, yaw } = view,
      shades = list.map(({ b, r }) => ({ ...b.translation(), r }));
    if (alone && !cloth) {
      const now = [W, H, S, X, Z, yaw, img, !!img?.complete, studio, walled];
      if (walled) now.push(roof());
      for (const { x, y, z, r } of shades) now.push(x, y, z, r);
      if (pintada.igual(now)) return;
    } else pintada.olvida();
    clearLayer(c, W, H);
    if (floor(c, img) && studio) light(c);
    if (cloth) cloth();
    else circle(c, walled);
    for (const q of shades) {
      const [x, y] = project({ ...q, y: 0 });
      shade(
        c,
        x + S * (CAST.x + q.y * CAST.right),
        y + S * (CAST.y + q.y * CAST.down),
        S * q.r,
        Math.min(CAST.most, CAST.blur + q.y * CAST.soft),
      );
    }
  }
  return {
    ...{ floor, light, circle, shade, paint },
    // The layer lost its pixels (a restored context): draw it next time.
    forget: pintada.olvida,
    // The banqueta at the size of the view; also the pack's floor. The canvas
    // was just cleared with it.
    resize() {
      pintada.olvida();
      slab = concrete(view.W, view.H);
    },
    slab: () => slab,
  };
}
function glow(c, x, y, from, to, colors) {
  const g = c.createRadialGradient(x, y, from, x, y, to);
  g.addColorStop(0, colors.in);
  g.addColorStop(1, colors.out);
  return g;
}
