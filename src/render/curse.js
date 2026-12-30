import { PRINT_SIZE } from "./print-size.js";
import { artKey } from "../artkeys.js";
import { paletteOf } from "./curse-colors.js";
import { LEAD, outline, veins } from "./curse-cracks.js";
import {
  INNER,
  TIME,
  createCurse,
  ease,
  flashAt,
  reach,
} from "./curse-wounds.js";
const size = 320,
  mid = size / 2,
  tau = Math.PI * 2;
// read: its pixels are read back (the seal's URL). One that is only looked at
// stays on the GPU: in software, one print at 6x CPU lost frames.
function surface(read = true) {
  const el = document.createElement("canvas");
  el.width = el.height = read ? size : PRINT_SIZE;
  return el.getContext("2d", { willReadFrequently: read });
}
function line(c, path, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(path);
}
export function rim(c, id) {
  const radius = 155,
    band = 10,
    marks = 24,
    step = tau / marks;
  const { glow, light } = paletteOf(id);
  c.save();
  c.scale(c.canvas.width / size, c.canvas.height / size);
  c.translate(mid, mid);
  const ring = new Path2D();
  ring.arc(0, 0, radius, 0, tau);
  line(c, ring, "#110e1d", band);
  line(c, ring, glow, 1);
  const rune = new Path2D("M-5 -152L0 -158L4 -152M0 -158V-151");
  for (let i = 0; i < marks; i++) {
    c.rotate(step);
    line(c, rune, light, 1);
  }
  c.restore();
}
export function seal() {
  const c = surface(),
    g = c.createRadialGradient(mid, mid, 0, mid, mid, mid);
  g.addColorStop(0, "#794993");
  g.addColorStop(1, "#100924");
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  const gate = new Path2D(
    "M88 257V126A72 72 0 0 1 232 126V257L200 235V126A40 40 0 0 0 120 126V235ZM160 97L184 149L160 212L136 149Z",
  );
  c.fillStyle = "#170b26";
  c.fill(gate);
  const goldWidth = 4;
  line(c, gate, "#ffda90", goldWidth);
  rim(c, 0);
  // A canvas is ready synchronously for WebGL and the fallback. The album uses its URL.
  return Object.assign(c.canvas, { src: c.canvas.toDataURL() });
}
function motes(c, id, t) {
  const count = 12,
    travel = 110,
    step = 37,
    rate = 2600;
  c.save();
  c.fillStyle = paletteOf(id).light;
  for (let i = 0; i < count; i++) {
    const phase = (i / count + t / rate) % 1;
    c.globalAlpha = Math.sin(phase * Math.PI);
    c.fillRect(
      mid + Math.sin(i * step) * travel,
      mid + travel * (1 - 2 * phase),
      2,
      2,
    );
  }
  c.restore();
}
// How wide each layer is (as in curse-shader.js, in units of `size`), and how
// much of the veins shows inside the opening.
const INSIDE = 0.3,
  WIDE = { ink: 10, glow: 5, thread: 1, vein: 5, core: 2 };
function wounds2D({ x, y, shown, turn }) {
  const far = 1 + Math.hypot(x, y),
    front = shown / far,
    cos = Math.cos(turn),
    sin = Math.sin(turn),
    edge = new Path2D(),
    cracks = new Path2D(),
    // From the wound to the canvas, whose y goes down.
    to = (path, step, u, v) =>
      path[step](
        mid * (1 + x + far * (u * cos - v * sin)),
        mid * (1 - y - far * (u * sin + v * cos)),
      );
  for (const [u, v] of outline(front)) to(edge, "lineTo", u, v);
  edge.closePath();
  const ahead = front * LEAD.by + LEAD.from;
  for (const s of veins()) {
    const t = Math.min(1, (ahead - s.from) / (s.to - s.from));
    if (t <= 0) continue;
    to(cracks, "moveTo", s.x, s.y);
    to(cracks, "lineTo", s.x + t * (s.u - s.x), s.y + t * (s.v - s.y));
  }
  return { edge, cracks };
}
// A cursed face in Canvas 2D, for where there is no WebGL and for the pieces
// that are drawn once, off the table. Same wounds and same cracks as the shader.
export function paint(c, art, { id, list, whole, flash }) {
  const scale = (c.canvas.width || size) / size,
    { ink, glow, light } = paletteOf(id),
    base = art(artKey({ id })),
    other = art(artKey({ id, take: "b" }));
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, size, size);
  c.drawImage(whole ? other : base, 0, 0, size, size);
  const open = whole ? [] : list.filter((w) => w.shown > 0).map(wounds2D);
  if (open.length || flash) {
    c.save();
    c.beginPath();
    c.arc(mid, mid, mid * INNER, 0, tau);
    c.clip();
    for (const { cracks } of open) {
      line(c, cracks, ink, WIDE.vein);
      line(c, cracks, glow, WIDE.core);
    }
    // Every edge first and every opening over them: what is left of the edges
    // is the outline of them all together.
    for (const [color, width] of [
      [ink, WIDE.ink],
      [glow, WIDE.glow],
      [light, WIDE.thread],
    ])
      for (const { edge } of open) line(c, edge, color, 2 * width);
    for (const { edge, cracks } of open) {
      c.save();
      c.clip(edge);
      c.drawImage(other, 0, 0, size, size);
      c.globalAlpha = INSIDE;
      line(c, cracks, glow, WIDE.thread);
      c.restore();
    }
    if (flash) {
      c.globalAlpha = flash * FLOOD;
      c.fillStyle = glow;
      c.fillRect(0, 0, size, size);
    }
    c.restore();
  }
}
const FLOOD = 0.6;

// The finger: how long it takes to count as a hold, to open the whole face,
// how long that stays and how long it takes to heal (ms).
const delay = 190,
  duration = 1150,
  linger = 1900,
  heal = 820,
  // The glimpse when the piece comes in: when, how long, how far and where.
  GLIMPSE = { wait: 750, lasts: 1250, open: 0.42, at: [0.34, -0.34] };
// print: the WebGL printer (discs.js cursePrint); without it, Canvas 2D.
export function inspectCurse(id, disc, art, reduce, print = null) {
  const c = surface(false),
    el = c.canvas;
  el.style.cssText =
    "display:block;width:100%;height:100%;border-radius:50%;pointer-events:none";
  disc.querySelector(".front").prepend(el);
  // One wound, under the finger. p: how open it is, from `from` since `since`.
  const curse = createCurse(id),
    mine = { x: GLIMPSE.at[0], y: GLIMPSE.at[1], shown: 0, turn: 0 };
  curse.list.push(mine);
  curse.count = 1;
  let preview = true,
    start = null,
    since = 0,
    from = 0,
    p = 0,
    full = -Infinity,
    signal,
    drawn = false,
    active = false;
  const born = performance.now();
  function show() {
    const now = performance.now();
    mine.shown = p * reach(mine);
    curse.wounds.set([mine.x, mine.y, mine.shown, mine.turn]);
    curse.whole = p === 1;
    curse.flash = reduce.matches ? 0 : flashAt((now - full) / TIME.flash);
    // Hot while it moves; cooling down as it gets to the end.
    curse.heat = reduce.matches ? 0 : Math.min(1, HOT * p * (1 - p));
    const printed = print?.(art, curse);
    if (printed) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(printed, 0, 0, el.width, el.height);
      c.setTransform(el.width / size, 0, 0, el.height / size, 0, 0);
    } else paint(c, art, curse);
  }
  function tick(t) {
    if (!el.isConnected) return;
    const still = reduce.matches && drawn && start === null && !p;
    if (!still && !document.hidden) {
      drawn = true;
      if (start !== null && t - start >= delay) {
        if (!active) [active, since, from] = [true, start + delay, p];
        p = reduce.matches
          ? 1
          : from + (1 - from) * ease((t - since) / duration, HAND);
        if (p === 1 && signal) {
          full = t;
          signal();
          signal = null;
        }
      } else if (start === null && p && !preview) {
        const k = (t - since) / heal;
        p = reduce.matches ? +(k <= 0) * from : from * (1 - smooth(k));
      }
      const k = (t - born - GLIMPSE.wait) / GLIMPSE.lasts;
      if (preview)
        p =
          reduce.matches || k <= 0 || k >= 1
            ? 0
            : GLIMPSE.open * Math.sin(k * Math.PI) ** 2;
      show();
      const revealed = String(p === 1);
      if (el.dataset.revealed !== revealed) el.dataset.revealed = revealed;
      if (!reduce.matches) motes(c, id, t);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  const light = () => {};
  light.press = (e, done) => {
    const rect = disc.getBoundingClientRect();
    // A wound still closing opens again from where it is: no jump.
    if (p < BARELY) {
      p = 0;
      mine.x = ((e.clientX - rect.left) * 2) / rect.width - 1;
      mine.y = 1 - ((e.clientY - rect.top) * 2) / rect.height;
      mine.turn = mine.x + mine.y;
    }
    preview = active = false;
    start = performance.now();
    // Until it counts as a hold, it stays as it was.
    from = p;
    since = Infinity;
    signal = done;
  };
  light.release = () => {
    if (start === null) return false;
    const now = performance.now(),
      held = active || now - start >= delay;
    start = null;
    from = p;
    since = now + (p === 1 ? linger : 0);
    signal = null;
    return held;
  };
  return light;
}
// Softer than a hit: it follows a finger.
const HAND = 2,
  BARELY = 0.04,
  HOT = 5,
  STEP = { a: 3, b: 2 };
const smooth = (k) => {
  const t = Math.min(1, Math.max(0, k));
  return t * t * (STEP.a - STEP.b * t);
};
