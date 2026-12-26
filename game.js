import { readyMasks, printFace } from "./materials.js";
import { discs, finishPrint, hideDiscs, warmDiscs } from "./discs.js";
import { fronts, backs, flips, statik, loaded, floors, brands } from "./art.js";
import {
  finish as visualFinish,
  finishes,
  updateLens,
  edge,
} from "./finishes.js";
import { compare } from "./compare.js";
// Static keys only: +100 foil, +1000 per mark, +10000 for take B.
// 1 shield, 2 Profesor's target, 3–4 Mugre's and Pelusa's towers, 5 a
// shield already broken (fase 65).
const mark = (d) =>
  d.shield ? 1 : d.mark ? 2 : d.tower != null ? 3 + d.tower : d.cracked ? 5 : 0;
import {
  editions,
  quests,
  progress,
  settleProgress,
  recordShot,
  bonusPack,
} from "./mastery.js";
import editionSheet from "./editions.webp";
const specialArt = new Image();
specialArt.src = editionSheet;
// Render-only keys. Storage, family and reverse keep the original character.
const printId = (d) => (d.edition == null ? d.id : 80 + d.edition);
const art = (d) => printId(d) + (d.holo ? 100 : 0) + 1000 * mark(d);
const images = new Map();
function artwork(key) {
  if (images.has(key)) return images.get(key);
  const v = document.createElement("canvas");
  v.width = v.height = 384;
  // Fase 72: kept in memory, not on the GPU. These faces are painted once
  // and then read back (WebGL upload, the metal and foil prints, the WebP
  // of each face): from a GPU canvas each read waited on the GPU (seconds
  // per face with a software GPU).
  const c = v.getContext("2d", { willReadFrequently: true }),
    i = key % 100,
    badge = Math.floor(key / 1000) % 10,
    second = key >= 10000;
  c.beginPath();
  c.arc(192, 192, 192, 0, 7);
  c.clip();
  if (i >= 80) {
    // The mastery fronts already include their own circular rim.
    const side = specialArt.naturalWidth / 2,
      x = (i % 2) * side,
      y = i >= 82 ? side : 0;
    c.drawImage(specialArt, x, y, side, side, -3, -3, 390, 390);
  } else if (i >= 12) c.drawImage(fronts[i - 12], 0, 0, 384, 384);
  else if (i >= 3)
    c.drawImage(
      $("#atlas"),
      (i % 3) * 320 + 4,
      Math.floor((i - 3) / 3) * 320 + 4,
      312,
      312,
      0,
      0,
      384,
      384,
    );
  else c.drawImage(img, i * 400 + 5, 5, 390, 390, 0, 0, 384, 384);
  if (second) c.drawImage(flips[i - PACKED], 0, 0, 384, 384);
  if (badge) stamp(c, badge);
  images.set(key, v);
  return v;
}
// Canal 99 marks, readable from above at a glance.
function stamp(c, badge) {
  c.save();
  if (badge === 1 || badge === 5) armor(c, badge === 5);
  else {
    const color = ["#e2552b", "#6bd34d", "#ff7ad9"][badge - 2];
    c.lineWidth = 26;
    c.strokeStyle = color;
    c.beginPath();
    c.arc(192, 192, 178, 0, 7);
    c.stroke();
    c.fillStyle = color;
    c.strokeStyle = "#16130f";
    c.lineWidth = 8;
    c.beginPath();
    if (badge === 2) {
      // The professor's target: a crosshair.
      c.arc(192, 192, 46, 0, 7);
      c.moveTo(192, 110);
      c.lineTo(192, 274);
      c.moveTo(110, 192);
      c.lineTo(274, 192);
      c.lineWidth = 14;
      c.strokeStyle = color;
      c.stroke();
    } else if (badge === 3) {
      // Mugre: a triangle on top.
      c.moveTo(192, 8);
      c.lineTo(232, 70);
      c.lineTo(152, 70);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      // Pelusa: a dot on top.
      c.arc(192, 44, 34, 0, 7);
      c.fill();
      c.stroke();
    }
  }
  c.restore();
}
// Capitán Mandíbula's armour (fase 65). Intact: a bright steel band with
// rivets and a shield on top, over art left crisp (it used to be washed out
// under a white glaze). Broken: the band in pieces, dark, cracked through.
function armor(c, broken) {
  const steel = c.createLinearGradient(0, 0, 384, 384);
  (broken
    ? ["#6e7781", "#3b4148", "#5d646c", "#2b3036"]
    : ["#ffffff", "#9fb2c4", "#eef4f9", "#7b8ea1"]
  ).forEach((v, i) => steel.addColorStop(i / 3, v));
  c.lineWidth = 40;
  c.strokeStyle = "#16130f";
  c.beginPath();
  c.arc(192, 192, 170, 0, 7);
  c.stroke();
  c.lineWidth = 30;
  c.strokeStyle = steel;
  if (broken) {
    // Four shards with gaps, and the gaps charred.
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.arc(192, 192, 170, k * 1.571 + 0.32, k * 1.571 + 1.36);
      c.stroke();
    }
  } else {
    c.beginPath();
    c.arc(192, 192, 170, 0, 7);
    c.stroke();
  }
  // Rivets around the band.
  c.fillStyle = broken ? "#2b3036" : "#f6f9fc";
  c.strokeStyle = "#16130f";
  c.lineWidth = 3;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + 0.26;
    if (broken && k % 3 === 2) continue;
    c.beginPath();
    c.arc(192 + Math.cos(a) * 170, 192 + Math.sin(a) * 170, 7, 0, 7);
    c.fill();
    c.stroke();
  }
  // The shield on top: whole, or split by a jagged crack.
  c.save();
  c.translate(192, 46);
  c.beginPath();
  c.moveTo(-34, -30);
  c.lineTo(34, -30);
  c.lineTo(30, 10);
  c.quadraticCurveTo(18, 32, 0, 42);
  c.quadraticCurveTo(-18, 32, -30, 10);
  c.closePath();
  c.fillStyle = broken ? "#4b5259" : "#cfe0ee";
  c.fill();
  c.lineWidth = 7;
  c.stroke();
  if (broken) {
    c.strokeStyle = "#ff6a2b";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-6, -30);
    c.lineTo(6, -10);
    c.lineTo(-8, 6);
    c.lineTo(5, 24);
    c.lineTo(-2, 42);
    c.stroke();
  } else {
    c.fillStyle = "#16130f";
    c.fillRect(-4, -20, 8, 44);
    c.fillRect(-22, -4, 44, 8);
  }
  c.restore();
  if (broken) {
    // Cracks running in from the band.
    c.strokeStyle = "#16130fcc";
    c.lineWidth = 5;
    c.beginPath();
    for (const [a, l] of [
      [0.32, 70],
      [1.9, 56],
      [3.46, 64],
      [5.03, 50],
    ]) {
      const x = 192 + Math.cos(a) * 155,
        y = 192 + Math.sin(a) * 155;
      c.moveTo(x, y);
      c.lineTo(
        x - Math.cos(a - 0.3) * l * 0.5,
        y - Math.sin(a - 0.3) * l * 0.5,
      );
      c.lineTo(x - Math.cos(a + 0.2) * l, y - Math.sin(a + 0.2) * l);
    }
    c.stroke();
  }
}
function reverse(key) {
  return key >= 10000
    ? statik
    : backs[family(editions[(key % 100) - 80]?.id ?? key % 100)];
}
import {
  impact,
  cue,
  sound,
  unlock,
  setSound,
  applause,
  rehearse,
  hiss,
  sting,
} from "./effects.js";
import { tema } from "./cortinillas.js";
import { createHaptics } from "./haptics.js";
import { webDriver } from "./haptic-drivers.js";
import {
  levels,
  preferences,
  contactCue,
  captureCue,
  lensState,
  resultCue,
  girlCue,
} from "./haptic-patterns.js";
const haptics = createHaptics(webDriver(navigator));
function feel(event, options) {
  return !quiet && !document.hidden && haptics.play(event, options);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) haptics.stop();
});
window.addEventListener("pagehide", () => haptics.stop());
let sinceImpact = Infinity,
  freeze = 0,
  kick = 0,
  nextSound = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let quiet = false,
  discharged = 0,
  hurry = false,
  rivalGo = null,
  lastHit = null,
  lastLever = null,
  lastStruck = null,
  slow = 0,
  landedHaptic = false;
function feedback(event, impulse, k, at) {
  let power = null;
  // The launcher's first contact, even while replaying a shot after a reload.
  if (event === "strike" && match?.canal)
    tv.struck(match, game.pieces.indexOf(at));
  if (event === "hit" && match?.canal) {
    tv.touch(match);
    // Cereales Dinamita goes off on the first piece it meets.
    if (fuse) {
      fuse = null;
      sponsorMark("boom", at);
      sound(cue("hit", 2), 0.9, 0.5);
      power = "dynamite";
    }
    const blast = tv.blast(match);
    if (blast) {
      power = "blast";
      // Gallo's charge lets go where everyone can see it (fase 65).
      discharged = match.canal.armed;
      sponsorMark("zap", at);
      if (!quiet) sound(cue("hit", 2), 0.8, 0.7);
      match.canal.armed = 0;
      for (const b of game.pieces) {
        const p = b.translation(),
          dx = p.x - at.x,
          dz = p.z - at.z,
          d = Math.hypot(dx, dz);
        if (d > blast.r) continue;
        const f = (blast.s * (1 - d / blast.r)) / Math.max(d, 0.3);
        b.applyImpulse({ x: dx * f, y: blast.s * 0.5, z: dz * f }, true);
      }
    }
  }
  if (quiet) return;
  if (event === "hit") {
    if (match?.canal?.broke != null) power = "shield";
  }
  // Rapier calls this at 240 Hz. Only one incidental landing per shot,
  // never the resting contact stream; the service also arbitrates pulses.
  if (event !== "fall" || (!landedHaptic && !hurry)) {
    const cue = contactCue(event, impulse, k, !!lastHit);
    if (cue) {
      if (event === "fall") landedHaptic = true;
      feel(power ?? cue.event, { strength: power ? 1 : cue.strength });
    }
  }
  if (event === "strike") {
    lastLever = k;
    lastStruck = at;
    return;
  }
  if (event === "hit") {
    lastHit = at;
    const deciding =
      match &&
      !match.canal &&
      match.table.length === 1 &&
      Math.abs(match.won[0].length - match.won[1].length) <= 1;
    if (!reduce.matches) slow = deciding ? 0.42 : 0.22;
  }
  const strength = Math.min(1, impulse / 65);
  if (["fall", "roll", "slide"].includes(event)) {
    if (performance.now() > nextSound) {
      sound(cue(event, k), Math.min(0.42, strength * 1.4));
      nextSound = performance.now() + 175;
    }
    return;
  }
  const hit = event === "hit",
    foil = hit && shooter()?.holo;
  if (hit) impact(k, foil, strength);
  const rate = (k === 1 ? 0.8 : 1) * (hit ? 0.94 + Math.random() * 0.12 : 1);
  sound(cue(event, k), 0.25 + 0.65 * strength, rate);
  if (!reduce.matches && event === "hit") {
    sinceImpact = 0;
    // The hit has to read on screen too: iPhone has no vibration.
    freeze = 0.035 + 0.03 * strength;
    kick = (3 + 8 * strength) * (k === 1 ? 1.2 : k === 2 ? 0.8 : 1);
    dust(at, strength, k, foil);
  }
}
// Chalk dust where the shot lands: screen-space particles, gone in half a second.
let puffs = [];
function dust(at, strength, kind, foil) {
  const now = performance.now(),
    n = Math.round(8 + (kind === 1 ? 20 : 12) * strength);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
    puffs.push({
      color: foil
        ? ["#95fff1", "#ffc0fc", "#fff799"][i % 3]
        : kind === 2
          ? "#c6e5ff"
          : "#fff8e4",
      at,
      t: now,
      a,
      v: 0.6 + Math.random() * (0.8 + 1.6 * strength),
      r: 2.5 + Math.random() * 3.5,
    });
  }
}
// "+1" and a ring over every tazo you flip, a rising clink for each.
let pops = [];
function celebrate(points, sweep = false) {
  if (!points.length || quiet) return;
  if (points.length >= 3) sound(sweep ? 1 : 0, 0.52, sweep ? 0.74 : 1.15);
  const now = performance.now();
  points.forEach(([x, y], j) => {
    pops.push({ x, y, sweep, multi: points.length >= 3, t: now + j * 180 });
    setTimeout(() => sound(4, 0.35, 1.5 + 0.18 * Math.min(j, 5)), j * 180);
  });
  animate(now + 180 * points.length + 900);
}
// Canal 99 sponsors going off (fase 64), short and over the table: a fuse
// trailing Dinamita's throw and its blast, Rayos X's gold ring where the
// shot lands exactly, Pegatodo's gum on the tazo it holds.
let fuse = null,
  marks = [];
// Fase 65 adds Gallo's charge letting go (zap) and Rocco's bank (bank).
const LIFE = { boom: 750, gold: 1100, gum: 1300, zap: 900, bank: 900 };
function sponsorMark(kind, at) {
  if (quiet) return;
  const now = performance.now();
  marks.push({ kind, at, t: now });
  animate(now + LIFE[kind]);
}
function exact(o) {
  sponsorMark("gold", { x: o.x, y: 0, z: o.z });
  sound(4, 0.45, 2.4);
}
function sponsorFx() {
  const now = performance.now();
  if (fuse && shot?.isEnabled()) {
    fuse.push(project(shot.translation()));
    if (fuse.length > 16) fuse.shift();
  }
  if (fuse && !reduce.matches)
    fuse.forEach(([x, y], i) => {
      const k = (i + 1) / fuse.length;
      c.globalAlpha = 0.8 * k;
      c.fillStyle = k > 0.7 ? "#ffe066" : "#ff7a1a";
      c.beginPath();
      c.arc(x, y, S * (0.12 + 0.3 * k), 0, 7);
      c.fill();
    });
  marks = marks.filter((m) => now - m.t < LIFE[m.kind]);
  for (const m of marks) {
    const k = (now - m.t) / LIFE[m.kind],
      [x, y] = project(m.at),
      label = {
        boom: "¡BOOM!",
        gold: "EXACTO",
        gum: "¡PEGADO!",
        zap: "¡DESCARGA!",
        bank: "¡REBOTE!",
      }[m.kind];
    c.save();
    if (m.kind === "boom") {
      for (const [col, f] of [
        ["#ff3b1f", 1],
        ["#ffb000", 0.65],
      ]) {
        c.globalAlpha = 1 - k;
        c.strokeStyle = col;
        c.lineWidth = 7 * (1 - k);
        c.beginPath();
        c.ellipse(
          x,
          y,
          S * (0.6 + 2.6 * k * f),
          S * (0.5 + 2 * k * f),
          0,
          0,
          7,
        );
        c.stroke();
      }
    } else if (m.kind === "gold") {
      c.globalAlpha = Math.min(1, 2.5 * (1 - k));
      c.strokeStyle = "#ffc400";
      c.shadowColor = "#ffe680";
      c.shadowBlur = 12;
      for (const f of [1, 1.35]) {
        c.lineWidth = 3.5;
        c.beginPath();
        c.ellipse(x, y, S * 0.55 * f, S * 0.44 * f, 0, 0, 7);
        c.stroke();
      }
    } else if (m.kind === "zap") {
      // Gallo's charge: a jagged gold ring bursting out from the hit.
      c.globalAlpha = 1 - k;
      c.strokeStyle = "#ffe14d";
      c.shadowColor = "#fff3a0";
      c.shadowBlur = 10;
      c.lineWidth = 4;
      const r = S * (0.6 + 2.4 * k);
      c.beginPath();
      for (let i = 0; i <= 18; i++) {
        const a = (i / 18) * Math.PI * 2,
          f = i % 2 ? 0.82 : 1;
        c[i ? "lineTo" : "moveTo"](
          x + Math.cos(a) * r * f,
          y + Math.sin(a) * r * f * 0.8,
        );
      }
      c.stroke();
    } else if (m.kind === "bank") {
      // Rocco: a spark where the launcher met the wall.
      c.globalAlpha = 1 - k;
      c.strokeStyle = "#ff8a2b";
      c.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2,
          l = S * (0.3 + 0.8 * k);
        c.beginPath();
        c.moveTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.4);
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        c.stroke();
      }
    } else {
      // Gum: a pink blob with strands stretching off it.
      c.globalAlpha = Math.min(1, 3 * (1 - k));
      c.fillStyle = "#ff6fb5";
      c.strokeStyle = "#ff6fb5";
      c.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 7 + 0.4,
          l = S * (0.5 + 0.5 * Math.sin(k * 3 + i));
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.7);
        c.stroke();
      }
      c.beginPath();
      c.ellipse(x, y, S * 0.42, S * 0.32, 0, 0, 7);
      c.fill();
    }
    c.globalAlpha = Math.min(1, 3 * (1 - k));
    c.font = Math.round(S * 0.5) + "px Anton, sans-serif";
    c.textAlign = "center";
    c.lineWidth = 5;
    c.shadowBlur = 0;
    c.strokeStyle = "#17211e";
    let ty = y - S * (0.9 + 0.8 * Math.min(1, k * 2));
    // Fase 67: Rocco's wall is at the top of the picture, and «¡REBOTE!»
    // rose over the scoreboard: past the header it reads under the spark.
    if (ty - S * 0.5 < roof()) ty = y + S * (1.1 + 0.4 * Math.min(1, k * 2));
    c.strokeText(label, x, ty);
    c.fillStyle = {
      boom: "#ff7a1a",
      gold: "#ffc400",
      gum: "#ff8fc6",
      zap: "#ffe14d",
      bank: "#ff8a2b",
    }[m.kind];
    c.fillText(label, x, ty);
    c.restore();
  }
  c.globalAlpha = 1;
}
let until = 0;
function animate(t) {
  const running = until > performance.now();
  until = Math.max(until, t);
  if (running) return;
  const tick = () => {
    render();
    if (performance.now() < until && !shot) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function effects() {
  const now = performance.now();
  puffs = puffs.filter((p) => now - p.t < 520);
  for (const p of puffs) {
    const k = (now - p.t) / 520,
      [x, y] = project(p.at),
      d = S * p.v * (1 - (1 - k) ** 3);
    c.globalAlpha = 0.75 * (1 - k);
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(
      x + Math.cos(p.a) * d,
      y + Math.sin(p.a) * d * 0.7,
      p.r * (1 + k),
      0,
      7,
    );
    c.fill();
  }
  pops = pops.filter((p) => now - p.t < 900);
  for (const p of pops) {
    const k = (now - p.t) / 900;
    if (k < 0) continue;
    c.globalAlpha = 1 - k;
    c.strokeStyle = p.sweep ? "#fff9bf" : "#ffd34d";
    c.lineWidth = (p.sweep ? 9 : p.multi ? 6 : 4) * (1 - k);
    c.beginPath();
    c.ellipse(p.x, p.y, S * (0.9 + 1.4 * k), S * (0.7 + 1.1 * k), 0, 0, 7);
    c.stroke();
    c.globalAlpha = Math.min(1, (1 - k) * 2.5);
    c.font = Math.round(S * 0.62) + "px Anton, sans-serif";
    c.textAlign = "center";
    c.lineWidth = 5;
    c.strokeStyle = "#17211e";
    const y = p.y - S * (0.8 + 2.6 * Math.min(1, k * 1.6));
    c.strokeText("+1", p.x, y);
    c.fillStyle = "#ffd34d";
    c.fillText("+1", p.x, y);
  }
  c.globalAlpha = 1;
}
import { follow, turn, rotateFace, CY } from "./camera.js";
let yaw = 0,
  orbit = null;
import { still } from "./flight.js";
import { pour, spot } from "./pack.js";
let held;
import {
  lab,
  ready,
  dt,
  types,
  normal,
  TILT,
  FORCE,
  RING,
  WALL,
} from "./physics.js";
import {
  offer as installable,
  prompt as installPrompt,
  onChange as onInstall,
} from "./install.js";
const $ = (s) => document.querySelector(s),
  cv = $("canvas"),
  table = cv.getContext("2d"),
  // Fase 72: what goes over the tazos (chalk, aim, effects) has its own
  // canvas above the WebGL layer (discs.js). `c` is the canvas being drawn:
  // the table until the tazos are down, then this one.
  over = document.createElement("canvas"),
  overlay = over.getContext("2d"),
  img = $("img"),
  buttons = [...document.querySelectorAll("footer button")];
over.className = "over";
over.setAttribute("aria-hidden", "true");
cv.after(over);
let c = table,
  W,
  H,
  S,
  X,
  Z,
  game,
  shot,
  shotArt = 0,
  kind = 0,
  count = 0,
  elapsed = 0,
  texture,
  drag = null,
  target = null;
function resize() {
  W = cv.clientWidth;
  H = cv.clientHeight;
  const d = Math.min(2, devicePixelRatio);
  for (const [layer, g] of [
    [cv, table],
    [over, overlay],
  ]) {
    layer.width = W * d;
    layer.height = H * d;
    g.scale(d, d);
  }
  texture = concrete(W, H);
  // Tito's studio washes (CSS) reach 90% of the table's width.
  $("#tv").style.setProperty("--lavado", Math.round(W * 0.9) + "px");
}
// Banqueta: worn concrete, gum stains and hairline cracks, drawn once per size.
// Illustrated sidewalk: flat tone, halftone shading, inked cracks.
function concrete(W, H) {
  const t = document.createElement("canvas");
  t.width = W;
  t.height = H;
  const g = t.getContext("2d"),
    cx = W * 0.45,
    cy = H * 0.4;
  g.fillStyle = "#6f695e";
  g.fillRect(0, 0, W, H);
  // Halftone: dots grow toward the edges instead of a soft gradient.
  const step = 8;
  g.fillStyle = "#2b2721";
  for (let y = 0; y < H + step; y += step)
    for (let x = (y / step) % 2 ? step / 2 : 0; x < W + step; x += step) {
      const d = Math.hypot((x - cx) / W, (y - cy) / H),
        r = Math.max(0, (d - 0.28) * 7.5);
      if (r < 0.35) continue;
      g.beginPath();
      g.arc(x, y, Math.min(step * 0.62, r), 0, 7);
      g.fill();
    }
  // A few light speckles keep it from reading as plastic.
  g.fillStyle = "#8a8376";
  for (let i = 0; i < (W * H) / 900; i++) {
    g.beginPath();
    g.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 1.4, 0, 7);
    g.fill();
  }
  // Long inked hairline cracks.
  g.strokeStyle = "#1d1a1699";
  g.lineCap = g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    let x = Math.random() * W,
      y = Math.random() * H,
      dir = Math.random() * Math.PI * 2;
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < 22; j++) {
      dir += (Math.random() - 0.5) * 0.9;
      g.lineTo((x += Math.cos(dir) * 14), (y += Math.sin(dir) * 9));
    }
    g.stroke();
  }
  return t;
}
// Slab joints live in the world, so they turn and slide with the view.
function joints() {
  c.save();
  for (const [color, dy] of [
    ["#1d1a16b0", 0],
    ["#8a8376", 2.5],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = dy ? 1.5 : 3;
    c.beginPath();
    for (let k = -4; k <= 4; k++) {
      const v = k * 13 + 6.5;
      for (const [p, q] of [
        [
          { x: v, y: 0, z: -60 },
          { x: v, y: 0, z: 60 },
        ],
        [
          { x: -60, y: 0, z: v },
          { x: 60, y: 0, z: v },
        ],
      ]) {
        const [x1, y1] = project(p),
          [x2, y2] = project(q);
        c.moveTo(x1, y1 + dy);
        c.lineTo(x2, y2 + dy);
      }
    }
    c.stroke();
  }
  c.restore();
}
// Hand-drawn chalk: two slightly different passes that never quite close.
const wobble = Array.from({ length: 2 }, () =>
  [0, 1, 2, 3].map(() => Math.random() * 7),
);
// Rocco's two walls (fase 65): real slabs, not a chalk line, and the one at
// the far side of the screen says it is the one to bank off. Whichever wall
// the camera puts at the back is that one.
function walls() {
  const sides = [-WALL, WALL]
    .map((z) => ({
      z,
      foot: [-3.4, 3.4].map((x) => project({ x, y: 0, z })),
      top: [-3.4, 3.4].map((x) => project({ x, y: 1.2, z })),
    }))
    .sort((a, b) => a.foot[0][1] + a.foot[1][1] - b.foot[0][1] - b.foot[1][1]);
  sides.forEach(({ foot, top }, n) => {
    const far = n === 0;
    c.save();
    c.globalAlpha = far ? 1 : 0.55;
    c.beginPath();
    c.moveTo(...foot[0]);
    c.lineTo(...foot[1]);
    c.lineTo(...top[1]);
    c.lineTo(...top[0]);
    c.closePath();
    c.fillStyle = "#7a6f60";
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = "#16130f";
    c.stroke();
    // Yellow-and-black hazard tape along the top.
    c.lineWidth = 7;
    c.strokeStyle = "#ffd34d";
    c.beginPath();
    c.moveTo(...top[0]);
    c.lineTo(...top[1]);
    c.stroke();
    c.setLineDash([10, 10]);
    c.strokeStyle = "#16130f";
    c.stroke();
    c.restore();
    if (!far) return;
    // The label sits on the face of the wall, clear of the nav above it.
    // Fase 68: on short phones the wall sits behind the nav row (the lower
    // third, the sponsor): the label then reads just under that row.
    const x = (foot[0][0] + foot[1][0]) / 2,
      y = Math.max(
        (top[0][1] + top[1][1] + foot[0][1] + foot[1][1]) / 4 + 6,
        roof() + 20,
      );
    c.save();
    c.font = "15px Anton, sans-serif";
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = "#16130f";
    c.strokeText("REBOTA AQUÍ: VALE DOBLE", x, y);
    c.fillStyle = "#ffd34d";
    c.fillText("REBOTA AQUÍ: VALE DOBLE", x, y);
    c.restore();
  });
}
function circle() {
  c.save();
  if (match?.canal && tv.walled(match)) walls();
  c.lineCap = "round";
  wobble.forEach(([p, q, gap, start], pass) => {
    c.strokeStyle = pass ? "#f6f1e250" : "#f6f1e2a8";
    c.lineWidth = pass ? 1.6 : 3;
    c.beginPath();
    for (let i = 0; i <= 118; i++) {
      const a = start + (i / 120) * Math.PI * 2,
        r =
          RING +
          0.07 * Math.sin(a * 3 + p) +
          0.035 * Math.sin(a * 8 + q) +
          pass * 0.07,
        [x, y] = project({ x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r });
      const skip = Math.sin(a * 5 + gap) > 0.93;
      c[i && !skip ? "lineTo" : "moveTo"](x, y);
    }
    c.stroke();
  });
  c.restore();
}
function fit() {
  X = Z = 0;
  S = Math.min(W * 0.16, H * 0.075);
  if (!game.pieces.length) return;
  const pts = game.pieces.map((b) => turn(b.translation(), yaw));
  const xs = pts.map((q) => q.x),
    zs = pts.map((q) => q.z);
  X = (Math.min(...xs) + Math.max(...xs)) / 2;
  Z = (Math.min(...zs) + Math.max(...zs)) / 2;
  S = Math.min(
    S,
    (W * 0.94) / (Math.max(...xs) - Math.min(...xs) + 2.9),
    (H * 0.44) / (Math.max(...zs) - Math.min(...zs) + 2.9),
  );
}
function project(point) {
  const q = turn(point, yaw);
  return [W / 2 + (q.x - X) * S, H * CY + ((q.z - Z) * 0.8 - q.y * 0.6) * S];
}
const fallbackPrints = new Map();
function printed(key, style) {
  if (style < 2) return artwork(key);
  const cacheKey = key * 4 + style;
  if (!fallbackPrints.has(cacheKey))
    fallbackPrints.set(cacheKey, printFace(artwork(key), key % 100, style));
  return fallbackPrints.get(cacheKey);
}
function draw(x, y, r, i, b, slide = 0) {
  const {
    x: a,
    y: h,
    z: j,
    w: k,
  } = (b?.translation ? rotateFace(b.rotation(), yaw) : b?.rotation()) || {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  const style = visualFinish(i, b.kind),
    material = finishes[style];
  const A = 1 - 2 * (h * h + j * j),
    B = 1.6 * (a * j - h * k) - 1.2 * (a * h + j * k),
    C = 2 * (a * j + h * k),
    D = 0.8 * (1 - 2 * (a * a + h * h)) - 1.2 * (h * j - a * k);
  c.save();
  c.translate(x, y);
  for (let n = 5; n >= 0; n--) {
    c.save();
    c.translate(0, n * r * 0.023);
    c.transform(A, B, C, D, 0, 0);
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fillStyle = n > 0 ? edge(i, material.side) : "#fff2cd";
    c.fill();
    if (!n) {
      c.clip();
      const front = A * D - B * C > 0,
        image = front ? artwork : reverse;
      if (!front) c.scale(1, -1);
      c.drawImage(front ? printed(i, style) : image(i), -r, -r, 2 * r, 2 * r);
      if (slide) {
        c.save();
        if (r < 48) c.globalAlpha = slide;
        else {
          c.beginPath();
          for (let n = 0; n < 24; n++)
            c.rect(-r + (n * r) / 12, -r, (slide * r) / 12, 2 * r);
          c.clip();
        }
        c.drawImage(image(i + 10000), -r, -r, 2 * r, 2 * r);
        c.restore();
      }
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.strokeStyle = front ? material.rim : finishes[0].rim;
      c.lineWidth = r * 2 * (front ? material.width : finishes[0].width);
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}
// Both axes, alternating, so it reads as a jolt and not a slide.
function shake(now) {
  jolt(
    kick > 0.2
      ? "translate(" +
          (Math.sin(now / 17) * kick * 0.6).toFixed(1) +
          "px," +
          (Math.cos(now / 23) * kick).toFixed(1) +
          "px)"
      : "",
  );
}
// Every layer of the table moves together.
function jolt(transform) {
  for (const el of document.querySelectorAll("main > canvas"))
    el.style.transform = transform;
}
// Canal 99 floors: one tile is TILE world units, its centre on the pile, and
// it turns and slides with the view like the slab joints do.
const TILE = 10,
  patterns = {};
// Fase 72: the pattern is made from a canvas copy of the floor, painted once.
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
function stage(ep) {
  const img = floors[ep];
  if (!img?.complete || !img.naturalWidth) return false;
  const p = (patterns[ep] ??= c.createPattern(tile(img), "repeat")),
    cos = Math.cos(yaw) * S,
    sin = Math.sin(yaw) * S;
  p.setTransform(
    new DOMMatrix([
      cos,
      -0.8 * sin,
      sin,
      0.8 * cos,
      W / 2 - S * X,
      H * CY - 0.8 * S * Z,
    ])
      .translate(-TILE / 2, -TILE / 2)
      .scale(TILE / img.naturalWidth),
  );
  c.fillStyle = p;
  c.fillRect(0, 0, W, H);
  // Toned down and darker at the edges, so the tazos stay the loudest thing.
  const v = c.createRadialGradient(
    W / 2,
    H * CY,
    0,
    W / 2,
    H * CY,
    Math.hypot(W, H) * 0.6,
  );
  v.addColorStop(0, "#0d181833");
  v.addColorStop(1, "#0d1818b0");
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
  if (ep === "tito") studio();
  return true;
}
// Fase 69: El Show de Tito is a studio set, not a floor: a warm key light on
// the pile and two colour washes from the rigs at the top corners, painted
// with the floor (the moving beams are CSS, over the set, in #tv).
// Fase 72: it painted three full-screen gradients in "screen" mode on every
// frame (that mode reads the whole canvas back each time): on a throw it
// doubled the frame time of Tito's show (78 -> 39 ms with the CPU at 4x
// without it). The two washes never move on screen, so they are CSS now,
// painted once (`#tv.tito` in index.html); only the key light follows the
// pile, added ("lighter" blends without a read back) over its own square.
function studio() {
  const [x, y] = project({ x: 0, y: 0, z: 0 }),
    r = RING * S * 1.15,
    g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "#fff1c43a");
  g.addColorStop(1, "#fff1c400");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
// Fase 72: a soft gradient ellipse, not shadowBlur. Each blurred shadow was a
// Gaussian pass of the GPU per tazo and per frame (pancho's throw 61 -> 38 ms
// with the CPU at 4x without them). The fade is as wide as the blur was.
function shade(x, y, rx, blur) {
  // shadowBlur counted device pixels and spread about twice its sigma.
  const soft = blur / (cv.width / W),
    inner = Math.max(0, rx - soft / 2),
    outer = rx + soft;
  c.save();
  c.translate(x, y);
  c.scale(1, 0.8);
  const g = c.createRadialGradient(0, 0, inner, 0, 0, outer);
  g.addColorStop(0, "#00000055");
  g.addColorStop(1, "#00000000");
  c.fillStyle = g;
  c.fillRect(-outer, -outer, 2 * outer, 2 * outer);
  c.restore();
}
let settleFrame;
function render() {
  cancelAnimationFrame(settleFrame);
  c = table;
  c.clearRect(0, 0, W, H);
  overlay.clearRect(0, 0, W, H);
  if (!(match?.canal && stage(match.canal.ep))) {
    c.drawImage(texture, 0, 0);
    joints();
  }
  circle();
  let list = game.pieces.map((b, i) => ({
    b,
    i: match ? art((shown ?? match.table)[i]) : (i + 2) % 3,
    r: types[b.kind][0],
  }));
  // Fase 72: the shot keeps the face it was thrown with, whatever the turn
  // says by the time it is drawn (as the held tazo below).
  if (shot?.isEnabled())
    list.push({ b: shot, i: shotArt, r: types[shot.kind][0], hand: true });
  // The lifted rival tazo stays in view until its throw comes on screen.
  if (ghost && shot && project(shot.translation())[1] < -types[kind][0] * S)
    list.push(ghost);
  else ghost = null;
  for (let { b, r } of list) {
    let q = b.translation();
    let [x, y] = project({ ...q, y: 0 });
    shade(
      x + S * (0.06 + q.y * 0.09),
      y + S * (0.07 + q.y * 0.04),
      S * r,
      Math.min(40, 4 + q.y * 10),
    );
  }
  const depth = (b) => {
    const q = turn(b.translation(), yaw);
    return 0.8 * q.y + 0.6 * q.z;
  };
  list.sort((a, b) => depth(a.b) - depth(b.b));
  if (!shot) {
    const a = target?.angle || 0,
      h = drag ? hand.tilt / 2 : 0;
    // The rival holds its tazo on the far side, across the circle.
    let pos = turn(
      cpuTurn()
        ? // Low and past the far edge of the circle: never over the tower.
          {
            x: X,
            y: 6,
            z: Z + (3.6 - ((CY - 0.15) * H) / S) / 0.8,
          }
        : {
            x: X + (origin() - W / 2) / S,
            y: 12,
            z: Z + (((0.742 - CY) * H) / S + 7.2) / 0.8,
          },
      -yaw,
    );
    // Winding up: the rival's tazo rises and pulls back to where it throws.
    if (windup) pos = windup(performance.now());
    // Fase 72: face and material come from the same tazo, the one about to
    // be thrown. The body used the global `kind`, which only catches up in
    // turnReady(): between a manga that closes and the next one, your tazo
    // was drawn on Tito's metal body (and his on your plastic one).
    const thrower = shooter();
    if (!held || held.kind !== thrower.k) {
      if (held) game.w.removeRigidBody(held);
      held = game.hold(thrower.k, pos);
    }
    held.setTranslation(pos, true);
    held.setRotation(
      rotateFace(
        {
          x: -Math.cos(a) * Math.sin(h),
          y: 0,
          z: -Math.sin(a) * Math.sin(h),
          w: Math.cos(h),
        },
        -yaw,
      ),
      true,
    );
    list.push({ b: held, r: types[thrower.k][0], i: art(thrower), hand: true });
  }
  if (updateLens(list) && !shot) settleFrame = requestAnimationFrame(render);
  if (discs(c, list, W, H, S, X, Z, yaw, artwork, reverse)) c = overlay;
  else {
    hideDiscs();
    for (let { b, r, i, slide } of list)
      draw(...project(b.translation()), r * S, i, b, slide);
  }
  if (lastHit) chalk(project(lastHit));
  marked();
  target_();
  effects();
  sponsorFx();
  if (drag && hand) gauge();
  if (target) guide();
  c = table;
}
// Profesor Desastre (fase 65): the marked tazo carries a green pin over the
// pile, so it reads even half covered, with the turns left before it copies.
function marked() {
  if (!match?.canal || match.canal.ep !== "profesor" || shot) return;
  // Fase 67: after the third copy there is nothing left to wait for.
  if (!tv.copying(match)) return;
  const i = (shown ?? match.table).findIndex((d) => d.mark),
    b = game.pieces[i];
  if (!b) return;
  const p = b.translation(),
    [x, y] = project(p),
    top = y - S * 1.55,
    left = tv.roundIn(match);
  c.save();
  c.strokeStyle = "#16130f";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x, y - S * 0.2);
  c.lineTo(x, top + 13);
  c.stroke();
  c.fillStyle = "#e2552b";
  c.lineWidth = 3.5;
  c.beginPath();
  c.arc(x, top, 13, 0, 7);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(x, top, 5, 0, 7);
  c.moveTo(x, top - 13);
  c.lineTo(x, top + 13);
  c.moveTo(x - 13, top);
  c.lineTo(x + 13, top);
  c.stroke();
  const label = "COPIA EN " + left + (left > 1 ? " TURNOS" : " TURNO");
  c.font = "14px Anton, sans-serif";
  c.textAlign = "center";
  c.lineWidth = 4;
  c.strokeText(label, x, top - 19);
  c.fillStyle = "#ff7a45";
  c.fillText(label, x, top - 19);
  const w = c.measureText(label).width;
  c.restore();
  unblock(x - w / 2 - 4, x + w / 2 + 4, top - 37, top + 15);
}
// The lowest edge of the HUD (header and nav) in canvas units.
const roof = () =>
  $("nav").getBoundingClientRect().bottom - cv.getBoundingClientRect().top;
// Fase 67: the host's bubble never covers the pin and its countdown. If they
// meet, the bubble goes above the label; with the nav in the way, it narrows
// to the left of it, and only as a last resort under the pin. Canvas units
// are CSS pixels.
function unblock(l, r, t, b) {
  const el = $("#say");
  if (el.hidden) return;
  // Fase 68: on the air the line is a lower third with a fixed place; if
  // the pin ever reaches it, it narrows to the left of the label, or steps
  // off the air early, but never moves.
  if (match?.canal) {
    fitSay();
    const s = el.getBoundingClientRect(),
      o = cv.getBoundingClientRect();
    [l, r, t, b] = [l + o.left, r + o.left, t + o.top, b + o.top];
    if (s.right < l || s.left > r || s.bottom < t || s.top > b) return;
    const room = l - s.left - 8;
    if (room >= 120) el.style.maxWidth = room + "px";
    else el.hidden = true;
    return;
  }
  el.style.top = el.style.maxWidth = "";
  const s = el.getBoundingClientRect(),
    o = cv.getBoundingClientRect();
  [l, r, t, b] = [l + o.left, r + o.left, t + o.top, b + o.top];
  if (s.right < l || s.left > r || s.bottom < t || s.top > b) return;
  const up = t - s.height - 6,
    room = l - s.left - 8,
    base = $("main").getBoundingClientRect().top;
  if (up >= roof() + o.top + 4) el.style.top = up - base + "px";
  else if (room >= 110) el.style.maxWidth = room + "px";
  else el.style.top = b + 6 - base + "px";
}
// Canal 99 (fase 63): whose turn it is never shares a line with what a
// power, a sponsor or Tito says; it sits where the corner logo was.
function turno() {
  const el = $("#turno"),
    c = match?.canal;
  el.hidden = !c;
  if (!c) return;
  // Fase 67: while a new pile or manga is coming (`airing`) no one may throw,
  // so the sign does not say «Tu turno» yet: on Tito it did, under the
  // «¡Manga para ti!» card, and the throw was ignored without a word. While
  // Vicky offers to repeat, the sign is hers, not the next girl's.
  const mine = !match.turn && !airing && !offering;
  el.classList.toggle("mine", mine && c.winner == null);
  el.textContent =
    c.winner != null
      ? "Fin del programa"
      : offering
        ? "Vicky: ¿repites?"
        : airing
          ? c.duel
            ? "Desempate"
            : c.tito
              ? "Manga " + (c.tito.manga + 1)
              : "Mesa nueva"
          : c.duel
            ? // Short, so the header still fits at 390 px (fase 65).
              "Desempate · " + (!match.turn ? "tú" : "rival")
            : mine
              ? "Tu turno"
              : // Fase 68: the rival is named once, in the score, where
                // their side lights up on their turn.
                "Su turno";
}
// Small, fixed artwork for the HUD. Keep names and counts as real text.
const bolt = `<svg class="ink-icon bolt" viewBox="0 0 24 24" role="img" aria-label="Carga">
  <path fill="#ffd34d" stroke="#07091d" stroke-width="2" stroke-linejoin="round" d="M11 1h11l-9 9h7L3 23l6-10H3Z"/>
  <path fill="#fff8ce" d="M12 3h5l-8 7Z"/>
</svg>`;
const medal = `<svg class="ink-icon" viewBox="0 0 24 24" role="img" aria-label="Logro">
  <path fill="#ffd34d" stroke="#07091d" stroke-width="2" stroke-linejoin="round" d="m12 1 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/>
  <path fill="#ff8744" d="m12 12 7-2-4 4 2 5-5-3Z"/>
</svg>`;
const sponsorArt = (id) =>
  `<img class="sponsor-art" alt="" src="${brands[id]}">`;
// Ultra Gallo Z's charge: stored/maximum.
const charged = (i) => match.canal.charge[i] + "/" + tv.CHARGE;
function status() {
  if (match) {
    // One scoreboard: both counts, whose turn it is, and what is left.
    const c = match.canal,
      t = c?.tito,
      score = (i) =>
        c?.duel
          ? (c.duel.got[i] ?? "–")
          : t
            ? t.pts[i]
            : c
              ? tv.tally(match).score[i]
              : match.won[i].length,
      side = (i) =>
        '<span class="' +
        (match.turn === i ? "on" : "") +
        '">' +
        // Fase 68: the girls' side is the team's; whoever rules is named
        // once, in the chip with her power. Where the chip gives way (short
        // phones), the score names her instead (CSS swaps the two).
        (i && c?.ep === "chicas"
          ? '<span class="team">' +
            tv.team(c.ep).toUpperCase() +
            '</span><span class="girl">' +
            (c.winner != null || c.duel
              ? tv.team(c.ep)
              : tv.girls[offering ? 1 : tv.girl(match)].name
            ).toUpperCase() +
            "</span>"
          : named(i).toUpperCase()) +
        " " +
        score(i) +
        // Ultra Gallo Z: each side's charge sits by its own score, only
        // while there is one (fase 68: the chip repeated both).
        (c?.charge?.[i] ? " " + bolt + charged(i) : "") +
        "</span>";
    turno();
    if (!c) {
      $("output").innerHTML =
        side(0) + " · " + side(1) + "<br>EN LA MESA " + match.table.length;
      piles();
      return;
    }
    // Canal 99 counts what decides the episode: shots left, the manga, or
    // the tiebreak. The score reads first; the rule in play sits apart.
    const over = c.winner != null,
      next = tv.turnOf(match),
      // Vicky's offer is about the shot thrown under her (fase 67).
      g = over ? -1 : offering ? 1 : tv.girl(match),
      soon = over || offering ? null : tv.nextGirl(match),
      // Fase 67: short, so the chip keeps to one line at 390 px; the same
      // words as the Profesor's pin («COPIA EN 1 TURNO»).
      turns = (k) => "en " + k + (k > 1 ? " turnos" : " turno"),
      // Fase 68: the chip is only for a power that changes from round to
      // round (the girls). Gallo's charge is by the score, the Profesor's
      // countdown on his pin, Rocco's double on the wall itself, and
      // Pancho's cannon is the rule: the chip only repeated them.
      rule = [
        g >= 0 ? tv.girls[g].name + ": " + tv.girls[g].tag : "",
        // Fase 65: who comes on next, and when.
        soon ? "sigue " + tv.girls[soon.girl].name + " " + turns(soon.in) : "",
      ].filter(Boolean);
    $("output").innerHTML =
      '<span class="marca">' +
      side(0) +
      " · " +
      side(1) +
      '</span><br><span class="cuenta">' +
      (c.duel
        ? (c.tied ? "EMPATE " + c.tied.join("–") : "MANGA EMPATADA") +
          " · UNO Y UNO"
        : c.tied
          ? "DESEMPATE " + tv.tally(match).tb.join("–")
          : t
            ? "MANGA " +
              (t.manga + 1) +
              "/3 · " +
              t.mangas[0] +
              "–" +
              t.mangas[1] +
              (over ? "" : " · TIRO " + tv.titoTurn(match) + "/" + tv.PER_MANGA)
            : over
              ? "FINAL"
              : "TIRO " +
                next.n +
                "/" +
                tv.SIDE +
                (next.free
                  ? " · EXTRA " + next.extra + "/" + (tv.RUN - 1)
                  : "")) +
      "</span>" +
      (rule.length && !c.duel
        ? '<br><span class="activa">' + rule.join(" · ") + "</span>"
        : "");
    piles();
    return;
  }
  piles();
  $("output").innerText =
    "TIROS  " +
    count +
    "\nVOLTEADOS  " +
    game.pieces.filter((b) => normal(b) < 0).length +
    " / 5";
}
// What the pieces on screen show while a Canal 99 pile is being replaced.
let shown = null;
function reset() {
  haptics.stop();
  shown = null;
  yaw = 0;
  sinceImpact = Infinity;
  freeze = kick = 0;
  jolt("");
  orbit = null;
  $("p").textContent = "Gira arriba · Lanza desde abajo";
  drag = target = null;
  held = null;
  // A face still rising belongs to the tower being thrown away.
  reveal = null;
  game?.w.free();
  game = match ? arena() : lab(5, [1, 0, 2, 0, 0], feedback);
  shot = null;
  count = 0;
  lastShot = lastHit = null;
  $("#read").textContent = "";
  if (!match) {
    challenge = { streak: challenge?.streak ?? 0 };
    pickTarget();
    $("p").textContent = "Reto: voltea " + names[(challenge.target + 2) % 3];
  }
  fit();
  status();
  coach();
  render();
}
// A match's world: Canal 99 adds Rocco's walls and Itzel's lighter gravity.
function arena() {
  const g = lab(
    match.table.length,
    match.table.map((d) => d.k),
    feedback,
    match.positions ? undefined : tv.spots(match),
    // Fase 69: on Tito's show, the walls stand on Rocco's manga.
    !!match.canal && tv.walled(match),
  );
  if (match.canal) g.w.gravity = { x: 0, y: -70 * tv.gravity(match), z: 0 };
  return g;
}
// Matches rebuild the world from the saved snapshot before every shot, so a
// committed shot replays to the same result after a reload.
function rebuild() {
  game.w.free();
  held = null;
  game = arena();
  const zero = { x: 0, y: 0, z: 0 };
  match.positions?.forEach(({ p, q }, i) => {
    const b = game.pieces[i];
    b.setTranslation(p, true);
    b.setRotation(q, true);
    b.setLinvel(zero, true);
    b.setAngvel(zero, true);
  });
}
let flight = 0;
function fire(o) {
  kind = o.kind;
  shotArt = art(shooter());
  const b = game.hold(o.kind, o.pos);
  b.setRotation(o.rot, true);
  shot = game.shoot(o.kind, o.x, o.z, o.p, o.angle, o.tilt, b, !!o.blast);
  // Cereales Dinamita: the lit fuse trails the throw until it goes off.
  fuse = o.blast && !quiet ? [] : null;
  const q = shot.rotation(),
    cs = Math.cos(o.yaw / 2),
    sn = Math.sin(o.yaw / 2);
  shot.setRotation(
    {
      x: q.x * cs + q.z * sn,
      y: -q.w * sn,
      z: q.z * cs - q.x * sn,
      w: q.w * cs,
    },
    true,
  );
  elapsed = flight = 0;
}
// One fixed step; true once the shot and every piece are at rest.
function step() {
  game.advance();
  if (match?.canal) {
    for (const side of game.sides)
      game.w.contactPair(side, shot.collider(0), (f) => {
        if (!f.numSolverContacts() || match.canal.bank) return;
        tv.bank(match);
        // Rocco: the bank that counts shows where it happened.
        if (match.canal.bank) {
          sponsorMark("bank", shot.translation());
          if (!quiet) sound(cue("hit", 1), 0.5, 1.4);
          feel("bank");
        }
      });
    for (const b of game.pieces) {
      const v = b.linvel(),
        p = b.translation(),
        f = Math.hypot(v.x, v.z) > 0.5 && tv.pull(match, p.x, p.z);
      if (f) b.applyImpulse(f, true);
    }
  }
  elapsed += dt;
  flight += dt;
  if (elapsed > 0.42 && shot.isEnabled() && still(shot)) {
    shot.setEnabled(false);
    elapsed = 0;
    return false;
  }
  return (
    (!shot.isEnabled() && elapsed > 0.16 && game.pieces.every(still)) ||
    flight > 14
  );
}
// Each lesson stays until the throw shows it was learned, not for a count.
const COACH = [
  {
    msg: "Pon el dedo aquí abajo y desliza hacia arriba. Lo largo es la distancia: el aro marca dónde cae.",
    done: (o) => o.touched,
  },
  {
    msg: "¡Ya le pegas! Ahora voltea uno: lo rápido es la fuerza y donde empieza tu dedo inclina el tazo. La cruz de gis marca dónde pegó.",
    done: (o) => o.flipped > 0,
  },
  {
    msg: "Antes de subir, desliza de lado para tirar desde otro punto. Arriba de la torre giras la vista.",
    done: (o) => o.side || o.turned,
  },
];
// A lesson past the first one retires by itself after SHOWN throws it sat
// over, learned or not (fase 63): in playtests the side-swipe tip still
// covered the table several shows later. The pause keeps the rules at hand.
const SHOWN = 3;
// Canal 99 is the campaign, not the classroom: once Calentar was played or
// a show was won, it teaches nothing over the table.
const schooled = () =>
  !!match?.canal &&
  (!!state.warmed ||
    !!state.canal?.aired ||
    !!state.canal?.wins ||
    !!state.canal?.tour?.at);
function learn(outcome) {
  const step = state.coach ?? 0;
  if (step >= COACH.length || schooled()) return;
  if (!COACH[step].done(outcome)) {
    if (!step) return;
    state.seen = (state.seen ?? 0) + 1;
    if (state.seen < SHOWN) return save();
  }
  state.coach = step + 1;
  state.seen = 0;
  save();
  coach();
}
function coach() {
  const el = $("#coach"),
    msg = schooled() ? null : COACH[state.coach ?? 0]?.msg;
  // Lessons are for your own throws; a friend's turn on the same phone gets none.
  el.hidden =
    !msg || !panel.hidden || !!shot || !!drag || cpuTurn() || !!match?.duo;
  $("#read").hidden = !!drag;
  el.textContent = msg || "";
}
let lastShot = null;
// Names what the shot did so the next one can be different on purpose.
function readout(flipped) {
  if (!lastShot) return;
  const o = lastShot;
  if (!o.who && !match?.duo)
    learn({ touched: !!lastHit, flipped, side: o.side, turned: o.turned });
  // Fase 68: on the air only your own shot is read, without «TÚ», and the
  // line goes away by itself; the rival's shot is told by the score and
  // the host's bubble. Calentar and the street keep the full read.
  const air = !!match?.canal;
  if (air && o.who) return;
  const [line, hint] = describe({
    who: match && !air ? named(o.who).toUpperCase() : "",
    lever: lastLever,
    t: o.tilt,
    p: o.p,
    touched: !!lastHit,
    flipped,
    // Something turned, but not the piece the shot actually read.
    rebound: !lastStruck?.isValid() || normal(lastStruck) >= 0,
    bank: !!match?.canal?.bank,
    // Ultra Gallo Z: whether the charge this shot carried went off.
    // Fase 69: not on Gallo's manga of Tito's show, where every shot is.
    charge:
      o.armed && !match.canal?.tito
        ? discharged
          ? "descargada"
          : "perdida"
        : null,
    plain: !!match,
  }).split(": ");
  // The shot on one line, what to change on its own line below.
  const el = $("#read"),
    em = document.createElement("em");
  em.textContent = hint ?? "";
  el.replaceChildren(line, ...(hint ? [em] : []));
  if (air) fade(el);
}
// Fase 68: what a shot or a power did, on the air, is said for a moment
// near where you look and then leaves the table clean.
const EPHEMERAL = 2600,
  fading = new WeakMap();
function fade(el, ms = EPHEMERAL) {
  clearTimeout(fading.get(el));
  const text = el.textContent;
  fading.set(
    el,
    setTimeout(() => {
      if (match?.canal && el.textContent === text) el.textContent = "";
    }, ms),
  );
}
let challenge = null,
  down = new Set();
function land() {
  game.w.removeRigidBody(shot);
  shot = null;
  fuse = null;
  fit();
  status();
  coach();
  if (match) return settle();
  const flipped = game.pieces.filter((b) => normal(b) < 0),
    newly = flipped.filter((b) => !down.has(b));
  celebrate(newly.map((b) => project(b.translation())));
  feel(captureCue(newly.length));
  readout(flipped.length - (challenge?.before ?? 0));
  $("p").textContent = warmup(flipped);
}
// Calentar's target, drawn over the pieces so the tower never hides it.
function target_() {
  if (!match && !shot && challenge?.target >= 0) {
    const b = game.pieces[challenge.target],
      [x, y] = project(b.translation()),
      r = S * types[b.kind][0];
    c.save();
    c.strokeStyle = "#ffd34d";
    c.lineWidth = 3;
    c.shadowColor = "#000c";
    c.shadowBlur = 4;
    c.setLineDash([6, 6]);
    c.lineDashOffset = -performance.now() / 60;
    c.beginPath();
    c.ellipse(x, y, r * 1.25, r, 0, 0, 7);
    c.stroke();
    c.restore();
  }
  // A flipped target shows its face for a moment: the back says only the family.
  const v = reveal && (performance.now() - reveal.at) / 1400;
  if (v >= 1) reveal = null;
  if (!reveal) return;
  const [x, y] = project(reveal.p),
    up = Math.min(1, v * 5),
    fade = Math.min(1, (1 - v) * 4),
    r = S * 1.15,
    cy = y - S * 1.9 * up;
  c.save();
  c.globalAlpha = fade;
  c.beginPath();
  c.arc(x, cy, r + 4, 0, 7);
  c.fillStyle = "#ffd34d";
  c.shadowColor = "#000a";
  c.shadowBlur = 10;
  c.fill();
  c.shadowBlur = 0;
  c.beginPath();
  c.arc(x, cy, r, 0, 7);
  c.clip();
  c.drawImage(artwork(reveal.i), x - r, cy - r, 2 * r, 2 * r);
  c.restore();
}
// Keeps where the piece lay, never the body: Reiniciar torre frees the world
// (and every body in it) while the face may still be rising, and reading a
// freed body throws "null pointer passed to rust" on every frame of it.
let reveal = null;
function showFace(b, i) {
  reveal = { p: b.translation(), i, at: performance.now() };
  const tick = () => {
    render();
    if (reveal) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// Calentar: a named target piece and a streak. Only tazos you can see from
// above are named: one buried in the tower can't be aimed at.
function pickTarget() {
  const up = game.pieces.flatMap((b, i) => (normal(b) > 0 ? [i] : []));
  const covered = (i) => {
    const a = game.pieces[i].translation(),
      ra = types[game.pieces[i].kind][0];
    return game.pieces.some((o, j) => {
      if (j === i) return false;
      const q = o.translation();
      return (
        q.y > a.y + 0.05 &&
        Math.hypot(q.x - a.x, q.z - a.z) < ra + types[o.kind][0] - 0.35
      );
    });
  };
  const seen = up.filter((i) => !covered(i)),
    open = seen.length ? seen : up;
  challenge = {
    ...challenge,
    target: open.length ? open[Math.floor(Math.random() * open.length)] : -1,
    before: game.pieces.length - up.length,
  };
}
function warmup(flipped) {
  const was = challenge.target,
    hit = flipped.includes(game.pieces[was]);
  challenge.streak = hit ? challenge.streak + 1 : 0;
  if (hit) showFace(game.pieces[was], (was + 2) % 3);
  pickTarget();
  const next =
    challenge.target < 0
      ? "Torre limpia · ↻ para otra"
      : "Ahora voltea " + names[(challenge.target + 2) % 3];
  return (
    (hit
      ? "¡Volteaste a " + names[(was + 2) % 3] + "! Racha " + challenge.streak
      : "Racha 0") +
    " · " +
    next
  );
}
let windup = null,
  wound = false,
  ghost = null;
const WIND = 320;
function launch(x, z, p, a, tilt) {
  if (shot || windup) return;
  $("#stack").hidden = $("#ad").hidden = true;
  $("p").textContent = "";
  // People miss too: the rival's error is already inside its numbers.
  const rival = cpuTurn();
  // Canal 99: the throw you meant, for Tito to copy and comment on.
  if (match?.canal && !rival)
    tv.remember(
      match,
      x,
      z,
      p,
      a,
      tilt,
      yaw,
      hand ? Math.sign(Math.round((hand.origin - W / 2) / (W * 0.12))) : 0,
    );
  // Canal 99 sponsors: Rayos X takes the shake out of your hand; Dinamita
  // leaves the throw alone and blows up on the first piece it meets.
  const sponsor = match?.canal && !rival ? tv.boost(match) : null;
  if (!rival && sponsor !== "rayos") [x, z] = scatter(x, z, p);
  const pt = turn({ x, z }, -yaw),
    angle = a + yaw,
    params = {
      kind,
      x: pt.x,
      z: pt.z,
      p,
      angle,
      tilt,
      yaw,
      // The rival's tazo is drawn high on the far side, but physically that
      // spot hangs over the near side: it throws from across the circle, as
      // the balance harness models it, or it drops backwards and whiffs.
      pos: (!rival && held?.translation()) || {
        x: pt.x - Math.sin(angle) * 15,
        y: 12,
        z: pt.z + Math.cos(angle) * 15,
      },
      rot: (!rival && held?.rotation()) || { x: 0, y: 0, z: 0, w: 1 },
      blast: sponsor === "dinamita",
    };
  // The rival's tazo does not vanish: it is seen lifting to its throw first.
  if (
    rival &&
    held &&
    !wound &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const from = held.translation(),
      to = params.pos,
      t0 = performance.now(),
      m = match;
    const lift = (windup = (now) => {
      const k = Math.min(1, (now - t0) / WIND),
        e = k * k * (3 - 2 * k);
      // A short lift in place, pulled a touch toward the circle.
      return {
        x: from.x + (to.x - from.x) * -0.03 * e,
        y: from.y + 0.7 * e,
        z: from.z + (to.z - from.z) * -0.03 * e,
      };
    });
    const tick = (now) => {
      render();
      if (now - t0 < WIND) return requestAnimationFrame(tick);
      if (windup === lift) windup = null;
      // Fase 67: a restart inside the windup leaves `held` null: check
      // before touching it (it read held.rotation() first: TypeError).
      if (match !== m || shot || !held) return;
      const end = lift(t0 + WIND),
        turnTo = held.rotation(),
        k = held.kind;
      const b = { translation: () => end, rotation: () => turnTo, kind: k };
      ghost = { b, r: types[k][0], i: art(shooter()) };
      wound = true;
      launch(x, z, p, a, tilt);
      wound = false;
    };
    requestAnimationFrame(tick);
    return;
  }
  lastShot = {
    ...params,
    who: match?.turn ?? 0,
    side: !!hand && Math.abs(hand.origin - W / 2) > W * 0.12,
    turned: Math.abs(Math.sin(yaw / 2)) > 0.15,
  };
  lastHit = lastLever = lastStruck = null;
  landedHaptic = false;
  down = new Set(game.pieces.filter((b) => normal(b) < 0));
  coach();
  if (match) {
    if (match.canal) {
      tv.arm(match);
      lastShot.armed = match.canal.armed;
      discharged = 0;
      // The charge leaves the HUD as it goes into the throw.
      if (lastShot.armed) status();
      // Spent on this throw; Rayos X shows where it lands, exactly.
      if (!rival && tv.thrown(match) === "rayos") exact(params);
    }
    match.pending = params;
    save();
    rebuild();
  } else if (held) game.w.removeRigidBody(held);
  held = null;
  fire(params);
  if (!rival)
    feel(sponsor === "rayos" ? "xray" : "release", {
      strength: Math.min(1, p),
    });
  count++;
  let last = performance.now(),
    acc = 0,
    local = shot;
  function frame(now) {
    if (local !== shot) return;
    const delta = Math.min(0.05, (now - last) / 1000);
    shake(now);
    if (freeze > 0) {
      freeze = Math.max(0, freeze - delta);
      last = now;
      render();
      return requestAnimationFrame(frame);
    }
    kick *= 0.84;
    acc += delta * (hurry && cpuTurn() ? 3 : slow > 0 ? 0.3 : 1);
    slow -= delta;
    last = now;
    let done = false;
    while (acc >= dt) {
      acc -= dt;
      if ((done = step()) || freeze > 0) break;
    }
    const old = [X, Z, S];
    fit();
    sinceImpact += delta;
    const f = follow(delta, sinceImpact);
    [X, Z, S] = [X, Z, S].map((v, i) => old[i] + (v - old[i]) * f);
    if (done) {
      kick = 0;
      shake(now);
      land();
    } else requestAnimationFrame(frame);
    render();
  }
  requestAnimationFrame(frame);
}
// A shot interrupted by a reload resolves exactly as it would have.
function replay() {
  quiet = true;
  rebuild();
  fire(match.pending);
  while (!step());
  land();
  quiet = false;
  render();
}
// The loader in index.html paints while the 8 MB page is still arriving.
function booted(error) {
  const boot = $("#boot");
  if (!boot) return;
  if (error) {
    boot.querySelector("span").textContent = error;
    boot.classList.add("failed");
    return;
  }
  boot.classList.add("out");
  setTimeout(() => boot.remove(), 400);
}
Promise.all([
  ready,
  loaded,
  specialArt.decode(),
  readyMasks,
  img.decode(),
  $("#atlas").decode(),
  document.fonts.ready,
])
  .then(() => {
    booted();
    if (location.hash === "#acabados") return compare(artwork, reverse);
    resize();
    reset();
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (shot || drag) return;
          kind = i;
          buttons.forEach((el) => el.setAttribute("aria-pressed", el === b));
          render();
        }),
    );
    buttons[0].click();
    if (state.quiet) sfx(false);
    $("#reset").onclick = reset;
    $("#home").onclick = menu;
    $("#stack").onclick = () => (match?.canal ? powerUp() : propose());
    $("#ad").onclick = offerAd;
    $("#ask .yes").onclick = () => answer?.(true);
    $("#ask .no").onclick = () => answer?.(false);
    // A touch drag can suppress the next compatibility click in Chromium.
    for (const button of document.querySelectorAll("button")) {
      const activate = button.onclick;
      let lastTouch = -Infinity;
      button.onclick = (e) => {
        if (
          e.detail === 0 ||
          (e.timeStamp - lastTouch > 550 &&
            e.pointerType !== "touch" &&
            !e.sourceCapabilities?.firesTouchEvents)
        )
          activate();
      };
      button.onpointerup = (e) => {
        if (
          e.pointerType === "touch" &&
          document.elementFromPoint(e.clientX, e.clientY) === button
        ) {
          e.preventDefault();
          lastTouch = e.timeStamp;
          activate();
        }
      };
    }
    // Fase 67: the read of the shot stays above the line below however many
    // lines that one takes (a two-line notice covered it).
    const notice = $("p"),
      reading = $("#read");
    new ResizeObserver(() => {
      reading.style.bottom = "";
      const base = parseFloat(getComputedStyle(reading).bottom),
        need =
          $("main").getBoundingClientRect().bottom -
          notice.getBoundingClientRect().top +
          4;
      if (notice.textContent && need > base) reading.style.bottom = need + "px";
    }).observe(notice);
    // Fase 68: on the air every notice on the line below is ephemeral.
    new MutationObserver(() => {
      if (match?.canal && notice.textContent) fade(notice);
    }).observe(notice, { childList: true, characterData: true, subtree: true });
    if (location.hash !== "#practica") home();
    window.onresize = () => {
      cancel();
      resize();
      fit();
      render();
    };
    cv.onpointerdown = (e) => {
      if (asking || airing) return;
      // Tapping during the rival's turn hurries it along.
      if (panel.hidden && cpuTurn() && e.isPrimary) {
        hurry = true;
        if (rivalGo) {
          clearTimeout(timer);
          rivalGo();
        }
        return;
      }
      if (
        !panel.hidden ||
        cpuTurn() ||
        match?.table.length === 0 ||
        shot ||
        drag ||
        !e.isPrimary ||
        e.button !== 0
      )
        return;
      if (e.clientY < H * 0.54) {
        orbit = { id: e.pointerId, x: e.clientX, yaw };
        cv.setPointerCapture(e.pointerId);
        $("p").textContent = "Gira la vista";
        return;
      }
      unlock();
      drag = anchor = e;
      feel("grip");
      coach();
      samples = [];
      flick(samples, e, H);
      velocity = 0;
      hand = grip(e.clientX - cv.getBoundingClientRect().left, e.clientY, W, H);
      render();
      cv.setPointerCapture(e.pointerId);
      $("p").textContent = "Regresa al inicio para cancelar";
    };
    cv.onpointermove = (e) => {
      if (orbit?.id === e.pointerId) {
        yaw = orbit.yaw + ((e.clientX - orbit.x) * Math.PI * 2) / W;
        fit();
        render();
        return;
      }
      if (e.pointerId === drag?.pointerId) {
        update(e);
        render();
      }
    };
    cv.onpointerup = (e) => {
      if (orbit?.id === e.pointerId) {
        cancel();
        return;
      }
      if (e.pointerId !== drag?.pointerId) return;
      update(e);
      const t = target;
      if (t) {
        render();
        drag = target = null;
      } else cancel();
      if (t)
        launch(
          X + (t.x - W / 2) / S,
          Z + (t.y - H * CY) / (0.8 * S),
          t.power,
          t.angle,
          t.tilt,
        );
    };
    cv.onpointercancel = cv.onlostpointercapture = (e) => {
      if (e.pointerId === drag?.pointerId || orbit?.id === e.pointerId)
        cancel();
    };
    window.onblur = () => {
      haptics.stop();
      cancel();
    };
    window.onkeydown = (e) => {
      if (e.key === "Escape") cancel();
    };
  })
  .catch((e) => {
    booted("No se pudo cargar el juego");
    $("p").textContent = "No se pudo cargar el juego";
    console.error(e);
  });
import { flick, aim, grip, release } from "./gesture.js";
let lastX,
  lastY,
  hand,
  anchor,
  samples,
  velocity = 0;
function origin() {
  return (drag || shot) && hand ? hand.origin : W / 2;
}
function update(e) {
  lastX = e.clientX;
  lastY = e.clientY;
  const dy = drag.clientY - e.clientY;
  if (!target && Math.abs(dy) < 16) {
    anchor = e;
    hand = grip(
      e.clientX - cv.getBoundingClientRect().left,
      drag.clientY,
      W,
      H,
    );
  }
  const t = aim(
    e.clientX - anchor.clientX,
    dy,
    e.timeStamp - drag.timeStamp,
    W,
    H,
  );
  velocity = flick(samples, e, H);
  target = t ? release(t, hand, velocity, W, H) : null;
  $("p").textContent = target
    ? "Regresa para cancelar"
    : "Desliza hacia arriba";
}
function cancel() {
  if (drag && !shot) haptics.stop();
  orbit = null;
  drag = target = null;
  coach();
  $("p").textContent = shot ? "" : "Gira arriba · Lanza desde abajo";
  render();
}
// A chalk cross where the last shot first touched the tower.
function chalk([x, y]) {
  c.save();
  c.strokeStyle = "#fff8e4dd";
  c.lineWidth = 3;
  c.lineCap = "round";
  c.shadowColor = "#000a";
  c.shadowBlur = 3;
  c.beginPath();
  c.moveTo(x - 8, y - 6);
  c.lineTo(x + 8, y + 6);
  c.moveTo(x + 7, y - 7);
  c.lineTo(x - 7, y + 6);
  c.stroke();
  c.restore();
}
// Where the thumb started sets the tilt: higher is flatter.
// Inked vertical scale: bands for the good stretch, a marker for the hand.
function meter(x, top, bottom, f, bands, labels) {
  const y = (v) => top + (bottom - top) * v;
  c.save();
  c.lineCap = "round";
  c.strokeStyle = "#16130f";
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(x, top);
  c.lineTo(x, bottom);
  c.stroke();
  c.strokeStyle = "#f6ead0";
  c.lineWidth = 4;
  c.stroke();
  for (const [from, to, color] of bands) {
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(x, y(from));
    c.lineTo(x, y(to));
    c.stroke();
  }
  c.fillStyle = "#ffd34d";
  c.strokeStyle = "#16130f";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y(Math.min(1, Math.max(0, f))), 7, 0, 7);
  c.fill();
  c.stroke();
  c.font = "800 11px 'Barlow Condensed', sans-serif";
  c.textAlign = "center";
  c.fillStyle = "#f6ead0";
  c.shadowColor = "#16130f";
  c.shadowOffsetX = c.shadowOffsetY = 1.5;
  c.fillText(labels[0], x, top - 9);
  c.fillText(labels[1], x, bottom + 17);
  c.restore();
}
// Where the thumb started sets the tilt; how fast it moves sets the force.
function gauge() {
  const r = S * types[kind][0],
    top = H * 0.655,
    bottom = H * 0.8,
    tf = (v) => (v - 0.14) / 1.1,
    right = Math.min(W - 24, origin() + r + 30),
    left = Math.max(24, origin() - r - 30);
  // Fase 69: Fin de transmisión's static gives way to both meters too.
  clearOf(
    [right, left].flatMap((x) => [
      [x, top - 16, 28],
      [x, bottom + 16, 28],
    ]),
  );
  meter(
    right,
    top,
    bottom,
    tf(hand.tilt),
    [[tf(TILT[1]), tf(TILT[2]), "#2f9e6e"]],
    ["PLANO", "CANTO"],
  );
  // Force reads bottom (soft) to top (hard): green bites, red gambles.
  const pf = (v) => 1 - (v - 0.24) / 0.76;
  meter(
    left,
    top,
    bottom,
    pf(target?.power ?? 0.24),
    [
      [pf(0.75), pf(FORCE[1]), "#2f9e6e"],
      [pf(1), pf(0.75), "#e2552b"],
    ],
    ["FUERTE", "SUAVE"],
  );
}
// Rocco (fase 65): aiming at a wall, the guide shows the way back to the
// pile and the ×2, so the bank shot can be planned instead of guessed.
function bankHint(pt, angle, sx, sy) {
  if (!match?.canal || !tv.walled(match) || cpuTurn()) return;
  const dz = -Math.cos(angle),
    wall = Math.sign(dz) * WALL;
  if (!dz || (Math.abs(pt.z - wall) > 1.1 && Math.sign(dz) * pt.z < WALL))
    return;
  // Off the face of the wall, travelling the other way along z.
  const dx = Math.sin(angle),
    face = wall - Math.sign(dz) * 0.15,
    hit = { x: pt.x + (dx * (face - pt.z)) / dz, z: face },
    to = { x: hit.x + dx * 4.2, y: 0, z: hit.z - dz * 4.2 },
    [hx, hy] = project({ ...hit, y: 0.3 }),
    [tx, ty] = project(to);
  c.save();
  c.strokeStyle = "#ff8a2b";
  c.lineWidth = 3;
  c.setLineDash([6, 7]);
  c.beginPath();
  c.moveTo(hx, hy);
  c.lineTo(tx, ty);
  c.stroke();
  c.setLineDash([]);
  // Beside the ring: above it is the wall and the nav.
  const right = sx < W / 2,
    lx = sx + (right ? 1 : -1) * S * 1.25;
  c.font = "17px Anton, sans-serif";
  c.textAlign = right ? "left" : "right";
  c.lineWidth = 5;
  c.strokeStyle = "#16130f";
  c.strokeText("REBOTE: DOBLE", lx, sy + S * 0.5);
  c.fillStyle = "#ff8a2b";
  c.fillText("REBOTE: DOBLE", lx, sy + S * 0.5);
  c.restore();
}
function guide() {
  const { x, y, power } = target;
  c.save();
  c.strokeStyle = "#ffdf68";
  c.lineWidth = 2.5;
  c.shadowColor = "#161a13";
  c.shadowBlur = 4;
  c.setLineDash([3, 8]);
  c.beginPath();
  c.moveTo(origin(), H * 0.74);
  c.lineTo(x, y);
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  const r = S * types[kind][0],
    a = target.angle,
    l = r * Math.cos(target.tilt);
  const pt = turn(
    { x: X + (x - W / 2) / S, z: Z + (y - H * CY) / (0.8 * S) },
    -yaw,
  );
  const top = Math.max(
    0,
    ...game.pieces.map((d) => {
      let q = d.translation();
      return Math.hypot(pt.x - q.x, pt.z - q.z) < types[d.kind][0]
        ? q.y + 0.09
        : 0;
    }),
  );
  const edge = y - 0.6 * S * top;
  c.ellipse(
    x - Math.sin(a) * l,
    edge + 0.8 * Math.cos(a) * l - 0.6 * r * Math.sin(target.tilt),
    r,
    Math.max(3, Math.abs(0.8 * l - 0.6 * r * Math.sin(target.tilt))),
    a,
    0,
    7,
  );
  c.stroke();
  // Lentes Rayos X: no shake, so the ring is where it lands. Gold, doubled.
  if (match?.canal && !cpuTurn() && tv.boost(match) === "rayos") {
    c.strokeStyle = "#ffc400";
    c.shadowColor = "#ffe680";
    c.shadowBlur = 10;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(x, edge, r * 1.3, r * 1.05, 0, 0, 7);
    c.stroke();
    c.shadowBlur = 0;
    c.font = Math.round(S * 0.42) + "px Anton, sans-serif";
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = "#17211e";
    c.strokeText("EXACTO", x, edge - r * 1.3);
    c.fillStyle = "#ffc400";
    c.fillText("EXACTO", x, edge - r * 1.3);
    c.strokeStyle = "#ffdf68";
    c.shadowColor = "#161a13";
    c.shadowBlur = 4;
  }
  bankHint(pt, a + yaw, x, edge);
  // Fase 69: Fin de transmisión never covers the ring or your launcher.
  clearOf([
    [x, edge, r * 1.35 + 6],
    [origin(), H * 0.742, W * 0.124 * types[kind][0] + 14],
  ]);
  c.lineWidth = 4;
  c.beginPath();
  c.arc(x, edge, 4, 0, 7);
  c.stroke();
  c.beginPath();
  c.arc(
    origin(),
    H * 0.742,
    W * 0.124 * types[kind][0] + 9,
    Math.PI,
    Math.PI * (1 + power),
  );
  c.stroke();
  c.restore();
}
import { round, take, cpu, toss, scatter, regroup, stranded } from "./rules.js";
import { describe } from "./read.js";
import { rivals, line, restack } from "./rivals.js";
import * as tv from "./canal.js";
// The rival of the current match, or the one chosen for the next. On Canal 99
// it is the show's host.
const foe = () =>
  match?.canal ? tv.host(match) : rivals[match?.rival ?? state.foe ?? "lola"];
// Reta: two people, one phone. Turn 1 is a friend, not the machine.
const cpuTurn = () => !!match?.turn && !match.duo;
const named = (i) => (match?.duo ? match.duo[i] : i ? foe().name : "Tú");
let hush;
function say(event) {
  if (match?.duo) return;
  const el = $("#say");
  if (match?.canal) {
    // Fase 68: on the air the host speaks in a lower third, always in the
    // same place (left of the nav row, under the menu), with the show's
    // tazo as its portrait. The score already names the rival.
    const cara = document.createElement("i"),
      words = document.createElement("span");
    cara.className = "cara";
    cara.style.backgroundImage =
      "url(" + url({ id: tv.shows[match.canal.ep].id, k: 0 }) + ")";
    words.textContent = tv.say(match, event);
    el.replaceChildren(cara, words);
  } else
    el.textContent =
      foe().name +
      ": " +
      line(
        match?.rival ?? state.foe ?? "lola",
        event,
        Math.random,
        !!match?.real,
      );
  el.hidden = false;
  // Back to its place; on Profesor's show render() moves it off the pin.
  el.style.top = el.style.maxWidth = "";
  // Replays the entrance of the lower third.
  el.classList.remove("in");
  void el.offsetWidth;
  el.classList.add("in");
  fitSay();
  if (match?.canal?.ep === "profesor") render();
  clearTimeout(hush);
  hush = setTimeout(() => (el.hidden = true), 2600);
}
// Fase 68: the lower third never runs under the action buttons on its
// right (Cargar, the sponsor), whichever of them are showing.
function fitSay() {
  const el = $("#say");
  if (!match?.canal || el.hidden) return;
  el.style.maxWidth = "";
  // Its resting place, not where its entrance slide has it right now.
  const box = { left: $("main").getBoundingClientRect().left + el.offsetLeft },
    right = [$("#stack"), $("#ad")]
      .filter((b) => !b.hidden && b.getClientRects().length)
      .map((b) => b.getBoundingClientRect().left);
  const edge = right.length
    ? Math.min(...right) - 14
    : $("header").getBoundingClientRect().right;
  el.style.maxWidth = Math.max(120, edge - box.left) + "px";
}
let match, timer;
const panel = $("section");
function screen(title, body, actions) {
  haptics.stop();
  clearTimeout(timer);
  atHome = false;
  rivalGo = null;
  panel.hidden = false;
  $("#piles").hidden = true;
  $("#coach").hidden = true;
  $("#ask").hidden = true;
  $("#flash").hidden = true;
  asking = offering = false;
  panel.scrollTop = 0;
  // A cortinilla's dress (fase 70, and Tito's envivo) never carries over
  // to the next screen.
  panel.className = "";
  panel.style.removeProperty("--piso");
  $("#corte").hidden = true;
  panel.innerHTML = "<h1>" + title + "</h1>" + body;
  let actionsRoot = panel;
  if ($("#grid") || $(".hero-win") || $(".ritual")) {
    actionsRoot = document.createElement("div");
    actionsRoot.className = "actions";
    panel.append(actionsRoot);
  }
  for (const [text, fn, cls] of actions) {
    const b = document.createElement("button");
    b.textContent = text;
    b.className = cls || "";
    b.onclick = fn;
    actionsRoot.append(b);
  }
}
import {
  repository,
  pack,
  packClock,
  packWait,
  waitLabel,
  names,
  materials,
  families,
  family,
  albumSlots,
  finish4,
  label,
  finish,
  fresh,
  offer,
  stock,
  risk,
  roster,
  provenance,
  PACKED,
  exclusive,
} from "./collection.js";
let state,
  store,
  warning = "";
try {
  store = repository(localStorage);
  state = store.read();
} catch {
  state = fresh();
  store = null;
  warning = "Sin guardado local";
}
// Existing saves start with their current copies already seen.
state.albumSeen ??= state.bag.map((d) => d.uid);
// Fase 69: a Tito match saved before the review of the Saturday gets its
// three rules (saved with the next write).
tv.upgrade(state);
const album = { view: 0, group: -1, kind: -1, order: 0 };
haptics.configure(state.haptics);
function save() {
  const kept = new Set(state.bag.map((d) => d.uid));
  state.albumSeen = state.albumSeen.filter((uid) => kept.has(uid));
  try {
    store?.write(state);
  } catch {
    warning = "No se pudo guardar";
    $("p").textContent = warning;
  }
}
const title = (d) =>
  names[d.id] + " · " + (d.play ? "De a mentís" : finishName(d));
const urls = new Map(),
  making = new Set();
const printKey = (d) => printId(d) * 4 + (d.holo ? 3 : d.k === 2 ? 2 : 0);
const printed2d = (d, key) =>
  finishPrint(artwork(printId(d)), printId(d), key % 4) ??
  printFace(artwork(printId(d)), printId(d), key % 4);
function url(d) {
  const key = printKey(d);
  if (!urls.has(key))
    urls.set(key, printed2d(d, key).toDataURL("image/webp", 0.9));
  return urls.get(key);
}
// Fase 72: the faces a match can show over the table (piles, a tazo flying
// to them, the host's portrait) are prepared when it starts, one per idle
// moment and encoded by toBlob off the main thread. url() made them the
// first time a capture flew to a pile: a per-pixel metal or foil print and
// a WebP encode in the middle of the throw (~0.6 s in a desktop profile).
const idle = (f) =>
  window.requestIdleCallback
    ? requestIdleCallback(f, { timeout: 1500 })
    : setTimeout(f, 80);
function printAhead(d) {
  const key = printKey(d);
  if (urls.has(key) || making.has(key)) return;
  making.add(key);
  printed2d(d, key).toBlob(
    (blob) => {
      making.delete(key);
      if (blob && !urls.has(key)) urls.set(key, URL.createObjectURL(blob));
    },
    "image/webp",
    0.9,
  );
}
function warmUp() {
  const m = match,
    faces = [
      ...m.table,
      ...m.won.flat(),
      launcher(),
      foe()?.launcher,
      // The host's portrait in the lower third.
      m.canal && { id: tv.shows[m.canal.ep].id, k: 0 },
    ].filter(Boolean);
  // The WebGL faces: uploaded and compiled now, not on the frame that
  // first shows each one.
  warmDiscs(
    [...new Set(faces.map(art).map((i) => i - (i % 1000) + (i % 100)))],
    artwork,
    reverse,
  );
  // Tito's audience: its three reactions recorded before the first shot.
  if (m.canal?.tito) rehearse([1, 2, 3].map(clapping));
  const next = () => {
    if (match !== m || !faces.length) return;
    printAhead(faces.shift());
    idle(next);
  };
  idle(next);
}
const face = (d) =>
  '<i class="face k' +
  d.k +
  (d.holo ? " foil" : "") +
  '" style="background-image:url(' +
  url(d) +
  ')"></i>';
const token = (d, note = "") =>
  '<span class="token">' +
  face(d) +
  title(d) +
  (note ? "<em>" + note + "</em>" : "") +
  "</span>";
// Captured tazos stack beside their new owner during the match.
const inflight = [0, 0];
function piles() {
  const root = $("#piles");
  root.hidden = !match || !panel.hidden;
  if (root.hidden) return;
  match.won.forEach((list, i) => {
    const shown = list.slice(0, list.length - inflight[i]);
    root.children[i].innerHTML =
      "<span>" +
      named(i).toUpperCase() +
      "</span><div>" +
      shown
        .slice(-4)
        .map((d) => face(d))
        .join("") +
      "</div>";
  });
}
function fly(d, [x, y], size, who, delay) {
  inflight[who]++;
  const pile = $("#piles").children[who].getBoundingClientRect(),
    box = $("main").getBoundingClientRect(),
    el = document.createElement("div");
  el.className = "fly";
  el.innerHTML = face(d);
  el.style.width = size + "px";
  $("main").append(el);
  const tx = pile.left - box.left + 4,
    ty = pile.top - box.top + 18,
    x0 = x - size / 2,
    y0 = y - size / 2,
    end = () => {
      el.remove();
      inflight[who] = Math.max(0, inflight[who] - 1);
      piles();
    };
  if (reduce.matches) return setTimeout(end, 200 + delay);
  setTimeout(() => {
    sound(cue("hit", d.k === 2 ? 2 : 0), 0.35, 1.7);
  }, delay);
  el.animate(
    [
      { transform: `translate(${x0}px,${y0}px) scale(1) rotateX(90deg)` },
      {
        transform: `translate(${x0}px,${y0 - size * 0.9}px) scale(1.55) rotateX(0deg)`,
        offset: 0.4,
      },
      {
        transform: `translate(${x0}px,${y0 - size * 0.9}px) scale(1.55) rotateX(0deg)`,
        offset: 0.55,
      },
      {
        transform: `translate(${tx}px,${ty}px) scale(${44 / size}) rotateX(0deg)`,
      },
    ],
    { duration: 1100, delay, easing: "ease-in-out", fill: "both" },
  ).onfinish = end;
}
// Vitrina: one tazo as big as the phone allows. Drag to turn it over and see
// its family's back; every copy says where it came from.
function finishName(d) {
  if (d.edition != null)
    return (
      "Maestría · " + editions[d.edition].name + " · " + editions[d.edition].material
    );
  if (exclusive(d.id)) return "Lenticular";
  return d.holo ? "Holográfico" : materials[d.k];
}
function inspect(d, flipped = false, browse = null) {
  if (!state.albumSeen.includes(d.uid)) {
    state.albumSeen.push(d.uid);
    save();
  }
  const id = d.id,
    copies = state.bag
      .filter((o) => o.id === id)
      .sort((a, b) => [1, 3, 2, 0][finish4(a)] - [1, 3, 2, 0][finish4(b)]),
    shelf = browse
      ? browse.items.map((o) => o.id)
      : roster.flat().filter((n) => owned().has(n)),
    at = shelf.indexOf(id),
    go = (step) => {
      const next = shelf[(at + step + shelf.length) % shelf.length];
      inspect(
        browse?.items.find((o) => o.id === next) ??
          state.bag.find((o) => o.id === next),
        false,
        browse,
      );
      feel("select", { ui: true });
    };
  screen(
    names[id],
    '<div id="inspect" class="vitrina"><div class="disc' +
      (d.k === 2 ? " metal" : "") +
      '"><i class="front' +
      (d.holo ? " foil" : "") +
      '" style="background-image:url(' +
      url(d) +
      ')">' +
      // Lenticular: take B shows through as the tazo tilts.
      (exclusive(id) && d.edition == null
        ? '<i class="lent" style="background-image:url(' + flip(id) + ')"></i>'
        : "") +
      '</i><i class="back" style="background-image:url(' +
      backs[family(id)].src +
      ')"></i></div></div><div class="shelf"><button class="prev" aria-label="Anterior">‹</button><small>#' +
      (id + 1) +
      " · " +
      families[family(id)] +
      (exclusive(id) ? "" : " · Gen " + (id < 24 ? "I" : "II")) +
      "<br>Arrastra para darle la vuelta</small>" +
      '<button class="next" aria-label="Siguiente">›</button></div><div class="copies">' +
      copies
        .map(
          (o) =>
            '<button data-uid="' +
            o.uid +
            '" class="' +
            (o === d ? "on" : "") +
            '"><span class="fin">' +
            finishName(o) +
            (o.uid === state.launcher ? " · Lanzador" : "") +
            '</span><span class="from">' +
            provenance(o, rivals) +
            "</span></button>",
        )
        .join("") +
      "</div>",
    [
      d.uid === state.launcher
        ? ["Es tu lanzador", () => {}, "later"]
        : [
            "Lanzar con este",
            () => {
              state.launcher = d.uid;
              save();
              inspect(d, turned, browse);
              feel("select", { ui: true });
            },
            "gold",
          ],
      ["Volver al álbum", () => collection(browse?.scroll ?? 0)],
    ],
  );
  panel.querySelector(".prev").onclick = () => go(-1);
  panel.querySelector(".next").onclick = () => go(1);
  panel.querySelector(".prev").hidden = panel.querySelector(".next").hidden =
    shelf.length < 2;
  panel.querySelectorAll(".copies button").forEach(
    (b) =>
      (b.onclick = () => {
        const next = copies.find((o) => o.uid === +b.dataset.uid);
        if (next === d) return;
        inspect(next, turned, browse);
        feel("select", { ui: true });
      }),
  );
  // Turn with the finger; let go and it settles on whichever side faces you.
  const disc = panel.querySelector(".disc");
  const style = printKey(d) % 4;
  // Idle thumbnail work can reuse the printer without changing this copy.
  let preview;
  function relight(a, tilt) {
    if (style < 2 || d.edition != null) return;
    const frame = finishPrint(
      artwork(id),
      id,
      style,
      Math.sin((a * Math.PI) / 180),
      -Math.sin((tilt * Math.PI) / 180),
    );
    if (!frame) {
      preview?.canvas.remove();
      preview = null;
      return;
    }
    if (!preview) {
      const canvas = document.createElement("canvas");
      canvas.width = frame.width;
      canvas.height = frame.height;
      canvas.setAttribute("aria-hidden", "true");
      disc.querySelector(".front").prepend(canvas);
      preview = canvas.getContext("2d");
    }
    preview.drawImage(frame, 0, 0);
  }
  let turned = flipped,
    angle = flipped ? 180 : 0,
    from = null,
    moved = 0,
    alternate = false;
  const show = (a, tilt = 0) => {
    relight(a, tilt);
    disc.style.transform = "rotateY(" + a + "deg) rotateX(" + tilt + "deg)";
    disc.style.setProperty("--shine", (((a % 360) + 360) % 360) / 3.6 + "%");
    const t = Math.sin((a * Math.PI) / 180) * 3 - tilt / 30;
    disc.style.setProperty("--t", Math.max(0, Math.min(1, t)));
    if (exclusive(id) && d.edition == null) {
      const next = lensState(alternate, a, t);
      if (from && next && !alternate) feel("lens", { ui: true });
      alternate = next;
    }
  };
  show(angle);
  disc.onpointerdown = (e) => {
    disc.setPointerCapture(e.pointerId);
    from = { x: e.clientX, y: e.clientY, a: angle };
    moved = 0;
    disc.classList.add("held");
  };
  disc.onpointermove = (e) => {
    if (!from) return;
    const dx = e.clientX - from.x,
      dy = e.clientY - from.y;
    moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
    angle = from.a + dx * 0.8;
    show(angle, Math.max(-25, Math.min(25, -dy * 0.25)));
  };
  disc.onlostpointercapture = () => {
    if (!from) return;
    // A tap turns it over; a drag keeps the nearest side.
    angle = moved < 6 ? from.a + 180 : Math.round(angle / 180) * 180;
    const previous = turned;
    turned = Math.round(angle / 180) % 2 !== 0;
    if (previous !== turned) feel("flip", { ui: true });
    from = null;
    disc.classList.remove("held");
    show(angle);
  };
}
const launcher = () => state.bag.find((d) => d.uid === state.launcher);
const shooter = () =>
  cpuTurn() ? foe().launcher : match ? launcher() : { id: kind, k: kind };
// Two names, then six tazos from your collection on the table. Nothing in a
// reta changes owner: it is for playing, not for winning tazos.
function friends() {
  const [one, two] = state.duo ?? ["Tú", "Tu cuate"];
  screen(
    "Reta con un amigo",
    "<small>Un teléfono, dos jugadores. Se lo pasan en cada turno; si volteas, repites. Nadie se lleva tazos.</small>" +
      '<label class="duo">Primero<input id="one" maxlength="12" value="' +
      one +
      '"></label><label class="duo">Segundo<input id="two" maxlength="12" value="' +
      two +
      '"></label>',
    [
      [
        "¡A jugar!",
        () => {
          const clean = (v, d) =>
            v
              .replace(/<[^>]*>/g, "")
              .replace(/[<>&"]/g, "")
              .trim() || d;
          reta([clean($("#one").value, "Uno"), clean($("#two").value, "Dos")]);
        },
        "gold",
      ],
      ["Menú principal", home],
    ],
  );
}
function reta(duo) {
  state.duo = duo;
  const pool = [...state.bag].sort(() => Math.random() - 0.5),
    six = Array.from({ length: 6 }, (_, i) => pool[i % pool.length]).map(
      ({ id, k, holo }) => ({ id, k, ...(holo ? { holo } : {}) }),
    );
  state.active = match = round(six.slice(0, 3), six.slice(3), false, toss());
  match.duo = duo;
  save();
  board();
  $("p").textContent =
    "Volado · empieza " + named(match.turn) + " · pásale el teléfono";
}
function warm() {
  state.warmed = true;
  save();
  board();
}
function masteryPage() {
  const p = progress(state),
    a = p.stats,
    count = Object.keys(p.earned).length;
  const recent = p.news.splice(0);
  save();
  function rows(group) {
    return quests
      .filter((q) => q[5] === group)
      .map(([key, title, detail, metric, goal]) => {
        const done = p.earned[key];
        return `<div class="feat ${done ? "earned" : ""}">
        <b>${done ? medal : ""}${title}</b><strong>${Math.min(a[metric] ?? 0, goal)}/${goal}</strong>
        <small>${detail}</small></div>`;
      })
      .join("");
  }
  const actions = [["Menú principal", home]];
  if (p.packs.length)
    actions.unshift([
      "Abrir sobre · " +
        (p.packs[0] === 1 ? "Holográfico" : "Metálico") +
        " garantizado",
      () => openPack(true),
      "gold",
    ]);
  screen(
    "Logros",
    `<div class="masteries">
    ${recent.length ? "<aside>¡Nuevos! " + recent.join(" · ") + "</aside>" : ""}
    <div class="feat-count">${count}/${quests.length} logros · ${p.packs.length === 1 ? "1 sobre pendiente" : p.packs.length + " sobres pendientes"}</div>
    <small>Cada 3 logros ganas un sobre. Alternan holográfico y metálico garantizados.</small>
    <h2>Récords de calle</h2>
    <p>${a.best ?? 0} de un tiro · ${a.run ?? 0} victorias seguidas · ${a.wins ?? 0} ganadas</p>
    <h2>Maestrías</h2><small>Cumple las tres metas con el mismo acabado contra la CPU en calle. La edición que ganes queda protegida.</small>
    ${editions
      .map((e, i) => {
        const copy = state.bag.find((d) => d.edition === i);
        return `<article><button data-ed="${i}" ${copy ? "" : "disabled"}>
        ${face({ ...e, edition: i })}<span>${e.material}<small>${e.name} · ${copy ? "Ver tazo" : "Por conseguir"}</small></span></button>
        ${rows(i)}</article>`;
      })
      .join("")}
    <h2>Calle y Canal 99</h2>${rows()}
    </div>`,
    actions,
  );
  for (const b of panel.querySelectorAll("[data-ed]"))
    b.onclick = () =>
      inspect(state.bag.find((d) => d.edition === Number(b.dataset.ed)));
}

function home() {
  if (location.hash === "#practica") location.hash = "";
  const how = installable();
  $("#stack").hidden = $("#ad").hidden = $("#tv").hidden = true;
  $("#tv").classList.remove("tito", "fin");
  $("#turno").hidden = true;
  $("main").classList.remove("onair");
  $("nav").prepend($("#home"));
  match = state.active;
  if (match) {
    board();
    return;
  }
  // A Canal 99 prize decided but never opened waits for you here.
  if (state.canal?.prize && !state.canal.prize.opened) return prize();
  // Your own launcher in the middle: the menu is about your tazos. Tapping it
  // opens its page in the album, where another can take its place.
  const mine = launcher(),
    tour = state.canal?.tour,
    show = tour && tv.showing(tour),
    sides = [7, 9].map((id) => (id === mine?.id ? (id + 1) % 12 : id));
  screen(
    "TAZOS",
    (warning ? "<small>" + warning + "</small>" : "") +
      '<div class="grow"></div>' +
      '<div class="hero" role="button" tabindex="0" aria-label="Cambiar lanzador">' +
      face({ id: sides[0], k: 0 }) +
      face(mine ?? { id: 0, k: 0 }) +
      face({ id: sides[1], k: 0 }) +
      (mine
        ? `<small class="caption"><strong>${mine.edition != null ? editions[mine.edition].name : names[mine.id]}</strong>
            ${mine.edition != null ? editions[mine.edition].material : finishName(mine)} · <u>Cambiar lanzador</u></small>`
        : "") +
      "</div>" +
      '<div class="grow"></div>',
    [
      // First time here, the warm-up leads: it is where the throw is taught.
      // After that it waits with the other ways to play.
      ...(state.warmed ? [] : [["Calentar · aprende a tirar", warm, "gold"]]),
      ["Jugar", modes, state.warmed ? "gold play" : "play"],
    ],
  );
  const hero = $(".hero");
  hero.onclick = () => (mine ? inspect(mine) : collection());
  hero.onkeydown = (e) =>
    (e.key === "Enter" || e.key === " ") && (e.preventDefault(), hero.click());
  const channel = document.createElement("div");
  channel.className = "channel";
  channel.innerHTML = `<button>
    ${show ? face({ id: show.id, k: 0 }) : '<b aria-hidden="true">99</b>'}
    <span>CANAL 99 · ${tour ? `PROGRAMA ${tour.at + 1}/${tour.eps.length}` : "CAMPAÑA"}
      <small class="pendiente">${
        show
          ? (state.canal.parked ? "A medio programa: " : "Sigue: ") +
            show.hour +
            " " +
            show.name
          : "Ver programación"
      }</small>
    </span><i aria-hidden="true">›</i></button>`;
  channel.firstElementChild.onclick = canal;
  panel.insertBefore(channel, panel.querySelector("button"));
  // Places to visit sit in a dock under the thumb. New ones join the dock
  // instead of pushing the column down.
  const dock = document.createElement("div"),
    later = wait(),
    spots = [
      ["Álbum", owned().size + "/" + names.length, () => collection()],
      later
        ? ["Sobre", "en " + later, () => {}, "later"]
        : ["Sobre", "¡Gratis!", () => openPack(), "ready"],
    ];
  dock.className = "dock";
  for (const [name, note, fn, cls] of spots) {
    const b = document.createElement("button");
    b.className = cls || "";
    const icon = cls
      ? '<path fill="#ed6743" d="M8 2h28v36H8z"/><path d="M8 7h28M8 33h28"/><circle cx="22" cy="20" r="9" fill="#ffd34d"/><path fill="#173735" d="M23 12l-6 9h5l-2 7 7-10h-5z"/>'
      : '<path fill="#49b6a1" d="M5 5h30v32H5z"/><path fill="#ffd34d" d="M6 2h31v31H6z"/><path d="M12 2v31"/><circle cx="24" cy="17" r="8" fill="#ed6743"/>';
    b.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 40" stroke="#101c1c" stroke-width="2">${icon}</svg>
      <b>${name}</b><span>${note}</span>
      ${cls ? "" : `<progress aria-label="Colección" value="${owned().size}" max="${names.length}"></progress>`}`;
    b.onclick = fn;
    dock.append(b);
  }
  const free = dock.lastElementChild;
  countdown(free, (left) => {
    free.querySelector("span").textContent = left ? "en " + left : "¡Gratis!";
    free.className = left ? "later" : "ready";
    free.onclick = left ? () => {} : () => openPack();
  });
  const achievements = document.createElement("button"),
    p = progress(state);
  achievements.className = p.news.length || p.packs.length ? "new-feats" : "";
  achievements.innerHTML = `<svg aria-hidden="true" viewBox="0 0 44 40"><path fill="#ffd34d" stroke="#101c1c" stroke-width="2" d="M22 1 28 14 43 15 32 25 35 39 22 32 9 39 12 25 1 15 16 14Z"/></svg>
    <b>Logros</b><span>${p.news.length ? "¡Nuevo!" : p.packs.length ? (p.packs.length === 1 ? "1 sobre" : p.packs.length + " sobres") : Object.keys(p.earned).length + "/" + quests.length}</span>`;
  achievements.onclick = masteryPage;
  dock.append(achievements);
  panel.append(dock);
  // Settings in a corner, with a dot while the phone can still install it.
  const gear = document.createElement("button");
  gear.className = "gear" + (how === "prompt" || how === "ios" ? " dot" : "");
  gear.setAttribute("aria-label", "Ajustes");
  gear.innerHTML = cog;
  gear.onclick = settings;
  panel.prepend(gear);
  atHome = true;
}
const cog =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
// Sound, installing and anything else that is not playing.
function settings() {
  const how = installable(),
    on = !state.quiet,
    pref = preferences(state.haptics),
    names = ["no", "suave", "normal", "intensa"],
    rows = [
      [
        "Sonido: " + (on ? "sí" : "no"),
        () => (sfx(!on), settings()),
        "",
        "Golpes, caídas y el sobre al romperse",
      ],
    ];
  if (haptics.available)
    rows.push(
      [
        "Vibración: " + names[levels.indexOf(pref.level)],
        () => {
          setHaptics({
            ...pref,
            level: levels[(levels.indexOf(pref.level) + 1) % levels.length],
          });
          settings();
          feel("impact");
        },
        "",
        "Toca para cambiar la intensidad",
      ],
      [
        "Vibración en menús: " + (pref.ui ? "sí" : "no"),
        () => {
          setHaptics({ ...pref, ui: !pref.ui });
          settings();
        },
        "",
        "Independiente de los golpes y el sonido",
      ],
    );
  else
    rows.push([
      "Vibración no disponible",
      () => {},
      "later",
      "Este navegador no ofrece vibración",
    ]);
  if (how === "prompt" || how === "ios")
    rows.push([
      "Instalar en el teléfono",
      how === "ios" ? steps : () => install().then(settings),
      "",
      "Pantalla completa y se juega sin internet",
    ]);
  screen("Ajustes", "", [...rows, ["Volver", home, "small"]]);
  panel
    .querySelectorAll(":scope > button")
    .forEach((b, i) => rows[i] && (b.dataset.note = rows[i][3]));
}
// One big "Jugar"; the ways to play, each with what it means.
function modes() {
  const t = state.canal?.tour;
  screen("A jugar", "", [
    ["Canal 99", canal, "tv"],
    ["De a mentís", () => prepare(false), "gold"],
    ["De a devis", () => prepare(true)],
    ["Reta con un amigo", () => friends()],
    ["Calentar", warm],
    ["Volver", home, "small"],
  ]);
  const notes = [
    t
      ? (state.canal.parked ? "A medio programa: " : "Sigues en: ") +
        tv.showing(t).hour +
        " " +
        tv.showing(t).name
      : "Un canal que ayer no existía · su premio no sale en sobres",
    "Práctica: nadie se queda con nada",
    "Lo que volteas es tuyo. Lo que te voltean, no",
    "Dos en un mismo teléfono",
    "Tú solo contra la torre, para agarrar el pulso",
  ];
  panel
    .querySelectorAll(":scope > button")
    .forEach((b, i) => notes[i] && (b.dataset.note = notes[i]));
}
// The browser can offer (or withdraw) its install dialog after the menu is up.
let atHome = false;
onInstall(() => atHome && !match && home());
async function install() {
  await installPrompt();
  if (atHome) home();
}
function setHaptics(value) {
  state.haptics = preferences(value);
  haptics.configure(state.haptics);
  save();
}
// Sound on or off, remembered between visits. Fase 68: it lives in the
// menus (Ajustes and the pause), not as a chip over the table.
function sfx(on) {
  setSound(on);
  state.quiet = !on;
  save();
}
const soundRow = (back) => [
  "Sonido: " + (state.quiet ? "no" : "sí"),
  () => (sfx(!!state.quiet), back()),
  "small",
];
// Safari has no install dialog: show the taps it takes.
const share =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M8 10H5v11h14V10h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function steps() {
  screen(
    "Instálalo",
    '<ol class="steps"><li>Toca <b>Compartir</b> ' +
      share +
      "<small>En la barra de Safari. Si no lo ves, está en el menú ⋯</small></li>" +
      "<li>Elige <b>Agregar a inicio</b></li><li>Toca <b>Agregar</b></li></ol>" +
      "<small>Ábrelo desde el ícono: pantalla completa y sin internet.</small>",
    [["Listo", home, "gold"]],
  );
}
// One free pack every 24 h. ?prueba skips the wait (tests and playtests).
const testing = new URLSearchParams(location.search).has("prueba");
// "5 h 12 min" until the next free pack, or "" when one is waiting.
function wait() {
  if (testing) return "";
  if (packClock(state, Date.now())) save();
  return waitLabel(packWait(state, Date.now()));
}
// The free pack's button, wherever it is, sets itself from the wait now and
// keeps counting down: when the day is up it becomes the pack, no reload.
let packTick;
function countdown(b, show) {
  const set = () => {
    const left = wait();
    show(left);
    b.setAttribute(
      "aria-label",
      left ? "Siguiente sobre en " + left : "Sobre gratis",
    );
    return left;
  };
  clearInterval(packTick);
  if (set())
    packTick = setInterval(() => {
      if (!b.isConnected || !set()) clearInterval(packTick);
    }, 15000);
}
// Another tab may have opened today's pack since this one loaded.
function lastPack() {
  try {
    const saved = store?.read().last;
    if (saved != null && saved > (state.last ?? -Infinity)) state.last = saved;
  } catch {}
}
let floor;
// A pack is committed when opened; tearing and flipping only reveal it.
function openPack(bonus = false) {
  if (bonus !== true) lastPack();
  const have = owned(),
    pieces =
      bonus === true
        ? bonusPack(state, Date.now())
        : pack(state, Date.now(), testing);
  if (!pieces.length) return home();
  save();
  const logos = [0, 2, 4]
    .map((f) => '<i style="background-image:url(' + backs[f].src + ')"></i>')
    .join("");
  screen(
    "Tu sobre",
    '<div class="spill"><div class="plane"></div>' +
      '<div class="packet"><div class="strip"><span class="rip"></span></div><div class="body"><span class="logos">' +
      logos +
      "</span><b>TAZOS</b><small>3 piezas · Gen I · II</small></div></div>" +
      '<div class="tags"></div></div><small class=hint>Desliza el dedo sobre la tira para romperlo</small>',
    [
      ["Ver álbum", () => collection(), "gold"],
      ["Menú principal", home],
    ],
  );
  const actions = [...panel.querySelectorAll(":scope > button")];
  actions.forEach((el) => (el.hidden = true));
  const packet = $(".packet"),
    hint = $(".hint");
  // The same concrete as the table.
  floor ??= "url(" + texture.toDataURL("image/jpeg", 0.8) + ")";
  $(".plane").style.setProperty("--floor", floor);
  let opened = 0,
    scene,
    x0 = null;
  const shown = new Set(),
    queue = [],
    fresh = pieces.map((d) => !have.has(d.id) && !!have.add(d.id));
  let lifted = false;
  // Each tazo that turns face up rises to full size before it rests.
  function reveal(i) {
    if (shown.has(i)) return;
    shown.add(i);
    queue.push(i);
    next();
  }
  function next() {
    if (lifted || !queue.length) return;
    lifted = true;
    const i = queue.shift();
    lift(i, () => {
      lifted = false;
      label(i);
      next();
    });
  }
  function lift(i, done) {
    const d = pieces[i],
      special = d.holo || d.k === 2,
      el = scene.els[i],
      from = el.getBoundingClientRect(),
      o = document.createElement("div");
    o.className = "lift" + (special ? " special" : "");
    o.innerHTML =
      '<div class="disc' +
      (d.k === 2 ? " metal" : "") +
      '"><i class="front' +
      (d.holo ? " foil" : "") +
      '" style="background-image:url(' +
      url(d) +
      ')"></i></div><h2>' +
      names[d.id] +
      '</h2><span class="sub">' +
      finishName(d) +
      " · " +
      families[family(d.id)] +
      "</span>" +
      (fresh[i] ? "<strong>¡Nuevo!</strong>" : "<small>Repe</small>") +
      "<em>Toca para seguir</em>";
    panel.append(o);
    el.style.visibility = "hidden";
    if (special) {
      sound(cue("hit", 2), 0.7, 0.85);
      feel("reveal");
    } else {
      sound(cue("hit", 0), 0.4, 1.3);
      feel("flip");
    }
    const disc = o.querySelector(".disc"),
      to = disc.getBoundingClientRect(),
      start =
        "translate(" +
        (from.left + from.width / 2 - to.left - to.width / 2) +
        "px," +
        (from.top + from.height / 2 - to.top - to.height / 2) +
        "px) scale(" +
        from.width / to.width +
        ")",
      time = reduce.matches ? 0 : 650;
    disc.animate(
      [
        { transform: start + " rotateY(0)" },
        {
          transform: "translate(0,0) scale(1.06) rotateY(330deg)",
          offset: 0.75,
        },
        { transform: "translate(0,0) scale(1) rotateY(360deg)" },
      ],
      { duration: time, easing: "cubic-bezier(.3,.7,.4,1)" },
    );
    o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: time * 0.4 });
    let leaving = false;
    o.onclick = () => {
      if (leaving) return;
      leaving = true;
      const back = disc.animate([{ transform: "none" }, { transform: start }], {
        duration: time * 0.6,
        easing: "ease-in",
        fill: "forwards",
      });
      o.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: time * 0.6,
        fill: "forwards",
      });
      const end = () => {
        o.remove();
        el.style.visibility = "";
        done();
      };
      if (time) back.onfinish = end;
      else end();
    };
  }
  // Under its tazo, but never over another label nor past the screen edge.
  function place(tag, box, root) {
    const others = [...$(".tags").children]
        .filter((t) => t !== tag)
        .map((o) => ({
          x: parseFloat(o.style.left),
          y: parseFloat(o.style.top),
          w: o.offsetWidth,
          h: o.offsetHeight,
        })),
      { x, y } = spot(
        {
          x: box.left + box.width / 2 - root.left,
          y: box.bottom - root.top + 4,
        },
        { w: tag.offsetWidth, h: tag.offsetHeight },
        others,
        { w: root.width, h: root.height },
      );
    tag.style.left = x + "px";
    tag.style.top = y + "px";
  }
  function label(i) {
    const d = pieces[i],
      special = d.holo || d.k === 2,
      el = scene.els[i],
      box = el.getBoundingClientRect(),
      root = $(".spill").getBoundingClientRect(),
      tag = document.createElement("em");
    tag.innerHTML = title(d) + (fresh[i] ? "<strong>¡Nuevo!</strong>" : "");
    $(".tags").append(tag);
    place(tag, box, root);
    el.classList.add("shown");
    if (special) el.classList.add("special");
    if (++opened === pieces.length) {
      hint.textContent = testing ? "" : "El próximo sobre llega en 24 h";
      actions.forEach((b) => (b.hidden = false));
    }
  }
  function pourOut() {
    scene = pour(
      $(".plane"),
      pieces.map((d) => ({
        kind: d.k,
        r: types[d.k][0],
        front: url(d),
        back: backs[family(d.id)].src,
        metal: d.k === 2,
        holo: d.holo,
      })),
      {
        instant: reduce.matches,
        onImpact: (i, v) => sound(cue("hit", 0), Math.min(0.5, v / 40), 1.4),
        // Whatever lands face up is revealed by the fall itself.
        onFace: reveal,
      },
    );
    hint.textContent = "Toca cada tazo para voltearlo";
    scene.els.forEach((el, i) => {
      el.onclick = (e) => {
        // A face-down tazo under the finger wins over a revealed one on top:
        // tapping where they overlap flips the hidden one.
        const under = document
          .elementsFromPoint(e.clientX, e.clientY)
          .map((n) => n.closest?.(".tz"));
        const hidden = scene.els.findIndex(
          (x, k) => !shown.has(k) && under.includes(x),
        );
        if (hidden >= 0) scene.hop(hidden);
        else if (!shown.has(i)) scene.hop(i);
        else if (!lifted) {
          lifted = true;
          lift(i, () => {
            lifted = false;
            next();
          });
        }
      };
    });
  }
  function tear() {
    if (packet.classList.contains("torn")) return;
    packet.classList.add("torn");
    sound(cue("slide"), 0.5, 1.2);
    feel("tear");
    hint.textContent = "";
    const wait = reduce.matches ? 0 : 380;
    setTimeout(() => packet.classList.add("pour"), wait);
    setTimeout(pourOut, wait * 1.6);
    setTimeout(() => (packet.hidden = true), wait * 2.6);
  }
  // Drag along the strip to rip it; a plain tap tears it too.
  packet.onpointerdown = (e) => {
    x0 = e.clientX;
    packet.setPointerCapture(e.pointerId);
  };
  packet.onpointermove = (e) => {
    if (x0 == null) return;
    const rip = Math.min(1, Math.abs(e.clientX - x0) / packet.offsetWidth);
    packet.style.setProperty("--rip", rip);
    if (rip > 0.55) {
      x0 = null;
      tear();
    }
  };
  packet.onpointerup = packet.onpointercancel = (e) => {
    if (x0 != null && Math.abs(e.clientX - x0) < 8) tear();
    else packet.style.setProperty("--rip", 0);
    x0 = null;
  };
}
const owned = () => new Set(state.bag.map((d) => d.id));
function collection(scroll = 0) {
  const slots = albumSlots(state.bag, album),
    have = slots.filter((slot) => slot.copies.length),
    visible =
      album.view === 0
        ? have
        : album.view === 1
          ? slots
          : slots.slice(have.length),
    seen = new Set(state.albumSeen),
    items = have.map(
      ({ copies }) => copies.find((d) => !seen.has(d.uid)) ?? copies[0],
    ),
    select = (key, label, values, offset = 0) =>
      `<select aria-label="${label}" data-key="${key}">${values
        .map(
          (name, i) =>
            `<option value="${i - offset}" ${album[key] === i - offset ? "selected" : ""}>${name}</option>`,
        )
        .join("")}</select>`;
  screen(
    "Álbum",
    `
    <div class="album-tools">
      <div class="totals">${owned().size}/${names.length} personajes · ${state.bag.length} tazos</div>
      <div class="tabs">${["Mis tazos", "Álbum", "Me faltan"]
        .map(
          (label, i) =>
            `<button data-view="${i}" aria-pressed="${album.view === i}">${label}</button>`,
        )
        .join("")}</div>
      <div class="filters">
        ${select("kind", "Acabado", ["Acabados", "Plástico", "Holográfico", "Jumbo", "Metálico", "Lenticular", "Especial"], 1)}
        ${select("group", "Familia", ["Familias", ...families], 1)}
        ${select("order", "Orden", ["Recientes", "Nombre", "Copias", "Acabado"])}
      </div>
      <div class="meter"><progress aria-label="Progreso filtrado" max="${slots.length || 1}" value="${have.length}"></progress>
      ${have.length}/${slots.length}</div>
    </div><div id="grid" class="album"></div>`,
    [
      ["Sobre", () => {}],
      ["Menú principal", home],
    ],
  );
  const free = $(".actions button");
  countdown(free, (left) => {
    free.textContent = left ? "Sobre en " + left : "Abrir sobre";
    free.className = left ? "later" : "gold";
    free.onclick = left ? () => {} : () => openPack();
  });
  function change(key, value) {
    album[key] = Number(value);
    collection();
    feel("select", { ui: true });
  }
  for (const tab of panel.querySelectorAll("[data-view]"))
    tab.onclick = () => change("view", tab.dataset.view);
  for (const filter of panel.querySelectorAll(".filters select"))
    filter.onchange = () => change(filter.dataset.key, filter.value);

  const grid = $("#grid");
  if (!visible.length) {
    const message = !slots.length
      ? "Esta familia no tiene ese acabado."
      : album.view === 2
        ? "¡Completaste esta selección!"
        : "Aún no tienes tazos de esta selección.";
    grid.innerHTML = `<small>${message}</small>`;
  }
  for (const { id, copies } of visible) {
    const b = document.createElement("button");
    b.dataset.id = id;
    if (!copies.length) {
      b.className = "missing";
      b.disabled = true;
      const clue =
        id === tv.MEMENTO
          ? "Descubre los ocho"
          : album.kind === 5
            ? "Gana su maestría"
            : exclusive(id)
              ? "Solo en Canal 99"
              : "Por conseguir";
      b.innerHTML = `<i class="socket">#${String(id + 1).padStart(2, "0")}</i>${clue}`;
    } else {
      const best = items.find((d) => d.id === id);
      b.innerHTML = `<span class="token">${face(best)}${names[id]}</span>
        <span class="finish">${finishName(best)}${best.uid === state.launcher ? " · Lanzador" : ""}</span>
        ${copies.length > 1 ? `<span class="count">×${copies.length}</span>` : ""}
        ${seen.has(best.uid) ? "" : '<span class="new-copy">Nuevo</span>'}`;
      b.onclick = () => {
        inspect(best, false, { items, scroll: grid.scrollTop });
        feel("select", { ui: true });
      };
    }
    grid.append(b);
  }
  grid.scrollTop = scroll;
}
// quick: practice rematch straight to the table with the same stake.
function prepare(real, again = false, quick = false) {
  const rank = (d) =>
    d.safe ? 3 : { repe: 0, "": 1, unico: 2 }[label(state.bag, d)];
  const pool = state.bag
    .filter((d) => d.uid !== state.launcher)
    .sort((a, b) => rank(a) - rank(b));
  // Practice remembers your last three; a real stake always starts empty.
  const kept = real
    ? []
    : (state.practice ?? [])
        .map((uid) => pool.find((d) => d.uid === uid))
        .filter(Boolean);
  let mine = real
    ? []
    : [...kept, ...pool.filter((d) => !kept.includes(d))].slice(0, 3);
  match = null;
  // A first stake goes to the one still learning.
  state.foe ??= "memo";
  for (const who in rivals) stock(state, who);
  save();
  const owned = new Set(state.bag.map((d) => d.id));
  function slot(d, i) {
    if (!mine[i])
      return '<span class="token empty"><i class="face"></i>Pon un tazo</span>';
    const note =
      !real || d.play ? "Sin valor" : owned.has(d.id) ? "" : "¡Te falta!";
    return token(d, note || "&nbsp;");
  }
  // Easiest first: the order reads as a ladder.
  const foes = () =>
    '<div class="foes">' +
    ["memo", "lola", "tono", "chuy"]
      .map((who) => [who, rivals[who]])
      .map(
        ([who, r]) =>
          '<button data-who="' +
          who +
          '" class="' +
          (who === state.foe ? "on" : "") +
          '">' +
          face(r.launcher) +
          "<span>" +
          r.name +
          "</span><small>" +
          r.tag +
          "</small></button>",
      )
      .join("") +
    "</div>";
  function choose() {
    const theirs = offer(state, mine, state.foe);
    screen(
      again ? "Revancha" : real ? "De a devis" : "De a mentís",
      (again ? "" : foes()) +
        "<small>" +
        (real
          ? "Lo que te volteen se lo queda " +
            foe().name +
            ". <details><summary>¿Cómo pone?</summary>Iguala cada tazo en riesgo con uno del mismo material. Contra un protegido pone uno de a mentís.</details>"
          : "Nada cambia en tu colección.<br>") +
        "Lanzas con " +
        title(launcher()) +
        ' · Elige tres</small><div id="grid"></div><div class="offer"><small>' +
        foe().name +
        " pone</small><div>" +
        [0, 1, 2].map((i) => slot(theirs[i], i)).join("") +
        "</div></div>",
      [
        [
          "Jugar con " + foe().name,
          () => {
            if (mine.length !== 3) return;
            if (real) return ritual();
            start();
          },
          "gold",
        ],
        ["Menú principal", home],
      ],
    );
    after();
  }
  // De a devis: both stakes land on the table face to face, and the deal is
  // sealed by holding, not by a tap that could be a slip.
  function ritual() {
    const theirs = offer(state, mine, state.foe),
      risk = (d) => (d.safe ? "Protegido" : "En riesgo"),
      side = (list, cls, note) =>
        '<div class="side ' +
        cls +
        '">' +
        list
          .map(
            (d, i) =>
              '<span style="--i:' + i + '">' + token(d, note(d)) + "</span>",
          )
          .join("") +
        "</div>";
    screen(
      "¿Va?",
      '<div class="ritual"><small>' +
        foe().name +
        " pone</small>" +
        side(theirs, "theirs", (d) =>
          d.play ? "Sin valor" : owned.has(d.id) ? "&nbsp;" : "¡Te falta!",
        ) +
        '<b class="vs">VS</b>' +
        side(mine, "mine", risk) +
        "<small>Tú pones</small></div>",
      [
        ["Mantén para jugar", () => {}, "gold hold"],
        ["Cambiar", choose],
      ],
    );
    const hold = panel.querySelector(".hold");
    let t = null;
    const go = () => {
      clearTimeout(t);
      start();
      feel("wager", { ui: true });
    };
    const stop = () => {
      clearTimeout(t);
      hold.classList.remove("holding");
    };
    hold.onpointerdown = (e) => {
      e.preventDefault();
      hold.classList.add("holding");
      t = setTimeout(go, 900);
    };
    hold.onpointerup = hold.onpointerleave = hold.onpointercancel = stop;
    // Keyboard: Enter or Space fire a click with no pointer behind it.
    hold.onclick = (e) => e.detail === 0 && go();
  }
  function start() {
    if (!real) state.practice = mine.map((d) => d.uid);
    state.active = match = round(
      mine,
      offer(state, mine, state.foe),
      real,
      toss(),
    );
    match.rival = state.foe;
    save();
    board();
    $("p").textContent =
      "Volado · " + (match.turn ? "empieza " + foe().name : "empiezas tú");
    say("start");
  }
  // Wiring for the choose screen, once it is drawn.
  function after() {
    // De a devis means something is at stake; otherwise it is de a mentís.
    const stakes = !real || mine.some((d) => risk(state, d));
    panel.querySelector(".gold").disabled = mine.length !== 3 || !stakes;
    if (mine.length === 3 && !stakes)
      panel.querySelector(".offer small").textContent =
        "Arriesga al menos uno: con puros protegidos es de a mentís";
    if (quick && mine.length === 3) {
      quick = false;
      return panel.querySelector(".gold").click();
    }
    panel.querySelectorAll(".foes button").forEach(
      (b) =>
        (b.onclick = () => {
          state.foe = b.dataset.who;
          save();
          choose();
        }),
    );
    for (const d of pool) {
      const b = document.createElement("button");
      b.className = mine.includes(d) ? "selected" : "";
      b.innerHTML =
        token(d) +
        (d.safe
          ? "Protegido"
          : !real
            ? "Sin riesgo"
            : {
                repe: "Repe · en riesgo",
                "": "En riesgo",
                unico: "¡Único! · en riesgo",
              }[label(state.bag, d)]);
      b.onclick = () => {
        const y = $("#grid").scrollTop,
          previous = mine.length;
        if (mine.includes(d)) mine = mine.filter((v) => v !== d);
        else if (mine.length < 3) mine.push(d);
        choose();
        $("#grid").scrollTop = y;
        if (previous !== mine.length) feel("select", { ui: true });
      };
      $("#grid").append(b);
    }
  }
  choose();
}
function board() {
  panel.hidden = true;
  inflight.fill(0);
  $("footer").hidden = !!match;
  // Canal 99 is seen through an old TV set; everything else is the street.
  $("#tv").hidden = !match?.canal;
  // Fase 69: Tito's show is a studio set, with its lights over the table.
  $("#tv").classList.toggle("tito", !!match?.canal?.tito);
  if (match?.canal?.tito) $("#tv").style.setProperty("--estatica", snow());
  $("#rating").hidden = true;
  $("main").classList.toggle("onair", !!match?.canal);
  $("#turno").hidden = !match?.canal;
  // Fase 68: on the air the menu is a compact button that opens the header
  // row, on the same line as the turn sign; off the air it stays in the nav.
  if (match?.canal) $("header").prepend($("#home"));
  else $("nav").prepend($("#home"));
  $("#reset").hidden = !!match;
  kind = match ? shooter().k : 0;
  buttons.forEach((el, i) => el.setAttribute("aria-pressed", i === 0));
  reset();
  if (match) {
    if (match.pending) return replay();
    rebuild();
    fit();
    turnReady();
    render();
    warmUp();
  }
}
function turnReady() {
  kind = shooter().k;
  match.positions = game.pieces.map((b) => ({
    p: b.translation(),
    q: b.rotation(),
  }));
  match.pending = null;
  if (match.canal) {
    tv.keep(match);
    tv.tape(match);
  }
  signal();
  save();

  status();
  sponsorButton();
  // Canal 99 never restacks: its piles come and go with the show's rules.
  // On Ultra Gallo Z the same button charges instead of restacking.
  // Fase 65: on Gallo's show the button stays put on your turns and greys
  // out when charging cannot pay off (a tap says why), instead of vanishing.
  const power = match.canal?.ep === "gallo" && !match.turn && !match.canal.duel,
    block = power && tv.chargeBlock(match);
  // Fase 68: what you have stored shows by your score, not here too.
  $("#stack").innerHTML = power ? "Cargar " + bolt : "Proponer torre";
  $("#stack").classList.toggle("off", !!block);
  $("#stack").setAttribute("aria-disabled", String(!!block));
  $("#stack").hidden =
    !power &&
    (!!match.duo ||
      !!match.canal ||
      !!match.declined ||
      !!match.turn ||
      match.table.length < 2);
  // Fase 68: on the air the sign already says whose turn it is; the line
  // is only for what just happened.
  $("p").textContent = match.canal
    ? ""
    : match.duo
      ? "Le toca a " + named(match.turn) + " · pásale el teléfono"
      : match.turn
        ? foe().name + " prepara el tiro… · toca para acelerar"
        : "Tu turno · Desliza hacia arriba";
  fitSay();
  if (!cpuTurn()) hurry = false;
  coach();
  if (cpuTurn()) {
    rivalGo = () => {
      rivalGo = null;
      const coords = game.pieces.map((b) => ({
        ...turn(b.translation(), yaw),
        r: types[b.kind][0],
      }));
      if (!match.canal) return launch(...cpu(coords, Math.random, foe()));
      if (tv.wantsCharge(match, game.pieces.length)) return powerUp();
      // The host announces the throw: Pancho's cannon is the tell. The
      // throw is picked first: Mugre or Pelusa is named by who throws.
      const plan = tv.hostThrow(match, coords, yaw);
      say("throw");
      launch(...plan);
    };
    timer = setTimeout(rivalGo, hurry ? 120 : 850);
  }
}
function settle() {
  let ids = game.pieces.flatMap((b, i) => (normal(b) < 0 ? [i] : []));
  // Capitán Mandíbula: a shield broken on this shot keeps its tazo from
  // scoring; flipped or not, it lies face up where it settled.
  if (match.canal) {
    const kept = tv.spare(match, ids);
    ids = kept.ids;
    if (kept.back != null)
      game.pieces[kept.back].setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    // Chicles Pegatodo: the rival's first flip stays stuck, face up.
    const stuck = tv.glue(match, match.turn, ids);
    ids = stuck.ids;
    if (stuck.back != null) {
      game.pieces[stuck.back].setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      glued = true;
      sponsorMark("gum", game.pieces[stuck.back].translation());
      sound(5, 0.55, 0.5);
    }
  }
  match.declined = false;
  const who = match.turn;
  celebrate(
    ids.map((i) => project(game.pieces[i].translation())),
    ids.length >= 3 && ids.length === match.table.length,
  );
  ids.forEach((i, j) => {
    const b = game.pieces[i];
    fly(
      match.table[i],
      project(b.translation()),
      2 * S * types[b.kind][0],
      who,
      j * 180,
    );
  });
  const n = take(match, ids).length;
  if (!who && !match.canal && !match.duo) recordShot(match, n);
  if (glued) feel("glue");
  else feel(captureCue(n));
  // Resolved: nothing below may replay this shot (regrouping rebuilds the board).
  match.pending = null;
  readout(n);
  game.pieces.splice(
    0,
    game.pieces.length,
    ...game.pieces.filter((b, i) => {
      if (!ids.includes(i)) return true;
      game.w.removeRigidBody(b);
      return false;
    }),
  );
  const back = game.corral();
  fit();
  // Profesor redraws the pin during say(). The physical pieces must
  // already match the remaining faces after take().
  if (n || who) say(n ? (who ? "capture" : "yours") : "miss");
  if (match.canal) return onAir(who, n, ids.length);
  status();
  // The last tazo nobody can flip goes home; the match ends there.
  if (stranded(match)) {
    match.stranded = names[match.table[0].id];
    match.table = [];
    for (const b of game.pieces.splice(0)) game.w.removeRigidBody(b);
  }
  if (!match.table.length) {
    const owned = new Set(state.bag.map((d) => d.id)),
      r = finish(state),
      m = match,
      silent = quiet;
    settleProgress(state, m, r.gained.length - r.lost.length);
    save();
    setTimeout(
      () => results(m, r, owned, silent),
      300 + 180 * ids.length + 900,
    );
    return;
  }
  // A dry spell only offers a new tower; the player decides.
  // Asked once per match; after that "Proponer torre" is always there.
  if (regroup(match) && !match.asked) return ask(n);
  carryOn(n);
  if (back)
    $("p").textContent +=
      " · " +
      (back > 1 ? back + " tazos regresaron" : "un tazo regresó") +
      " al círculo";
}
let asking = false,
  answer = null;
function ask(n) {
  asking = true;
  match.asked = true;
  save();
  const el = $("#ask");
  el.hidden = false;
  $("p").textContent = "";
  answer = (yes) => {
    answer = null;
    el.hidden = true;
    asking = false;
    match.dry = 0;
    if (!yes) return carryOn(n);
    match.positions = null;
    board();
    $("p").textContent =
      "Torre nueva · " +
      (match.duo || match.turn ? "tira " + named(match.turn) : "Tu turno");
  };
}
function carryOn(n) {
  turnReady();
  if (n)
    $("p").textContent =
      (match.duo || match.turn
        ? named(match.turn) + " repite"
        : "Vuelves a tirar") +
      " · +" +
      n;
}
// ——— Canal 99 ———
// Its own timer: opening the pause screen must not cancel a pile change.
let glued = false,
  airTimer,
  airing = false,
  // Vicky is asking whether you repeat (fase 67: the sign and the chip are
  // hers meanwhile, not the next girl's).
  offering = false;
// After each shot: the same table, a fresh identical pile, or the end. The
// outcome is saved before anything is shown, so a reload never loses a win.
function onAir(who, n, flown) {
  const m = match,
    silent = quiet,
    girl = tv.girl(m),
    stuck = glued;
  glued = false;
  // Videoclub Rebobín: a miss of yours is taken back, table and all.
  if (tv.canRewindAd(m, who, n)) {
    tv.rewindAd(m);
    save();
    board();
    feel("rewind");
    adFx("vhs", "REBOBINANDO");
    $("p").textContent = "Rebobín: la mesa volvió como estaba · repites";
    return;
  }
  const was = m.canal.tito && {
      manga: m.canal.tito.manga,
      mine: m.canal.tito.mangas[0],
      duel: !!m.canal.duel,
      // Fase 67: the manga's own score, for its card. resolve() clears it as
      // soon as the manga closes, so it is taken now, with this shot added.
      pts: (m.canal.duel?.got ?? m.canal.tito.pts).map((v, i) =>
        i === who ? (v ?? 0) + tv.worth(m, n) : (v ?? 0),
      ),
    },
    banked = m.canal.bonus?.[who] ?? 0,
    // Fase 69: what the shot is worth on Rocco's manga of Tito's show.
    worth = m.canal.tito ? tv.worth(m, n) : n,
    next = tv.resolve(m, who, n, uncovered()),
    // Rocco: a bank doubles what it flipped, and the line says so.
    plus =
      m.canal.bonus && m.canal.bonus[who] > banked
        ? "+" + (n + m.canal.bonus[who] - banked) + " ¡de rebote!"
        : "+" + n,
    gift = !!m.canal.gift,
    wait = 300 + 180 * flown + 900;
  // Fase 67: a new pile or manga is on its way: nobody can throw yet, and
  // the sign must not say so (status() reads `airing`).
  if (next !== "go") airing = true;
  status();
  // Fase 69: Tito's studio audience reacts to every shot.
  if (m.canal.tito && !silent) cheer(worth);
  // Refresco Relámpago: this turn was on the house.
  if (gift) adFx("rayo", "TURNO DE REGALO");
  if (gift) feel("lightning");
  else feel(girlCue(girl, tv.girl(m)));
  if (next === "go" && m.canal.spawn) return copy(m, n, who);
  if (next === "go" && m.turn !== who && tv.canRewind(m, who))
    return who ? vicky(m, 1) : offerVicky(m);
  if (next === "go" && gift) {
    turnReady();
    // Fase 67: short, so it keeps to one line under the read of the shot.
    $("p").textContent =
      "Relámpago: turno de regalo" +
      (n && m.turn === who ? " · vuelves a tirar · +" + n : "");
    return;
  }
  if (next === "go" && stuck) {
    turnReady();
    $("p").textContent =
      "Chicles Pegatodo: un tazo se quedó pegado" +
      // Fase 67: on Tito's show nobody repeats; it said «Tito repite · +1».
      (n && m.turn === who ? " · " + named(1) + " repite · +" + n : "");
    return;
  }
  if (next === "go") {
    turnReady();
    // Fase 69: Rocco's double on his manga of Tito's show.
    if (m.canal.tito && worth > n)
      $("p").textContent =
        (who ? named(who) + " " : "") + "+" + worth + " ¡de rebote!";
    if (n && m.turn === who)
      $("p").textContent =
        (who ? named(who) + " repite" : "Vuelves a tirar") + " · " + plus;
    else if (n && m.canal.capped)
      // Fase 67: whose +2 it was.
      $("p").textContent =
        named(who) + " " + plus + " · ¡Racha de " + tv.RUN + "!";
    // Fase 68: Pancho's «Dejó 3 sueltos · Tu turno» pointed at what to
    // throw at next; the table shows it and the choice is yours.
    return;
  }
  if (next === "end") {
    state.active = null;
    m.noRetry = state.canal.tour.again == null;
    const outcome = signOff(m, () =>
      m.canal.winner !== 0
        ? tv.lose(state)
        : tv.advance(state)
          ? "next"
          : (tv.award(state, Date.now()), "prize"),
    );
    settleProgress(state, m, outcome);
    save();
    // Settled before its last shot: say so while the pieces come to rest.
    if (m.canal.early != null) $("p").textContent = closing(m).line;
    airTimer = setTimeout(() => {
      airing = false;
      aired(m, outcome, false, silent);
    }, wait);
    return;
  }
  // The pieces still on screen keep their faces until the new pile is built:
  // the fresh pile can be smaller (Profesor's copies) or simply different.
  shown = m.table;
  m.table = tv.refill(m);
  m.positions = null;
  save();
  // Tito: a manga nobody could turn around closes before its last shot.
  if (m.canal.early != null) $("p").textContent = closing(m).line;
  // Tito: every manga that closes says so, big, before the next one.
  const t = m.canal.tito;
  if (t && t.manga !== was.manga) {
    // Fase 67: the card says how the manga went («3–1»), not only the
    // mangas: the HUD shows the next one's 0–0 at once.
    flash(
      t.mangas[0] > was.mine ? "¡Manga para ti!" : "Manga para Tito",
      (was.duel ? "Desempate " : "") +
        was.pts.join("–") +
        " · Mangas " +
        t.mangas[0] +
        "–" +
        t.mangas[1],
      wait + 500,
    );
    // The same cue as a result: a manga is Tito's match in miniature.
    feel(t.mangas[0] > was.mine ? "victory" : "defeat");
  } else if (t && m.canal.duel && !was.duel) {
    flash("Manga empatada", "Desempate · un tiro cada quien", wait + 500);
    feel("draw");
  }
  airTimer = setTimeout(() => {
    airing = false;
    if (match !== m) return;
    board();
    $("p").textContent = onAirNote(m);
    // Fase 69: each manga of the review is announced as it starts.
    if (t && t.manga !== was.manga) announce(m);
  }, wait);
}
// The show is over (`end` settles it in the save and returns the outcome).
// A sponsor on the air that never went off goes back to the slot (fase 64:
// m.back, «lo conservas»). Fase 67: the slot is the schedule's (`tour.ad`),
// so when the schedule ends too (prize or cut signal) what is still in it is
// lost, and the results say so (m.lost) instead of dropping it unnamed.
function signOff(m, end) {
  m.back = tv.unspent(state, m);
  const held = state.canal.tour?.ad ?? null,
    outcome = end();
  m.lost = state.canal.tour ? null : held;
  return outcome;
}
// Indices of the tazos with nothing on top (fase 65: Profesor marks one of
// these, never one buried in the pile).
function uncovered() {
  return game.pieces.flatMap((b, i) => {
    const a = b.translation(),
      r = types[b.kind][0];
    return game.pieces.some((o, j) => {
      if (j === i) return false;
      const q = o.translation();
      return (
        q.y > a.y + 0.05 &&
        Math.hypot(q.x - a.x, q.z - a.z) < r + types[o.kind][0] - 0.35
      );
    })
      ? []
      : [i];
  });
}
// Profesor Desastre: the copy appears in free room inside the circle, or the
// attempt is cancelled. Either way the table is saved and rebuilt.
function copy(m, n, who) {
  const at = game.pieces.map((b) => b.translation()),
    p = tv.room(m, at, types[m.canal.spawn.k][0], RING);
  m.positions = game.pieces.map((b) => ({
    p: b.translation(),
    q: b.rotation(),
  }));
  if (p)
    m.positions.push({
      p: { x: p.x, y: 0.091, z: p.z },
      q: { x: 0, y: 0, z: 0, w: 1 },
    });
  tv.placed(m, !!p);
  save();
  board();
  if (p) feel("duplicate");
  $("p").textContent =
    (p
      ? "¡El duplicador hizo una copia!"
      : "El duplicador falló: no hay espacio") +
    (n && m.turn === who ? " · +" + n : "");
}
// Ultra Gallo Z: give up this shot to store power.
function powerUp() {
  if (!match?.canal || shot || airing) return;
  const block = tv.chargeBlock(match);
  if (block) {
    if (!match.turn) $("p").textContent = block;
    return;
  }
  const who = match.turn;
  tv.charge(match);
  feel(match.canal.charge[who] === 2 ? "charge-two" : "charge-one");
  save();
  if (who) say("charge");
  // Fase 68: the charge shows by the score (1/2); the read of the shot
  // before is cleared instead of telling it a third time.
  $("#read").textContent = "";
  turnReady();
  // The rival's tazo leaves its hand on the screen too (it stayed drawn
  // over your turn until the next frame was asked for).
  render();
}
// Commercials (fase 64). The sponsor you hold sits in the nav, always in
// the same place: it pulses when you can use it, greys out when you cannot
// (a tap says why), and reads "al aire" once on, until it goes off.
function sponsorButton() {
  const el = $("#ad"),
    t = state.canal?.tour,
    on = match?.canal?.ad;
  el.hidden = !match?.canal || cpuTurn() || !(on || t?.ad);
  if (el.hidden) return;
  const block = on ? null : tv.adBlock(match, t);
  const id = on || t.ad;
  if (el.dataset.sponsor !== id) {
    el.innerHTML = sponsorArt(id) + tv.ads[id].short + '<span> al aire</span>';
    el.dataset.sponsor = id;
  }
  el.querySelector("span").hidden = !on;
  el.classList.toggle("on", !!on);
  el.classList.toggle("ready", !on && !block);
  el.classList.toggle("off", !on && !!block);
  el.setAttribute("aria-disabled", String(!!on || !!block));
}
function offerAd() {
  const t = state.canal?.tour;
  if (!match?.canal || shot || airing || asking) return;
  const on = match.canal.ad,
    block = on ? null : tv.adBlock(match, t);
  if (on || block) {
    $("p").textContent = on
      ? tv.ads[on].name + " al aire: " + tv.ads[on].on
      : block;
    return;
  }
  asking = true;
  const ad = tv.ads[t.ad],
    el = $("#ask"),
    [text, yes, no] = ["span", ".yes", ".no"].map((q) => el.querySelector(q)),
    before = [text, yes, no].map((e) => e.textContent);
  text.textContent = ad.name + ": " + ad.note;
  yes.textContent = "Usar ahora";
  no.textContent = "Guardar";
  el.hidden = false;
  answer = (use) => {
    answer = null;
    el.hidden = true;
    asking = false;
    [text, yes, no].forEach((e, i) => (e.textContent = before[i]));
    if (!use) return;
    tv.useAd(match, t);
    save();
    [0, 90].forEach((ms, i) =>
      setTimeout(() => sound(4, 0.4, 1.2 + 0.4 * i), ms),
    );
    turnReady();
    feel("ad-ready");
    $("p").textContent = ad.short + " al aire: " + ad.on;
  };
}
// After a win before Tito: two sponsors, or keep what you have. You pick by
// tapping the product itself; one button below confirms it by name.
function adBreak() {
  const t = state.canal.tour,
    picks = tv.offer(t),
    held = t.ad && tv.ads[t.ad],
    card = (ad) =>
      '<button class="ad" data-ad="' +
      ad +
      '" aria-pressed="false"><img alt="" src="' +
      brands[ad] +
      '"><b>' +
      tv.ads[ad].name +
      "</b><small>" +
      tv.ads[ad].note +
      "</small><i>¡Elegido!</i></button>";
  let chosen = null;
  const keep = () => {
    tv.tuneIn(t, chosen);
    save();
    bumper();
  };
  screen(
    "Corte comercial",
    '<small class="sabado">Ya regresamos con ' +
      tv.showing(t).name +
      '</small><div class="ads">' +
      picks.map(card).join("") +
      // Fase 68: the buttons below already say what to do.
      "</div>",
    [
      ["Toca un producto", () => chosen && keep(), "gold"],
      [
        held
          ? "Me quedo con lo que traigo · " + held.short
          : "Saltar comerciales",
        () => ((chosen = null), keep()),
        "small",
      ],
    ],
  );
  const go = panel.querySelector("button.gold"),
    cards = [...panel.querySelectorAll(".ads button")];
  go.disabled = true;
  cards.forEach(
    (b) =>
      (b.onclick = () => {
        chosen = b.dataset.ad;
        cards.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
        go.disabled = false;
        go.textContent =
          "Llevarme " +
          tv.ads[chosen].short +
          (held ? " · dejo " + held.short : "");
        sound(4, 0.35, 1.6);
      }),
  );
}
const nextUp = () => (tv.due(state.canal.tour) ? adBreak() : bumper());
// Vicky: the shot is undone, table and all, and thrown again.
function vicky(m, who) {
  tv.rewind(m, who);
  save();
  board();
  feel("rewind");
  if (who) say("vicky");
  $("p").textContent = "Vicky borró el tiro · " + named(who) + " repite";
}
function offerVicky(m) {
  asking = offering = true;
  status();
  const el = $("#ask"),
    [text, yes, no] = ["span", ".yes", ".no"].map((q) => el.querySelector(q)),
    before = [text, yes, no].map((e) => e.textContent);
  text.textContent = "Vicky: ¿repites tu tiro? Se borra lo que pasó";
  yes.textContent = "Repetir";
  no.textContent = "Así se queda";
  el.hidden = false;
  answer = (again) => {
    answer = null;
    el.hidden = true;
    asking = offering = false;
    [text, yes, no].forEach((e, i) => (e.textContent = before[i]));
    if (again) return vicky(m, 0);
    // Declining does not spend her: she may offer again this window.
    turnReady();
  };
}
// One big card over the table for a moment: a manga that closes.
let flashTimer;
function flash(title, note, ms) {
  const el = $("#flash");
  el.innerHTML = title + "<small>" + note + "</small>";
  el.classList.remove("manga");
  el.hidden = false;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (el.hidden = true), ms);
}
// A sponsor going off over the whole picture, under a second and never
// blocking: Rebobín's tape rewinding, Relámpago's lightning.
let fxTimer;
function adFx(kind, text) {
  const el = $("#fx");
  el.className = kind;
  el.replaceChildren();
  if (kind === "rayo") el.innerHTML = sponsorArt("refresco");
  el.append(text);
  el.hidden = false;
  if (kind === "vhs")
    [0, 90, 180, 270].forEach((ms, i) =>
      setTimeout(() => sound(6, 0.4, 2.6 - 0.3 * i), ms),
    );
  else
    [0, 110].forEach((ms, i) =>
      setTimeout(() => sound(4, 0.5, 2 + 0.4 * i), ms),
    );
  clearTimeout(fxTimer);
  fxTimer = setTimeout(() => (el.hidden = true), 900);
}
function onAirNote(m) {
  const c = m.canal,
    t = c.tito;
  if (c.duel) return "Desempate · un tiro cada quien · tú primero";
  if (!t) return "Pila nueva";
  // Fase 69: the manga and its rule are announced on a card (announce());
  // the line only says what the card does not: a volado opened the last.
  if (!t.shots[0] && !t.shots[1])
    return t.manga === tv.MANGAS - 1
      ? "Volado · " + (m.turn ? "abre Tito" : "abres tú")
      : "";
  return "Pila nueva";
}
// Fase 69: El Show de Tito, the review of your Saturday. Each manga opens
// with a card: its number, the show it comes from and its rule, short.
function announce(m) {
  const t = m.canal.tito,
    rule = tv.rule(m),
    r = tv.repaso[rule];
  flash(
    "Manga " + (t.manga + 1),
    (rule === tv.FIN ? r.name : "Lo mejor de " + r.name) + "<br>" + r.note,
    2400,
  );
  $("#flash").classList.add("manga");
  feel("ad-ready");
  applause(0.35, 900);
}
// The studio audience on Tito's show: after every shot, a short meter by the
// EN VIVO badge, louder for more flips (Rocco's doubles included), a groan
// for nothing. No number: the score already counts (fase 68, one fact, one
// place). It goes away by itself.
let cheerTimer;
const CHEERS = ["Uuuh…", "Aplausos", "¡Aplausos!", "¡Ovación!"],
  // The applause of each reaction: how loud, how long (ms).
  clapping = (level) => [0.25 + 0.25 * level, 700 + 350 * level];
function cheer(n) {
  const el = $("#rating"),
    level = Math.min(3, n);
  el.dataset.level = String(level);
  el.querySelector("b").textContent = CHEERS[level];
  el.hidden = false;
  clearTimeout(cheerTimer);
  cheerTimer = setTimeout(() => (el.hidden = true), 1800);
  if (level) applause(...clapping(level));
}
// Fin de transmisión, Tito's last manga: between shots the set loses the
// signal a little more. The picture closes in from the edges behind static,
// like a tube shutting down, but it is only pressure: the frame always
// stops short of every tazo (and so of the aim and its ring, which sit on
// them), of the strip your launcher is thrown from and of the rival's hand,
// and it lies under every control. Called between shots, with the table at
// rest.
function signal() {
  const el = $("#tv"),
    c = match?.canal,
    fin = !!c?.tito && tv.rule(match) === tv.FIN && c.winner == null;
  el.classList.toggle("fin", fin);
  if (!fin) {
    for (const k of ["--l", "--r", "--t", "--b", "--k"])
      el.style.removeProperty(k);
    return;
  }
  const t = c.tito,
    k = c.duel ? 1 : Math.min(1, (t.shots[0] + t.shots[1] + 1) / 6);
  let l = W,
    r = W,
    top = H;
  for (const b of game.pieces) {
    const [x, y] = project(b.translation()),
      rad = types[b.kind][0] * S + 12;
    l = Math.min(l, x - rad);
    r = Math.min(r, W - x - rad);
    top = Math.min(top, y - rad);
  }
  const hand = H - (0.742 * H + S + 14),
    rival = 0.15 * H - S - 6,
    side = (most, room) => Math.round(Math.max(0, Math.min(most * k, room)));
  el.classList.remove("apuntando");
  frame = {
    l: side(W * 0.17, l),
    r: side(W * 0.17, r),
    t: side(H * 0.2, Math.min(top, rival)),
    b: side(H * 0.12, hand),
  };
  for (const s in frame) el.style.setProperty("--" + s, frame[s] + "px");
  el.style.setProperty("--k", k.toFixed(2));
  // The signal drops with a hiss and a tap only as it happens, between two
  // shots of this match: not when a reload or a new manga paints it.
  if (lost.m === match && k > lost.k) {
    hiss(0.05 + 0.08 * k, 380);
    feel("flip");
  }
  lost = { m: match, k };
}
let lost = { m: null, k: 0 },
  frame = null;
// While you aim on Fin de transmisión, the frame gives way at once to the
// ring where your shot lands and to the launcher in your hand: they are
// never under the static. points: [x, y, radius] on screen.
function clearOf(points) {
  const el = $("#tv");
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
  for (const s in frame) el.style.setProperty("--" + s, frame[s] + "px");
}
// TV snow for the static, drawn once: grey noise, tiled and jittered by CSS.
let snowUrl;
function snow() {
  if (snowUrl) return snowUrl;
  const t = document.createElement("canvas");
  t.width = t.height = 96;
  const g = t.getContext("2d"),
    img = g.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 40 + Math.random() * 215;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return (snowUrl = "url(" + t.toDataURL() + ")");
}
// Two takes of one tazo; tilting (or the animation) slides one into the other.
const flip = (id) => flips[id - PACKED].src;
function lenti(id, cls = "") {
  const [a, b] =
    id == null ? [backs[6].src, statik.src] : [url({ id }), flip(id)];
  return (
    '<div class="lenti ' +
    cls +
    '" role="img" aria-label="' +
    (id == null ? "Canal 99" : names[id]) +
    ' · toca para cambiar de toma"><i style="background-image:url(' +
    a +
    ')"></i><i class="b" style="background-image:url(' +
    b +
    ')"></i></div>'
  );
}
// Without motion the takes change by tapping.
const lentis = () =>
  panel
    .querySelectorAll(".lenti")
    .forEach((l) => (l.onclick = () => l.classList.toggle("flip")));
function schedule(t) {
  const eps = t.eps,
    at = t ? t.at : -1;
  return (
    '<ol class="guia">' +
    eps
      .map((ep, i) => {
        const s = tv.shows[ep];
        return (
          '<li class="' +
          (i < at ? "done" : i === at ? "now" : "") +
          '"><b>' +
          s.hour +
          "</b><span>" +
          s.name +
          "</span>" +
          (i === at ? "<em>AHORA</em>" : "") +
          "</li>"
        );
      })
      .join("") +
    "</ol>"
  );
}
function canal() {
  const c = tv.canalOf(state);
  // A prize decided but never opened is still waiting in its bag.
  if (c.prize && !c.prize.opened) return prize();
  // A show left for later picks up where it stood.
  if (c.parked && c.tour) {
    state.active = match = c.parked;
    c.parked = null;
    save();
    board();
    $("p").textContent = "De vuelta en " + tv.shows[match.canal.ep].name;
    return;
  }
  c.parked = null;
  tvGuide();
}
function tvGuide() {
  // A save that already had all eight still gets its farewell.
  if (tv.memento(state, Date.now())) {
    save();
    return farewell();
  }
  const c = tv.canalOf(state),
    t = c.tour,
    // Before tuning in, the guide already shows the five shows you will get:
    // the draw happens here and Sintonizar keeps it.
    had = c.next,
    soon = t ? null : { eps: tv.preview(c), at: -1 };
  if (had !== c.next) save();
  const listing = t ?? soon,
    ep = listing.eps[Math.max(0, listing.at)],
    show = tv.shows[ep];
  screen(
    "Canal 99",
    `<div class="ident">
       <div class="channel-title"><span>Hoy en</span></div>
       ${lenti(null)}
       <img class="promo" src="${flip(show.id)}" alt="" data-show="${ep}">
       <div class="airdate">TeleTazos · Sábado 1999</div>
     </div>` +
      schedule(listing) +
      // Fase 68: the revancha is offered when it happens, on the result.
      (!t
        ? "<small>Aquí no pierdes tus tazos: se juega con prestados. Gana toda la programación y llévate un tazo que no sale en sobres.</small>"
        : ""),
    [
      [
        t ? "Seguir viendo" : "Sintonizar",
        () => {
          if (!tv.canalOf(state).tour) {
            tv.tune(state);
            save();
          }
          nextUp();
        },
        "gold",
      ],
      ["Volver", modes, "small"],
    ],
  );
  panel.className = "programacion";
  panel.querySelector(".channel-title").append(panel.querySelector("h1"));
  lentis();
  // The ident starts on entry. Nothing waits for the sound or the sweep.
  sting([
    { noise: true, f: 2450, d: 0.08, v: 0.035 },
    { wave: "triangle", f: 392, to: 523, d: 0.13, v: 0.11 },
    { wave: "triangle", f: 659, at: 0.09, d: 0.14, v: 0.09 },
    { f: 988, at: 0.18, d: 0.23, v: 0.075 },
  ]);
}
// The cortinilla: who, their line and the one rule. One tap and you throw.
// Fase 68: how the campaign is played (six shots, streaks, most flips) is
// told on the account's first cortinilla and then lives in the pause; Tito's
// own rule already says his format.
function bumper() {
  const show = tv.showing(state.canal.tour),
    c = state.canal,
    ep = c.tour.eps[c.tour.at],
    teach = ep !== "tito" && !c.told && !c.aired && !c.wins;
  if (ep === "tito") return live();
  if (teach) {
    c.told = true;
    save();
  }
  screen(
    show.name,
    '<small class="sabado">' +
      show.hour +
      " · Canal 99</small>" +
      lenti(show.id, "spin") +
      '<small class="quote">' +
      show.host +
      ": “" +
      show.quote +
      "”</small>" +
      '<div class="regla"><b>La regla</b><small>' +
      show.rule +
      (teach
        ? '</small><b class="como">Cómo se gana</b><small>' + tv.format(ep)
        : "") +
      "</small></div>",
    [["¡A jugar!", onAirStart, "gold"]],
  );
  lentis();
  dress(ep);
}
// Fase 70: each show dresses its cortinilla (cortinillas.js and the
// `section.c-<ep>` looks in index.html): its floor behind the set, the
// title word by word for its lettering, its motif, the channel's frame, a
// sting and one haptic. The text is the same. A show without a theme (Tito,
// for now) keeps the plain cortinilla.
function dress(ep) {
  const t = tema(ep),
    h = panel.querySelector("h1");
  if (!t) return;
  panel.className = "cortinilla c-" + ep;
  if (floors[ep])
    panel.style.setProperty("--piso", "url(" + floors[ep].src + ")");
  h.innerHTML = h.textContent
    .split(" ")
    .map((w) => "<span>" + w + "</span>")
    .join(" ");
  panel.insertAdjacentHTML(
    "afterbegin",
    '<div class="tele" aria-hidden="true"><i class="motivo"></i><i class="motivo2"></i><span class="live">En vivo</span><span class="bug">99</span></div>',
  );
  sting(t.sting);
  feel(t.feel, { ui: true });
}
// The show's own cut from its cortinilla to the table: over everything for
// under half a second, and it never takes a touch.
let corteTimer;
function corte(ep) {
  const t = tema(ep),
    el = $("#corte");
  clearTimeout(corteTimer);
  el.hidden = true;
  // The cortinilla underneath is gone; so is its dress.
  panel.className = "";
  panel.style.removeProperty("--piso");
  if (!t) return;
  el.className = "c-" + ep;
  if (floors[ep]) el.style.setProperty("--piso", "url(" + floors[ep].src + ")");
  void el.offsetWidth;
  el.hidden = false;
  corteTimer = setTimeout(() => (el.hidden = true), t.corte);
}
// Fase 69: Tito's cortinilla is a live show. The host of the channel
// presents the best of your Saturday: the studio lights up, the audience
// claps, and the card lists the three mangas, each with the show it comes
// from. More presence than any other show, the same single tap to play.
function live() {
  const show = tv.shows.tito,
    review = tv.plan(state.canal.tour);
  screen(
    show.name,
    '<small class="sabado">' +
      show.hour +
      " · En vivo desde el Estudio 99</small>" +
      '<div class="foco">' +
      lenti(show.id, "spin") +
      "</div>" +
      '<small class="quote">Tito: “¡Bienvenidos a lo mejor del sábado!”</small>' +
      '<div class="regla"><b>La regla</b><small>' +
      show.rule +
      "</small>" +
      repasoList(review) +
      "</div>",
    [["¡Que empiece el show!", onAirStart, "gold"]],
  );
  panel.classList.add("envivo");
  lentis();
  feel("reveal");
  applause(0.8, 2200);
}
// The three mangas of the review, the one on now marked (in the pause).
function repasoList(review, now = -1) {
  return (
    '<ol class="repaso">' +
    review
      .map((rule, i) => {
        const r = tv.repaso[rule];
        return (
          '<li class="' +
          (i === now ? "now" : i < now ? "done" : "") +
          '"><b>' +
          (i + 1) +
          "</b><span>" +
          r.name +
          "<em>" +
          r.note +
          "</em></span></li>"
        );
      })
      .join("") +
    "</ol>"
  );
}
function onAirStart() {
  state.active = match = tv.episode(state.canal.tour);
  save();
  board();
  corte(match.canal.ep);
  if (match.canal.tito) announce(match);
  $("p").textContent = match.canal.tito
    ? onAirNote(match)
    : state.canal.tour.again === state.canal.tour.at
      ? "Revancha · abres tú"
      : "Volado · " + (match.turn ? "empieza " + foe().name : "empiezas tú");
  // Fase 67: when the host opens, the volado is read before his throw wipes
  // the line (it lasted 850 ms and nobody saw it).
  if (match.turn && rivalGo) {
    clearTimeout(timer);
    timer = setTimeout(rivalGo, 2000);
  }
  say("start");
  feel(girlCue(-1, tv.girl(match)));
}
// A match settled before its last shot: who it went to, in words.
function closing(m) {
  const c = m.canal,
    mine = c.early === 0,
    // Teams win and lose as a team: never Itzel or Mugre alone.
    host = tv.team(c.ep),
    many = !!tv.shows[c.ep].team;
  if (c.tito) {
    const [a, b] = c.tito.mangas;
    return c.winner == null
      ? {
          title: "",
          line: mine
            ? "¡Manga para ti! A Tito ya no le alcanzan"
            : "Manga para Tito: ya no te alcanzan",
        }
      : {
          title: mine ? "¡Ya es tuyo!" : "¡Ya no te alcanzan!",
          line:
            (mine ? "¡Ya es tuyo! " : "¡Ya no te alcanzan! ") +
            "Mangas " +
            a +
            "–" +
            b,
        };
  }
  // Fase 67: said by its cause. Out of shots is not «the tazos are not
  // enough» (it said so after Mugre y Pelusa threw their sixth turn).
  const dry = tv.throws(m, mine ? 1 : 0) <= 0;
  return mine
    ? {
        title: "¡Ya es tuyo!",
        line:
          "¡Ya es tuyo! A " +
          host +
          (many ? " ya no les" : " ya no le") +
          (dry ? " quedan tiros" : " alcanzan los tazos"),
        note:
          "A " +
          host +
          (many ? " ya no les" : " ya no le") +
          (dry
            ? " quedaban tiros para alcanzarte."
            : " alcanzaban los tazos de la mesa."),
      }
    : {
        title: dry ? "¡Se acabaron tus tiros!" : "¡Ya no te alcanzan!",
        line:
          (dry ? "¡Se acabaron tus tiros! " : "¡Ya no te alcanzan! ") +
          host +
          (many ? " ya ganaron" : " ya ganó"),
        note: dry
          ? "Ya no te quedaban tiros para alcanzar."
          : "Ya no te alcanzaban los tazos de la mesa.",
      };
}
// The end of a show, already settled in the save.
function aired(m, outcome, quit = false, silent = false) {
  const c = m.canal,
    // The other side by its team name: Las Chicas, Mugre y Pelusa.
    host = tv.team(c.ep),
    won = outcome === "next" || outcome === "prize",
    // The score as it stood; a tiebreak is told apart, never added in.
    {
      score: [a, b],
      tb,
      mangas,
    } = tv.tally(m),
    early = !quit && c.early != null && c.winner != null,
    said = (mangas ? "Mangas · " : "") + "Tú " + a + " · " + host + " " + b,
    score =
      '<div class="marcador" role="img" aria-label="' +
      said +
      (tb ? " · desempate " + tb[0] + "–" + tb[1] : "") +
      '"><span>Tú<b>' +
      a +
      "</b></span><i>–</i><span>" +
      host +
      "<b>" +
      b +
      "</b></span>" +
      (mangas
        ? "<em>Mangas</em>"
        : tb
          ? "<em>Desempate " + tb[0] + "–" + tb[1] + "</em>"
          : "") +
      "</div>" +
      (early && !mangas ? "<small>" + closing(m).note + "</small>" : ""),
    quote =
      '<small class="quote">' +
      host +
      ": “" +
      tv.say(m, won ? "lose" : "win") +
      "”</small>" +
      // Fase 64: an unused sponsor is never lost without a word.
      (m.back && state.canal.tour
        ? '<small class="kept">' +
          sponsorArt(m.back) +
          tv.ads[m.back].name +
          " no se llegó a usar: lo conservas.</small>"
        : "") +
      // Fase 67: the slot does not outlive its schedule (fase 68: said
      // short).
      (m.lost
        ? '<small class="kept">' +
          sponsorArt(m.lost) +
          tv.ads[m.lost].name +
          " se quedó sin usar.</small>"
        : "");
  // Beating Tito wins the whole schedule: that is said first, with the
  // guide all ticked, and only then comes the bag (fase 63).
  if (outcome === "prize") {
    const eps = tv.canalOf(state).prize?.eps;
    screen(
      "¡Ganaste el sábado!",
      score +
        quote +
        (eps ? schedule({ eps, at: eps.length }) : "") +
        "<small>Tu premio: el lenticular de uno de ellos.</small>",
      [["Abrir tu premio", prize, "gold"]],
    );
    // Fase 69: beating Tito is the end of the show: lights and an ovation.
    panel.classList.add("envivo");
    if (!silent) {
      feel("victory");
      applause(1, 2600);
    }
    return;
  }
  if (outcome === "next") {
    screen(
      early ? closing(m).title : "¡Ganaste!",
      score + quote + schedule(state.canal.tour),
      [
        ["Siguiente programa", nextUp, "gold"],
        ["Salir · tu programación se guarda", home, "small"],
      ],
    );
    if (!silent) feel("victory");
    return;
  }
  if (outcome === "rematch") {
    screen(
      quit ? "Te rendiste" : early ? closing(m).title : "Perdiste",
      // Fase 68: the Revancha button is the offer; no line explains it.
      score + quote,
      [
        ["Revancha", bumper, "gold"],
        ["Salir · tu programación se guarda", home, "small"],
      ],
    );
    if (!silent) feel("defeat");
    return;
  }
  screen("Se cortó la señal", lenti(null, "off") + score + quote, [
    ["Sintonizar otra vez", tvGuide, "gold"],
    ["Menú principal", home],
  ]);
  if (!silent) feel("defeat");
}
// The prize bag: the tazo was decided when Tito lost; opening only shows it.
function prize() {
  const c = tv.canalOf(state),
    d = state.bag.find((o) => o.uid === c.prize?.uid);
  if (!d) {
    c.prize = null;
    save();
    return home();
  }
  screen(
    "¡Tu premio!",
    '<small class="quote">Tito: “¡Recoge tu premio en las bolsas participantes!”</small>' +
      '<div class="bolsa"><div class="strip"><span class="rip"></span></div>' +
      "<div class=body><b>CANAL 99</b><small>TeleTazos · 1 pieza lenticular</small></div></div>" +
      "<small class=hint>Desliza el dedo sobre la tira para abrirla</small>",
    [["Saltar", () => unwrap(d), "small"]],
  );
  const strip = $(".bolsa .strip"),
    rip = $(".bolsa .rip");
  let from = null;
  strip.onpointerdown = (e) => {
    strip.setPointerCapture(e.pointerId);
    from = e.clientX;
  };
  strip.onpointermove = (e) => {
    if (from == null) return;
    const k = Math.min(1, Math.abs(e.clientX - from) / strip.clientWidth);
    rip.style.width = k * 100 + "%";
    if (k < 0.6) return;
    from = null;
    $(".bolsa").classList.add("open");
    sound(2, 0.5, 1.3);
    feel("tear");
    setTimeout(() => unwrap(d), 450);
  };
  strip.onlostpointercapture = () => {
    if (from != null) rip.style.width = "0";
    from = null;
  };
  // Keyboard: Enter on the strip opens it.
  strip.tabIndex = 0;
  strip.onkeydown = (e) => e.key === "Enter" && unwrap(d);
}
function unwrap(d) {
  const c = tv.canalOf(state),
    firstOpen = !c.prize.opened;
  c.prize.opened = true;
  save();
  const first = state.bag.filter((o) => o.id === d.id).length === 1;
  screen(
    names[d.id],
    lenti(d.id, "spin big") +
      "<small>" +
      (first ? "¡Nuevo en tu álbum! · " : "") +
      "Lenticular · solo sale en Canal 99</small>",
    tv.canalOf(state).memento?.shown === false
      ? [["Seguir", farewell, "gold"]]
      : [
          ["Ver en el álbum", () => inspect(d), "gold"],
          ["Sintonizar otra programación", tvGuide],
          ["Menú principal", home, "small"],
        ],
  );
  lentis();
  if (firstOpen) feel("reward");
}
// The farewell, once you have discovered all eight: the whole cast says
// goodbye, the tube shuts down to a white dot, and the Elenco is yours.
function farewell() {
  const byes = tv.SERIES.map((id) => {
    const show = Object.values(tv.shows).find((s) => s.id === id),
      // Teams say goodbye as a team.
      who = { 49: "Mugre y Pelusa", 50: "Las Chicas" }[id] ?? show.host;
    return (
      '<li><span class="who">' + who + "</span> “" + show.lines.bye + "”</li>"
    );
  }).join("");
  screen(
    "Fin de transmisión",
    '<small class="sabado">Canal 99 · Sábado 1999 · último corte</small>' +
      '<ul class="byes">' +
      byes +
      "</ul><small>Tito: “Gracias por ver toda la programación. Ahora sí… ¡a dormir!”</small>",
    [["Apagar la tele", tubeOff, "gold"]],
  );
}
function tubeOff() {
  const done = () => {
    tube.remove();
    keepsake();
  };
  const tube = document.createElement("div");
  tube.className = "tube";
  document.body.append(tube);
  sound(4, 0.3, 0.6);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  setTimeout(done, 1700);
}
function keepsake() {
  const c = tv.canalOf(state),
    d = state.bag.find((o) => o.uid === c.memento?.uid);
  const firstOpen = c.memento && !c.memento.shown;
  if (c.memento) c.memento.shown = true;
  save();
  if (!d) return home();
  screen(
    names[d.id],
    lenti(d.id, "spin big") +
      "<small>¡Nuevo en tu álbum! · Recuerdo de Canal 99 · Nunca se arriesga</small>",
    [
      ["Ver en el álbum", () => inspect(d), "gold"],
      ["Sintonizar otra programación", tvGuide],
      ["Menú principal", home, "small"],
    ],
  );
  lentis();
  if (firstOpen) feel("reward");
}
// One headline with one meaning: the collection in de a devis, the count in de a mentís.
function results(m, r, owned, silent = false) {
  const [a, b] = m.won.map((w) => w.length),
    net = r.gained.length - r.lost.length,
    group = (label, list, cls, note = () => "") =>
      list.length
        ? '<div class="haul ' +
          cls +
          '"><small>' +
          label +
          "</small><div>" +
          list.map((d) => token(d, note(d))).join("") +
          "</div></div>"
        : "";
  // The tazo worth looking at, as big as the vitrina: a new one first.
  const star = m.real
      ? (r.gained.find((d) => !owned.has(d.id)) ?? r.gained[0])
      : a > b
        ? m.won[0][0]
        : m.duo && b > a
          ? m.won[1][0]
          : null,
    hero = star
      ? '<div class="hero-win"><i class="front' +
        (star.holo ? " foil" : "") +
        (star.k === 2 ? " metal" : "") +
        '" style="background-image:url(' +
        url(star) +
        ')"></i><b>' +
        names[star.id] +
        "</b><small>" +
        (m.real
          ? (owned.has(star.id) ? "" : "¡Nuevo! · ") +
            finishName(star) +
            " · ahora es tuyo"
          : m.duo
            ? "Reta · nadie se lleva nada"
            : "De a mentís · no cambia de dueño") +
        "</small></div>"
      : "";
  const body = m.real
    ? "<small>" +
      (net > 0 ? "+" : "") +
      net +
      " en tu colección</small>" +
      group("Te llevas", r.gained, "won", (d) =>
        owned.has(d.id) ? "" : "¡Nuevo!",
      ) +
      group("Se llevó " + foe().name, r.lost, "lost") +
      group("Recuperaste", r.recovered, "") +
      group("Regresan a salvo", r.safe, "")
    : "<small>" +
      (star ? "" : (m.duo ? "Reta" : "De a mentís") + " · ") +
      named(0) +
      " " +
      a +
      " · " +
      named(1) +
      " " +
      b +
      "</small>" +
      group(m.duo ? "Volteó " + named(0) : "Volteaste", m.won[0], "won") +
      group("Volteó " + named(1), m.won[1], m.duo ? "won" : "lost");
  const lead = m.real ? -net : b - a,
    quote =
      '<small class="quote">' +
      foe().name +
      ": “" +
      line(m.rival ?? "lola", lead > 0 ? "win" : "lose", Math.random, m.real) +
      "”</small>";
  const gone =
    m.stranded &&
    '<small class="quote">Nadie volteó a ' +
      m.stranded +
      ": regresó a su dueño</small>";
  screen(
    m.quit
      ? "Abandonaste"
      : m.real
        ? net > 0
          ? "Ganaste"
          : net < 0
            ? "Perdiste"
            : "Tablas"
        : a === b
          ? "Empate"
          : a > b
            ? m.duo
              ? "Ganó " + named(0)
              : "Ganaste"
            : "Ganó " + named(1),
    hero +
      (m.record
        ? "<small>¡Récord! " + m.skill.best + " de un tiro</small>"
        : "") +
      (m.unlocks?.length
        ? "<small>" + medal +
          m.unlocks.at(-1) +
          (m.unlocks.length > 1 ? " · +" + (m.unlocks.length - 1) : "") +
          "</small>"
        : "") +
      body +
      (gone || "") +
      (lead && !m.duo ? quote : ""),
    [
      [
        m.real ? "Revancha" : "Otra",
        () => (m.duo ? reta(m.duo) : prepare(m.real, m.real, !m.real)),
        "gold",
      ],
      ["Menú principal", home],
    ],
  );
  piles();
  if (!silent) feel(m.quit ? "defeat" : resultCue(lead, m.duo));
}
function menu() {
  // Mid pile change the outcome is already saved: nothing to pause.
  if (shot || drag || airing) return;
  if (!match) return home();
  if (match.canal) return pause();
  screen("Pausa", "<small>Tres tazos por lado. Si volteas, repites.</small>", [
    [
      "Continuar",
      () => {
        panel.hidden = true;
        turnReady();
      },
      "gold",
    ],
    soundRow(menu),
    [
      match.real ? "Abandonar y ceder los restantes" : "Abandonar",
      () => {
        // De a devis: say what was handed over instead of vanishing to the menu.
        const m = match,
          owned = new Set(state.bag.map((d) => d.id)),
          r = finish(state, true);
        settleProgress(state, m, "quit");
        save();
        if (!m.real) return home();
        m.quit = true;
        results(m, r, owned);
      },
    ],
  ]);
}
// Canal 99: giving up a show is losing it. Leaving it for later is not
// (fase 63): the show waits, exactly as it stood, in state.canal.parked,
// apart from state.active so another mode can be played meanwhile without
// throwing it away. Canal 99 picks it up again.
function pause() {
  const show = tv.showing(state.canal.tour);
  // Fase 68: the one place for help on the air (the «?» and the SFX chip
  // used to sit over the table): the show's rule, then how it is won.
  screen(
    "Pausa",
    '<div class="regla"><b>La regla</b><small>' +
      show.rule +
      "</small>" +
      // Fase 69: Tito's three mangas, the one on now marked.
      (match.canal.tito
        ? repasoList(match.canal.tito.plan, match.canal.tito.manga)
        : "") +
      '<b class="como">Cómo se gana</b><small>' +
      tv.format(match.canal.ep) +
      "</small></div>",
    [
      [
        "Continuar",
        () => {
          panel.hidden = true;
          turnReady();
        },
        "gold",
      ],
      soundRow(pause),
      [
        "Salir y seguir después",
        () => {
          tv.canalOf(state).parked = match;
          state.active = match = null;
          save();
          home();
        },
      ],
      [
        tv.retry(state.canal.tour)
          ? "Rendirse · gastas la revancha"
          : "Rendirse · se corta la señal",
        () => {
          const m = match;
          state.active = match = null;
          const outcome = signOff(m, () => tv.lose(state));
          save();
          aired(m, outcome, true);
        },
      ],
    ],
  );
}
function propose() {
  if (!match || match.turn || shot) return;
  const won = match.won.map((w) => w.length);
  if (!restack(match.rival ?? "lola", won)) {
    match.declined = true;
    save();
    say("no");
    $("p").textContent = foe().name + " prefiere seguir así";
    $("#stack").hidden = true;
    return;
  }
  match.positions = null;
  board();
  say("yes");
  $("p").textContent = foe().name + " aceptó · Tu turno";
}
