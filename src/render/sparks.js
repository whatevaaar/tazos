// What flies and flashes over the tazos: the dust of a hit, the «+1» of each
// flip and Canal 99's sponsors and powers going off. It keeps its own marks
// and asks for frames while any is alive.
import { sound } from "../fx/effects.js";

const INK = "#17211e",
  GOLD = "#ffd34d",
  ROUND = 7;
// Chalk dust where the shot lands: screen-space particles, gone in half a
// second. How many (more with the force, and more for a jumbo), their
// colours, speed (units), size and how flat they spread.
const DUST = {
  ms: 520,
  least: 8,
  more: 12,
  jumbo: 20,
  jitter: 0.6,
  speed: 0.6,
  push: 0.8,
  hard: 1.6,
  size: 2.5,
  grow: 3.5,
  alpha: 0.75,
  flat: 0.7,
  ease: 3,
};
const TONES = {
  plain: "#fff8e4",
  metal: "#c6e5ff",
  foil: ["#95fff1", "#ffc0fc", "#fff799"],
};
// "+1" and a ring over every tazo you flip, one after another (ms), a rising
// clink for each; from three on it is a big one.
const POP = {
  ms: 900,
  each: 180,
  many: 3,
  sweep: "#fff9bf",
  widths: { sweep: 9, multi: 6, one: 4 },
  rx: [0.9, 1.4],
  ry: [0.7, 1.1],
  fade: 2.5,
  size: 0.62,
  outline: 5,
  up: [0.8, 2.6],
  quick: 1.6,
};
const CLINK = { i: 4, v: 0.35, from: 1.5, step: 0.18, top: 5 },
  BIG = { v: 0.52, sweep: [1, 0.74], multi: [0, 1.15] };
// Canal 99 (fases 64 and 65), short and over the table: Dinamita's blast,
// Rayos X's gold ring where the shot lands exactly, Pegatodo's gum on the
// tazo it holds, Gallo's charge letting go and Rocco's bank. ms: how long.
// Dinamita and Pegatodo say their word over the table (canal99/instantes.js).
const MARKS = {
  boom: { ms: 750, text: "", color: "#ff7a1a", draw: boom },
  gold: { ms: 1100, text: "EXACTO", color: "#ffc400", draw: gold },
  gum: { ms: 1300, text: "", color: "#ff8fc6", draw: gum },
  zap: { ms: 900, text: "¡DESCARGA!", color: "#ffe14d", draw: zap },
  bank: { ms: 900, text: "¡REBOTE!", color: "#ff8a2b", draw: bank },
};
const LABEL = {
  size: 0.5,
  outline: 5,
  fade: 3,
  up: [0.9, 0.8],
  down: [1.1, 0.4],
};
// The lit fuse that trails Dinamita's throw: its length (frames), its size
// (units) and where it burns brightest.
const FUSE = {
  length: 16,
  alpha: 0.8,
  size: [0.12, 0.3],
  hot: 0.7,
  colors: ["#ff7a1a", "#ffe066"],
};
const BOOM = {
  waves: [
    ["#ff3b1f", 1],
    ["#ffb000", 0.65],
  ],
  width: 7,
  rx: [0.6, 2.6],
  ry: [0.5, 2],
};
const RING = {
  fade: 2.5,
  color: "#ffc400",
  shadow: "#ffe680",
  blur: 12,
  sizes: [1, 1.35],
  width: 3.5,
  rx: 0.55,
  ry: 0.44,
};
const BOLT = {
  color: "#ffe14d",
  shadow: "#fff3a0",
  blur: 10,
  width: 4,
  r: [0.6, 2.4],
  points: 18,
  dent: 0.82,
  flat: 0.8,
};
const SPARK = { color: "#ff8a2b", width: 4, rays: 6, l: [0.3, 0.8], in: 0.4 };
const GUM = {
  fade: 3,
  color: "#ff6fb5",
  width: 3,
  strands: 5,
  turn: 7,
  from: 0.4,
  l: 0.5,
  wave: 3,
  flat: 0.7,
  rx: 0.42,
  ry: 0.32,
};

// Each mark, k of the way through its life, at (x, y); S: one world unit.
function boom(c, x, y, S, k) {
  for (const [color, f] of BOOM.waves) {
    c.globalAlpha = 1 - k;
    c.strokeStyle = color;
    c.lineWidth = BOOM.width * (1 - k);
    c.beginPath();
    c.ellipse(
      x,
      y,
      S * (BOOM.rx[0] + BOOM.rx[1] * k * f),
      S * (BOOM.ry[0] + BOOM.ry[1] * k * f),
      0,
      0,
      ROUND,
    );
    c.stroke();
  }
}
function gold(c, x, y, S, k) {
  c.globalAlpha = Math.min(1, RING.fade * (1 - k));
  c.strokeStyle = RING.color;
  c.shadowColor = RING.shadow;
  c.shadowBlur = RING.blur;
  for (const f of RING.sizes) {
    c.lineWidth = RING.width;
    c.beginPath();
    c.ellipse(x, y, S * RING.rx * f, S * RING.ry * f, 0, 0, ROUND);
    c.stroke();
  }
}
// A jagged gold ring bursting out from the hit.
function zap(c, x, y, S, k) {
  c.globalAlpha = 1 - k;
  c.strokeStyle = BOLT.color;
  c.shadowColor = BOLT.shadow;
  c.shadowBlur = BOLT.blur;
  c.lineWidth = BOLT.width;
  const r = S * (BOLT.r[0] + BOLT.r[1] * k);
  c.beginPath();
  for (let i = 0; i <= BOLT.points; i++) {
    const a = (i / BOLT.points) * Math.PI * 2,
      f = i % 2 ? BOLT.dent : 1;
    c[i ? "lineTo" : "moveTo"](
      x + Math.cos(a) * r * f,
      y + Math.sin(a) * r * f * BOLT.flat,
    );
  }
  c.stroke();
}
// A spark where the launcher met the wall.
function bank(c, x, y, S, k) {
  c.globalAlpha = 1 - k;
  c.strokeStyle = SPARK.color;
  c.lineWidth = SPARK.width;
  for (let i = 0; i < SPARK.rays; i++) {
    const a = (i / SPARK.rays) * Math.PI * 2,
      l = S * (SPARK.l[0] + SPARK.l[1] * k);
    c.beginPath();
    c.moveTo(x + Math.cos(a) * l * SPARK.in, y + Math.sin(a) * l * SPARK.in);
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
}
// A pink blob with strands stretching off it.
function gum(c, x, y, S, k) {
  c.globalAlpha = Math.min(1, GUM.fade * (1 - k));
  c.fillStyle = GUM.color;
  c.strokeStyle = GUM.color;
  c.lineWidth = GUM.width;
  for (let i = 0; i < GUM.strands; i++) {
    const a = (i / GUM.strands) * GUM.turn + GUM.from,
      l = S * (GUM.l + GUM.l * Math.sin(k * GUM.wave + i));
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * GUM.flat);
    c.stroke();
  }
  c.beginPath();
  c.ellipse(x, y, S * GUM.rx, S * GUM.ry, 0, 0, ROUND);
  c.fill();
}

// view: src/render/view.js. host = {
//   render()   draws the table (and so paint(), below)
//   flying()   a shot is in the air: its own loop draws
//   roof()     the lowest edge of the HUD
//   reduce     the reduced motion media query
// }
export function createSparks(view, { render, flying, roof, reduce }) {
  const { project } = view;
  let puffs = [],
    pops = [],
    marks = [],
    fuse = null,
    until = 0;
  // Draws until t; one loop for everything alive. While a shot flies, its own
  // loop draws and this one only waits: if it stopped, what is still alive
  // when the shot lands would stay painted on the table.
  function animate(t) {
    const running = until > performance.now();
    until = Math.max(until, t);
    if (running) return;
    const tick = () => {
      if (!flying()) render();
      if (performance.now() < until) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function dust(at, strength, kind, foil) {
    const now = performance.now(),
      n = Math.round(
        DUST.least + (kind === 1 ? DUST.jumbo : DUST.more) * strength,
      );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * DUST.jitter;
      puffs.push({
        color: foil
          ? TONES.foil[i % TONES.foil.length]
          : kind === 2
            ? TONES.metal
            : TONES.plain,
        at,
        t: now,
        a,
        v: DUST.speed + Math.random() * (DUST.push + DUST.hard * strength),
        r: DUST.size + Math.random() * DUST.grow,
      });
    }
  }
  // points: where each flipped tazo lay, on screen. sweep: the whole table.
  function celebrate(points, sweep = false) {
    if (!points.length) return;
    const multi = points.length >= POP.many,
      now = performance.now();
    if (multi) {
      const [i, rate] = sweep ? BIG.sweep : BIG.multi;
      sound(i, BIG.v, rate);
    }
    points.forEach(([x, y], j) => {
      pops.push({ x, y, sweep, multi, t: now + j * POP.each });
      setTimeout(
        () =>
          sound(
            CLINK.i,
            CLINK.v,
            CLINK.from + CLINK.step * Math.min(j, CLINK.top),
          ),
        j * POP.each,
      );
    });
    animate(now + POP.each * points.length + POP.ms);
  }
  function mark(kind, at) {
    const now = performance.now();
    marks.push({ kind, at, t: now });
    animate(now + MARKS[kind].ms);
  }

  function paintDust(c, now) {
    puffs = puffs.filter((p) => now - p.t < DUST.ms);
    for (const p of puffs) {
      const k = (now - p.t) / DUST.ms,
        [x, y] = project(p.at),
        d = view.S * p.v * (1 - (1 - k) ** DUST.ease);
      c.globalAlpha = DUST.alpha * (1 - k);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(
        x + Math.cos(p.a) * d,
        y + Math.sin(p.a) * d * DUST.flat,
        p.r * (1 + k),
        0,
        ROUND,
      );
      c.fill();
    }
  }
  function paintPops(c, now) {
    const { S } = view,
      { widths, rx, ry, up } = POP;
    pops = pops.filter((p) => now - p.t < POP.ms);
    for (const p of pops) {
      const k = (now - p.t) / POP.ms;
      if (k < 0) continue;
      c.globalAlpha = 1 - k;
      c.strokeStyle = p.sweep ? POP.sweep : GOLD;
      c.lineWidth =
        (p.sweep ? widths.sweep : p.multi ? widths.multi : widths.one) *
        (1 - k);
      c.beginPath();
      c.ellipse(
        p.x,
        p.y,
        S * (rx[0] + rx[1] * k),
        S * (ry[0] + ry[1] * k),
        0,
        0,
        ROUND,
      );
      c.stroke();
      c.globalAlpha = Math.min(1, (1 - k) * POP.fade);
      c.font = Math.round(S * POP.size) + "px Anton, sans-serif";
      c.textAlign = "center";
      c.lineWidth = POP.outline;
      c.strokeStyle = INK;
      const y = p.y - S * (up[0] + up[1] * Math.min(1, k * POP.quick));
      c.strokeText("+1", p.x, y);
      c.fillStyle = GOLD;
      c.fillText("+1", p.x, y);
    }
    c.globalAlpha = 1;
  }
  function paintFuse(c) {
    const [small, more] = FUSE.size;
    fuse.forEach(([x, y], i) => {
      const k = (i + 1) / fuse.length;
      c.globalAlpha = FUSE.alpha * k;
      c.fillStyle = FUSE.colors[k > FUSE.hot ? 1 : 0];
      c.beginPath();
      c.arc(x, y, view.S * (small + more * k), 0, ROUND);
      c.fill();
    });
  }
  function paintMarks(c, now) {
    const { S } = view;
    marks = marks.filter((m) => now - m.t < MARKS[m.kind].ms);
    for (const m of marks) {
      const { ms, text, color, draw } = MARKS[m.kind],
        k = (now - m.t) / ms,
        [x, y] = project(m.at),
        soon = Math.min(1, k * 2);
      c.save();
      draw(c, x, y, S, k);
      c.globalAlpha = Math.min(1, LABEL.fade * (1 - k));
      c.font = Math.round(S * LABEL.size) + "px Anton, sans-serif";
      c.textAlign = "center";
      c.lineWidth = LABEL.outline;
      c.shadowBlur = 0;
      c.strokeStyle = INK;
      let ty = y - S * (LABEL.up[0] + LABEL.up[1] * soon);
      // Fase 67: Rocco's wall is at the top of the picture, and «¡REBOTE!»
      // rose over the scoreboard: past the header it reads under the spark.
      if (ty - S * LABEL.size < roof())
        ty = y + S * (LABEL.down[0] + LABEL.down[1] * soon);
      c.strokeText(text, x, ty);
      c.fillStyle = color;
      c.fillText(text, x, ty);
      c.restore();
    }
    c.globalAlpha = 1;
  }
  return {
    ...{ dust, celebrate, mark },
    // Cereales Dinamita: the fuse is lit as it leaves the hand and goes out,
    // true if it was burning, on the first piece it meets or as it lands.
    light: () => (fuse = []),
    snuff() {
      const lit = !!fuse;
      fuse = null;
      return lit;
    },
    // Everything alive, over the tazos. shot: the body in flight, if any.
    paint(c, shot) {
      const now = performance.now();
      paintDust(c, now);
      paintPops(c, now);
      if (fuse && shot?.isEnabled()) {
        fuse.push(project(shot.translation()));
        if (fuse.length > FUSE.length) fuse.shift();
      }
      if (fuse && !reduce.matches) paintFuse(c);
      paintMarks(c, now);
    },
  };
}
