import { artKey } from "../artkeys.js";
import { redemption } from "../dungeon.js";
const size = 320,
  mid = size / 2,
  tau = Math.PI * 2;
const dark = ["#1a062b", "#ad38ff", "#ffe5ff"],
  gold = ["#63310b", "#ffbd32", "#fffdf1"];
function surface() {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  return el.getContext("2d");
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
  const image = new Image();
  image.src = c.canvas.toDataURL();
  return image;
}
const teeth = 96,
  span = tau / teeth;
// The boundary follows fixed veins in local coordinates, never random per frame.
function fracture(x, y, progress) {
  const boundary = new Path2D(),
    veins = new Path2D();
  const reach = mid + Math.hypot(x - mid, y - mid);
  const jag = 0.13,
    freq = 9,
    grain = 43,
    rays = 8,
    branch = 0.52,
    fork = 0.22;
  for (let i = 0; i < teeth; i++) {
    const a = i * span,
      r =
        reach *
        progress *
        (1 +
          (1 - progress) *
            (jag * Math.sin(a * freq) + jag * Math.cos(a * grain)));
    const dx = Math.cos(a) * r,
      dy = Math.sin(a) * r;
    boundary.lineTo(x + dx, y + dy);
    if (i % (teeth / rays)) continue;
    const bx = x + branch * dx - fork * dy,
      by = y + branch * dy + fork * dx;
    veins.moveTo(x, y);
    veins.lineTo(x + dx * fork, y + dy * fork);
    veins.lineTo(bx, by);
    veins.lineTo(x + dx, y + dy);
    veins.moveTo(bx, by);
    veins.lineTo(bx - dy * fork, by + dx * fork);
    veins.lineTo(x + dx - dy * branch, y + dy + dx * branch);
  }
  boundary.closePath();
  return { boundary, veins };
}
export function paint(c, id, art, x, y, p, pulse = 0) {
  const color = redemption(id) ? gold : dark;
  const base = art(artKey({ id })),
    other = art(artKey({ id, take: "b" }));
  c.clearRect(0, 0, size, size);
  c.drawImage(p === 1 ? other : base, 0, 0, size, size);
  if (p === 1) return;
  const innerScale = 0.93,
    idle = 0.34,
    inner = 149,
    blur = 7,
    depth = 5,
    opacity = 0.45;
  const { boundary, veins } = fracture(x, y, p || idle);
  c.save();
  c.beginPath();
  c.arc(mid, mid, inner, 0, tau);
  c.clip();
  if (p) {
    c.save();
    c.clip(boundary);
    c.drawImage(other, depth, 0, size, size);
    c.clip(fracture(x, y, p * innerScale).boundary);
    c.drawImage(other, 0, 0, size, size);
    c.restore();
    // Offset a narrow strip of the alternate print at the fracture lip.
    c.save();
    c.clip(boundary);
    line(c, boundary, color[0], depth);
    c.restore();
    c.shadowColor = color[1];
    c.shadowBlur = blur;
    line(c, boundary, color[1], depth);
    line(c, boundary, color[2], 1);
  } else {
    c.globalAlpha = pulse * opacity;
    c.save();
    c.clip(boundary);
    c.drawImage(other, 0, 0, size, size);
    c.restore();
    c.globalAlpha = opacity + pulse * opacity;
  }
  c.save();
  c.translate(2, 1);
  line(c, veins, color[0], 2);
  c.restore();
  c.shadowColor = color[1];
  c.shadowBlur = blur;
  line(c, veins, color[1], 2);
  line(c, veins, color[2], 1);
  c.restore();
}
const delay = 190,
  duration = 1150,
  linger = 1900,
  heal = 970,
  interval = 40,
  cycle = 4300;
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
export function inspectCurse(id, disc, art, reduce, reveal) {
  const c = surface(),
    el = c.canvas;
  el.style.cssText =
    "display:block;width:100%;height:100%;border-radius:50%;pointer-events:none";
  disc.querySelector(".front").prepend(el);
  let start = null,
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
    if (t - last >= interval && !document.hidden) {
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
      const pulse = reduce.matches
        ? 0
        : Math.max(0, Math.cos(((t - born) * tau) / cycle));
      paint(c, id, art, x, y, p, pulse);
      if (!reduce.matches) motes(c, id, t);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  const light = () => {};
  if (!reveal) {
    light.press = (e, done) => {
      const rect = disc.getBoundingClientRect();
      x = ((e.clientX - rect.left) * size) / rect.width;
      y = ((e.clientY - rect.top) * size) / rect.height;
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
  }
  return light;
}
