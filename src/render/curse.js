import { PRINT_SIZE } from "./print-size.js";
import { artKey } from "../artkeys.js";
import { redemption } from "../dungeon.js";
const size = 320,
  mid = size / 2,
  tau = Math.PI * 2;
const dark = ["#1a062b", "#ad38ff", "#ffe5ff"],
  gold = ["#63310b", "#ffbd32", "#fffdf1"];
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
  const color = redemption(id) ? gold : dark;
  c.save();
  c.scale(c.canvas.width / size, c.canvas.height / size);
  c.translate(mid, mid);
  const ring = new Path2D();
  ring.arc(0, 0, radius, 0, tau);
  line(c, ring, "#110e1d", band);
  line(c, ring, color[1], 1);
  const rune = new Path2D("M-5 -152L0 -158L4 -152M0 -158V-151");
  for (let i = 0; i < marks; i++) {
    c.rotate(step);
    line(c, rune, color[2], 1);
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
const teeth = 44,
  span = tau / teeth,
  golden = 2.399963,
  rays = 7,
  steps = 15;
// Fixed irregular paths in face space. Reveal more segments instead of
// stretching the visible ones when the finger stays down.
function veinsAt(x, y, reach, p) {
  const path = new Path2D();
  const jitter = 0.27,
    twist = 0.38,
    lead = 1.26,
    spacing = 4,
    spread = 0.56;
  for (let i = 0; i < rays; i++) {
    const a = (i * tau) / rays + jitter * Math.cos(i * golden);
    let u = x,
      v = y;
    path.moveTo(x, y);
    const length = reach / steps,
      end = steps * p * lead;
    for (let j = 0; j < end; j++) {
      const seed = golden * (i * steps + j);
      const dir = a + twist * Math.sin(seed) + jitter * Math.cos(seed * golden);
      const d = length * Math.min(1, end - j);
      u += Math.cos(dir) * d;
      v += Math.sin(dir) * d;
      path.lineTo(u, v);
      if (j % spacing !== i % spacing || j === 0) continue;
      const fork = dir + (i % 2 ? 1 : -1) * spread;
      const extent = length * Math.min(2, end - j);
      const bx = u + extent * Math.cos(fork),
        by = v + extent * Math.sin(fork);
      path.lineTo(bx, by);
      path.lineTo(bx + d * Math.cos(a), by + d * Math.sin(a));
      path.moveTo(u, v);
    }
  }
  return path;
}
function fracture(x, y, p, reach) {
  const path = new Path2D();
  const spike = 0.26,
    variation = 0.09;
  for (let i = 0; i < teeth; i++) {
    const a = i * span;
    const noise = (i % 2 ? spike : -spike) + variation * Math.sin(i * golden);
    const r = reach * p * (1 + (1 - p) * noise);
    path.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  path.closePath();
  return path;
}
// Works in units of `size`; a smaller canvas gets the same print, smaller.
export function paint(c, id, art, x, y, p, pulse = 0, underlay = null) {
  const scale = (c.canvas.width || size) / size;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  const color = redemption(id) ? gold : dark;
  const base = underlay ?? art(artKey({ id })),
    other = art(artKey({ id, take: "b" }));
  c.clearRect(0, 0, size, size);
  c.drawImage(p === 1 ? other : base, 0, 0, size, size);
  if (p === 1) return;
  const innerScale = 0.93,
    idle = 0.34,
    inner = 149,
    ink = 10,
    stripe = 6,
    depth = 5,
    opacity = 0.28;
  const reach = mid + Math.hypot(x - mid, y - mid),
    boundary = fracture(x, y, p || idle, reach),
    veins = veinsAt(x, y, reach, p || idle);
  c.save();
  c.beginPath();
  c.arc(mid, mid, inner, 0, tau);
  c.clip();
  if (p) {
    c.save();
    c.clip(boundary);
    c.drawImage(other, depth, 0, size, size);
    c.clip(fracture(x, y, p * innerScale, reach));
    c.drawImage(other, 0, 0, size, size);
    c.restore();
    // Offset a narrow strip of the alternate print at the fracture lip.
    c.save();
    c.clip(boundary);
    line(c, boundary, color[0], depth);
    c.restore();
    line(c, boundary, "#160f20", ink);
    line(c, boundary, color[1], stripe);
    line(c, boundary, color[2], 1);
  } else {
    c.globalAlpha = pulse * opacity;
    c.save();
    c.clip(boundary);
    c.drawImage(other, 0, 0, size, size);
    c.restore();
    c.globalAlpha = opacity + pulse * opacity;
  }
  if (p) c.globalAlpha = 1 - p;
  c.save();
  c.translate(2, 1);
  line(c, veins, color[0], depth);
  c.restore();

  line(c, veins, color[1], 2);
  line(c, veins, color[2], 1);
  c.restore();
}
const delay = 190,
  duration = 1150,
  linger = 1900,
  heal = 970,
  // A print every other frame at 60, and every frame at 30 (iOS saving
  // battery): at 40 ms it fell to 15 a second there.
  interval = 30,
  wait = 750,
  sample = 1050,
  fraction = 0.29,
  offset = 54;
function motes(c, id, t) {
  const count = 12,
    travel = 110,
    step = 37,
    rate = 2600;
  c.save();
  c.fillStyle = redemption(id) ? gold[2] : dark[2];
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
export function inspectCurse(id, disc, art, reduce) {
  const c = surface(false),
    el = c.canvas;
  el.style.cssText =
    "display:block;width:100%;height:100%;border-radius:50%;pointer-events:none";
  disc.querySelector(".front").prepend(el);
  let preview = true,
    start = null,
    x = mid,
    y = mid,
    p = 0,
    released = 0,
    peak = 0,
    signal,
    last = -interval,
    active = false;
  const born = performance.now();
  function tick(t) {
    if (!el.isConnected) return;
    const steady = reduce.matches && last >= 0 && start === null && !p;
    if (!steady && t - last >= interval && !document.hidden) {
      last = t;
      if (start !== null && t - start >= delay) {
        active = true;
        p = reduce.matches ? 1 : Math.min(1, (t - start - delay) / duration);
        if (p === 1 && signal) {
          signal();
          signal = null;
        }
      } else if (start === null && p) {
        const dt = Math.max(0, t - released - (peak === 1 ? linger : 0));
        p = reduce.matches && dt ? 0 : Math.max(0, peak - dt / heal);
      }
      const phase = (t - born - wait) / sample;
      const peek =
        preview && !reduce.matches && phase > 0 && phase < 1
          ? fraction * Math.sin(phase * Math.PI)
          : 0;
      if (peek) paint(c, id, art, mid + offset, mid + offset, peek);
      else paint(c, id, art, x, y, p);
      if (el.dataset.revealed !== String(p === 1))
        el.dataset.revealed = String(p === 1);
      if (!reduce.matches) motes(c, id, t);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  const light = () => {};
  light.press = (e, done) => {
    const rect = disc.getBoundingClientRect();
    x = ((e.clientX - rect.left) * size) / rect.width;
    y = ((e.clientY - rect.top) * size) / rect.height;
    preview = false;
    start = performance.now();
    active = false;
    signal = done;
    p = 0;
  };
  light.release = () => {
    if (start === null) return false;
    const held = active || performance.now() - start >= delay;
    start = null;
    released = performance.now();
    peak = p;
    signal = null;
    return held;
  };
  return light;
}
