// Fin de transmisión, Tito's last manga: between shots the set loses the
// signal a little more. The picture closes in from the edges behind static,
// like a tube shutting down, but it is only pressure: the frame always
// stops short of every tazo (and so of the aim and its ring, which sit on
// them), of the strip your launcher is thrown from and of the rival's hand,
// and it lies under every control.
//
// view: the table on screen, in canvas units: { W, H, S (one world unit),
// pieces: [[x, y, radius]] }.
import { hiss } from "../../fx/effects.js";
import { boss, FIN, rule } from "./canal.js";

const EDGES = ["--l", "--r", "--t", "--b", "--k"];
// Air left around a tazo and your launcher (px).
const AIR = 12,
  GRIP = 14,
  REACH = 6;
// Where the hands are, as a share of the height: yours and the rival's.
const HAND = 0.742,
  RIVAL = 0.15;
// How far each edge may close, as a share of the screen, at the last shot.
const CLOSE = { side: 0.17, top: 0.2, bottom: 0.12 };
// Shots of a manga, both sides.
const SHOTS = 6;
// The hiss as it drops: its volume, more with each shot, and how long (ms).
const HISS = { from: 0.05, more: 0.08, ms: 380 };
// TV snow: the tile (px) and its greys, over 255.
const SNOW = { size: 96, from: 40, more: 215, rgba: 4, solid: 255 };

export function createFin(feel) {
  let lost = { m: null, k: 0 },
    frame = null,
    snowUrl;
  const tube = () => document.querySelector("#tv");
  const paint = (el) => {
    for (const s in frame) el.style.setProperty("--" + s, frame[s] + "px");
  };
  // Called between shots, with the table at rest.
  function signal(m, view) {
    const el = tube(),
      c = m?.fmt,
      fin = boss(m) && rule(m) === FIN && c.winner == null;
    el.classList.toggle("fin", fin);
    if (!fin) {
      for (const k of EDGES) el.style.removeProperty(k);
      return;
    }
    const { W, H, S } = view,
      t = c.series,
      k = c.duel ? 1 : Math.min(1, (t.shots[0] + t.shots[1] + 1) / SHOTS);
    let l = W,
      r = W,
      top = H;
    for (const [x, y, radius] of view.pieces) {
      const rad = radius + AIR;
      l = Math.min(l, x - rad);
      r = Math.min(r, W - x - rad);
      top = Math.min(top, y - rad);
    }
    const hand = H - (HAND * H + S + GRIP),
      rival = RIVAL * H - S - REACH,
      side = (most, room) => Math.round(Math.max(0, Math.min(most * k, room)));
    el.classList.remove("apuntando");
    frame = {
      l: side(W * CLOSE.side, l),
      r: side(W * CLOSE.side, r),
      t: side(H * CLOSE.top, Math.min(top, rival)),
      b: side(H * CLOSE.bottom, hand),
    };
    paint(el);
    el.style.setProperty("--k", k.toFixed(2));
    // The signal drops with a hiss and a tap only as it happens, between two
    // shots of this match: not when a reload or a new manga paints it.
    if (lost.m === m && k > lost.k) {
      hiss(HISS.from + HISS.more * k, HISS.ms);
      feel("flip");
    }
    lost = { m, k };
  }
  // While you aim, the frame gives way at once to the ring where your shot
  // lands and to the launcher in your hand: they are never under the static.
  // points: [x, y, radius] on screen.
  function clearOf(points, { W, H }) {
    const el = tube();
    if (!frame || !el.classList.contains("fin")) return;
    let moved = false;
    for (const [x, y, r] of points) {
      const fit = {
        l: Math.min(frame.l, x - r),
        r: Math.min(frame.r, W - x - r),
        t: Math.min(frame.t, y - r),
        b: Math.min(frame.b, H - y - r),
      };
      for (const s in fit)
        if (Math.max(0, fit[s]) < frame[s]) {
          frame[s] = Math.max(0, Math.floor(fit[s]));
          moved = true;
        }
    }
    if (!moved) return;
    el.classList.add("apuntando");
    paint(el);
  }
  // Snow for the static, drawn once: grey noise, tiled and jittered by CSS.
  function snow() {
    if (snowUrl) return snowUrl;
    const t = document.createElement("canvas");
    t.width = t.height = SNOW.size;
    const g = t.getContext("2d"),
      img = g.createImageData(SNOW.size, SNOW.size);
    for (let i = 0; i < img.data.length; i += SNOW.rgba) {
      const v = SNOW.from + Math.random() * SNOW.more;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + SNOW.rgba - 1] = SNOW.solid;
    }
    g.putImageData(img, 0, 0);
    return (snowUrl = "url(" + t.toDataURL() + ")");
  }
  return { signal, clearOf, snow };
}
