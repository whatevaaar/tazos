// What helps you aim, over the tazos: the guide to the ring where the shot
// lands, the two meters by your thumb, Rocco's way back off the wall, the
// cross where the last shot hit, the Profesor's pin and Calentar's target.
// Reading the finger is src/match/gesture.js; here it is only drawn.
import { turn } from "../match/camera.js";
import { FORCE, TILT, types, WALL } from "../match/physics.js";
import { DEPTH, RISE } from "./view.js";

const INK = "#16130f",
  CREAM = "#f6ead0",
  YELLOW = "#ffd34d",
  GREEN = "#2f9e6e",
  RED = "#e2552b",
  // A whole turn, with some over.
  ROUND = 7;

const CROSS = {
  color: "#fff8e4dd",
  width: 3,
  shadow: "#000a",
  blur: 3,
  a: [-8, -6, 8, 6],
  b: [7, -7, -7, 6],
};
// The meters: an inked scale with a good stretch and a marker for the hand.
// Between these heights (a share of the table's), this far from the tazo and
// from the edge of the screen (px).
const METER = {
  top: 0.655,
  bottom: 0.8,
  off: 30,
  edge: 24,
  ink: 9,
  width: 4,
  dot: 7,
  ring: 3,
  font: "800 11px 'Barlow Condensed', sans-serif",
  shadow: 1.5,
  over: 9,
  under: 17,
  clear: 16,
  room: 28,
};
// Where the thumb started sets the tilt; how fast it moves sets the force.
const TILTS = { from: 0.14, span: 1.1 },
  FORCES = { from: 0.24, span: 0.76, good: 0.75, rest: 0.24 };
const tiltAt = (v) => (v - TILTS.from) / TILTS.span,
  // Force reads bottom (soft) to top (hard).
  forceAt = (v) => 1 - (v - FORCES.from) / FORCES.span;
const FLAT = [[tiltAt(TILT[1]), tiltAt(TILT[2]), GREEN]],
  // Green bites, red gambles.
  HARD = [
    [forceAt(FORCES.good), forceAt(FORCE[1]), GREEN],
    [forceAt(1), forceAt(FORCES.good), RED],
  ],
  FLAT_WORDS = ["PLANO", "CANTO"],
  HARD_WORDS = ["FUERTE", "SUAVE"];
// Your tazo on screen: its height, and its radius over the table's width.
const HAND = { y: 0.742, r: 0.124, from: 0.74, arc: 9, room: 14 };
const GUIDE = {
  color: "#ffdf68",
  width: 2.5,
  shadow: "#161a13",
  blur: 4,
  dash: [3, 8],
  // The ring rests on the tazo under it (units), never thinner than this.
  lift: 0.09,
  thin: 3,
  dot: 4,
  strong: 4,
  room: 1.35,
  air: 6,
};
// Lentes Rayos X: no shake, so the ring is where it lands. Gold, doubled.
const EXACT = {
  color: "#ffc400",
  shadow: "#ffe680",
  blur: 10,
  width: 3,
  rx: 1.3,
  ry: 1.05,
  size: 0.42,
  ink: "#17211e",
  outline: 4,
};
// Rocco (fase 65): how near the wall counts as aiming at it, where the tazo
// meets its face, and how far and how high the way back is drawn (units).
const BANK = {
  color: "#ff8a2b",
  near: 1.1,
  face: 0.15,
  back: 4.2,
  y: 0.3,
  width: 3,
  dash: [6, 7],
  aside: 1.25,
  down: 0.5,
  font: "17px Anton, sans-serif",
  outline: 5,
  text: "REBOTE: DOBLE",
};
// The Profesor's pin: how high over the tazo (units) and its target (px).
const PIN = {
  up: 1.55,
  foot: 0.2,
  ink: 3,
  ring: 3.5,
  r: 13,
  dot: 5,
  color: RED,
  text: "#ff7a45",
  font: "14px Anton, sans-serif",
  outline: 4,
  label: 19,
  box: { x: 4, up: 37, down: 15 },
};
const TARGET = {
  width: 3,
  shadow: "#000c",
  blur: 4,
  dash: [6, 6],
  ms: 60,
  rx: 1.25,
};
// A flipped target shows its face for a moment: how long (ms), how soon it is
// up and when it starts to go, its size and its height (units).
const FACE = { ms: 1400, rise: 5, fade: 4, r: 1.15, up: 1.9, rim: 4, blur: 10 };

const clamp = (v) => Math.min(1, Math.max(0, v));

function meter(c, x, top, bottom, f, bands, labels) {
  const y = (v) => top + (bottom - top) * v;
  c.save();
  c.lineCap = "round";
  c.strokeStyle = INK;
  c.lineWidth = METER.ink;
  c.beginPath();
  c.moveTo(x, top);
  c.lineTo(x, bottom);
  c.stroke();
  c.strokeStyle = CREAM;
  c.lineWidth = METER.width;
  c.stroke();
  for (const [from, to, color] of bands) {
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(x, y(from));
    c.lineTo(x, y(to));
    c.stroke();
  }
  c.fillStyle = YELLOW;
  c.strokeStyle = INK;
  c.lineWidth = METER.ring;
  c.beginPath();
  c.arc(x, y(clamp(f)), METER.dot, 0, ROUND);
  c.fill();
  c.stroke();
  c.font = METER.font;
  c.textAlign = "center";
  c.fillStyle = CREAM;
  c.shadowColor = INK;
  c.shadowOffsetX = c.shadowOffsetY = METER.shadow;
  c.fillText(labels[0], x, top - METER.over);
  c.fillText(labels[1], x, bottom + METER.under);
  c.restore();
}

// A chalk cross where the last shot first touched the tower.
export function cross(c, [x, y]) {
  c.save();
  c.strokeStyle = CROSS.color;
  c.lineWidth = CROSS.width;
  c.lineCap = "round";
  c.shadowColor = CROSS.shadow;
  c.shadowBlur = CROSS.blur;
  c.beginPath();
  for (const [x1, y1, x2, y2] of [CROSS.a, CROSS.b]) {
    c.moveTo(x + x1, y + y1);
    c.lineTo(x + x2, y + y2);
  }
  c.stroke();
  c.restore();
}

// view: src/render/view.js. clearOf(points, view): what else is on screen
// gives way to these ([x, y, radius]): Fin de transmisión's static.
export function createAim(view, clearOf) {
  const { project } = view;
  // By the thumb: the tilt at its right, the force at its left. x: where your
  // tazo is; power: the target's, if there is one yet.
  function gauge(c, x, kind, tilt, power = FORCES.rest) {
    const { W, H, S } = view,
      r = S * types[kind][0],
      top = H * METER.top,
      bottom = H * METER.bottom,
      right = Math.min(W - METER.edge, x + r + METER.off),
      left = Math.max(METER.edge, x - r - METER.off);
    // Fase 69: the static gives way to both meters too.
    clearOf(
      [right, left].flatMap((x) => [
        [x, top - METER.clear, METER.room],
        [x, bottom + METER.clear, METER.room],
      ]),
      view,
    );
    meter(c, right, top, bottom, tiltAt(tilt), FLAT, FLAT_WORDS);
    meter(c, left, top, bottom, forceAt(power), HARD, HARD_WORDS);
  }
  // Aiming at a wall, the guide shows the way back to the pile and the ×2, so
  // the bank shot can be planned instead of guessed.
  function bank(c, pt, angle, sx, sy) {
    const dz = -Math.cos(angle),
      way = Math.sign(dz),
      wall = way * WALL;
    if (!dz || (Math.abs(pt.z - wall) > BANK.near && way * pt.z < WALL)) return;
    // Off the face of the wall, travelling the other way along z.
    const { W, S } = view,
      dx = Math.sin(angle),
      z = wall - way * BANK.face,
      x = pt.x + (dx * (z - pt.z)) / dz,
      [hx, hy] = project({ x, y: BANK.y, z }),
      [tx, ty] = project({
        x: x + dx * BANK.back,
        y: 0,
        z: z - dz * BANK.back,
      });
    c.save();
    c.strokeStyle = BANK.color;
    c.lineWidth = BANK.width;
    c.setLineDash(BANK.dash);
    c.beginPath();
    c.moveTo(hx, hy);
    c.lineTo(tx, ty);
    c.stroke();
    c.setLineDash([]);
    // Beside the ring: above it is the wall and the nav.
    const right = sx < W / 2,
      lx = sx + (right ? 1 : -1) * S * BANK.aside,
      ly = sy + S * BANK.down;
    c.font = BANK.font;
    c.textAlign = right ? "left" : "right";
    c.lineWidth = BANK.outline;
    c.strokeStyle = INK;
    c.strokeText(BANK.text, lx, ly);
    c.fillStyle = BANK.color;
    c.fillText(BANK.text, lx, ly);
    c.restore();
  }
  function gold(c, x, y, r) {
    c.strokeStyle = EXACT.color;
    c.shadowColor = EXACT.shadow;
    c.shadowBlur = EXACT.blur;
    c.lineWidth = EXACT.width;
    c.beginPath();
    c.ellipse(x, y, r * EXACT.rx, r * EXACT.ry, 0, 0, ROUND);
    c.stroke();
    c.shadowBlur = 0;
    c.font = Math.round(view.S * EXACT.size) + "px Anton, sans-serif";
    c.textAlign = "center";
    c.lineWidth = EXACT.outline;
    c.strokeStyle = EXACT.ink;
    c.strokeText("EXACTO", x, y - r * EXACT.rx);
    c.fillStyle = EXACT.color;
    c.fillText("EXACTO", x, y - r * EXACT.rx);
    c.strokeStyle = GUIDE.color;
    c.shadowColor = GUIDE.shadow;
    c.shadowBlur = GUIDE.blur;
  }
  // From your tazo (from: its x) to the ring where the shot lands, on top of
  // whatever is there. exact: Rayos X; walled: Rocco's walls are up.
  function guide(c, target, from, kind, pieces, exact, walled) {
    const { W, H, S, yaw } = view,
      { x, y, power, angle: a, tilt } = target;
    c.save();
    c.strokeStyle = GUIDE.color;
    c.lineWidth = GUIDE.width;
    c.shadowColor = GUIDE.shadow;
    c.shadowBlur = GUIDE.blur;
    c.setLineDash(GUIDE.dash);
    c.beginPath();
    c.moveTo(from, H * HAND.from);
    c.lineTo(x, y);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    const r = S * types[kind][0],
      l = r * Math.cos(tilt),
      rise = RISE * r * Math.sin(tilt),
      pt = turn({ x: view.floorX(x), z: view.floorZ(y) }, -yaw);
    let top = 0;
    for (const d of pieces) {
      const q = d.translation();
      if (Math.hypot(pt.x - q.x, pt.z - q.z) < types[d.kind][0])
        top = Math.max(top, q.y + GUIDE.lift);
    }
    const edge = y - RISE * S * top;
    c.ellipse(
      x - Math.sin(a) * l,
      edge + DEPTH * Math.cos(a) * l - rise,
      r,
      Math.max(GUIDE.thin, Math.abs(DEPTH * l - rise)),
      a,
      0,
      ROUND,
    );
    c.stroke();
    if (exact) gold(c, x, edge, r);
    if (walled) bank(c, pt, a + yaw, x, edge);
    const hand = H * HAND.y,
      mine = W * HAND.r * types[kind][0];
    // Fase 69: the static never covers the ring or your launcher.
    clearOf(
      [
        [x, edge, r * GUIDE.room + GUIDE.air],
        [from, hand, mine + HAND.room],
      ],
      view,
    );
    c.lineWidth = GUIDE.strong;
    c.beginPath();
    c.arc(x, edge, GUIDE.dot, 0, ROUND);
    c.stroke();
    c.beginPath();
    c.arc(from, hand, mine + HAND.arc, Math.PI, Math.PI * (1 + power));
    c.stroke();
    c.restore();
  }
  // Profesor Desastre (fase 65): the marked tazo carries a pin over the pile,
  // so it reads even half covered, with the turns left before it copies.
  // Returns the box it takes: [left, right, top, bottom].
  function pin(c, at, left) {
    const { S } = view,
      [x, y] = project(at),
      top = y - S * PIN.up,
      { r } = PIN;
    c.save();
    c.strokeStyle = INK;
    c.lineWidth = PIN.ink;
    c.beginPath();
    c.moveTo(x, y - S * PIN.foot);
    c.lineTo(x, top + r);
    c.stroke();
    c.fillStyle = PIN.color;
    c.lineWidth = PIN.ring;
    c.beginPath();
    c.arc(x, top, r, 0, ROUND);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(x, top, PIN.dot, 0, ROUND);
    c.moveTo(x, top - r);
    c.lineTo(x, top + r);
    c.moveTo(x - r, top);
    c.lineTo(x + r, top);
    c.stroke();
    const label = "COPIA EN " + left + (left > 1 ? " TURNOS" : " TURNO");
    c.font = PIN.font;
    c.textAlign = "center";
    c.lineWidth = PIN.outline;
    c.strokeText(label, x, top - PIN.label);
    c.fillStyle = PIN.text;
    c.fillText(label, x, top - PIN.label);
    const half = c.measureText(label).width / 2 + PIN.box.x;
    c.restore();
    return [x - half, x + half, top - PIN.box.up, top + PIN.box.down];
  }
  // Calentar's target, drawn over the pieces so the tower never hides it.
  function ring(c, body) {
    const [x, y] = project(body.translation()),
      r = view.S * types[body.kind][0];
    c.save();
    c.strokeStyle = YELLOW;
    c.lineWidth = TARGET.width;
    c.shadowColor = TARGET.shadow;
    c.shadowBlur = TARGET.blur;
    c.setLineDash(TARGET.dash);
    c.lineDashOffset = -performance.now() / TARGET.ms;
    c.beginPath();
    c.ellipse(x, y, r * TARGET.rx, r, 0, 0, ROUND);
    c.stroke();
    c.restore();
  }
  // Its face, once flipped: the back says only the family. `since`: when it
  // started; false once it is over.
  function face(c, at, image, since) {
    const v = (performance.now() - since) / FACE.ms;
    if (v >= 1) return false;
    const [x, y] = project(at),
      r = view.S * FACE.r,
      cy = y - view.S * FACE.up * Math.min(1, v * FACE.rise);
    c.save();
    c.globalAlpha = Math.min(1, (1 - v) * FACE.fade);
    c.beginPath();
    c.arc(x, cy, r + FACE.rim, 0, ROUND);
    c.fillStyle = YELLOW;
    c.shadowColor = CROSS.shadow;
    c.shadowBlur = FACE.blur;
    c.fill();
    c.shadowBlur = 0;
    c.beginPath();
    c.arc(x, cy, r, 0, ROUND);
    c.clip();
    c.drawImage(image, x - r, cy - r, 2 * r, 2 * r);
    c.restore();
    return true;
  }
  return { gauge, guide, pin, ring, face };
}
