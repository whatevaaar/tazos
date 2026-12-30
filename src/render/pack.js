// A torn pack pours its tazos onto the floor. Real physics (the table's own
// gravity and discs) drives DOM discs drawn in 3D, so the art stays large.
import { compas } from "../cuadro.js";
import { tumble, normal } from "../match/physics.js";
import { still } from "../match/flight.js";

const EDGE = ["#246d74", "#dd9721", "#696873"];
const THICK = 0.068;

// Rapier is y-up; the floor plane in CSS is x right, y toward the viewer,
// z out of the floor. Swapping y and z maps one onto the other.
function place(b, S) {
  const { x, y, z, w } = b.rotation(),
    t = b.translation(),
    m = [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ],
    p = [0, 2, 1],
    r = (i, j) => m[p[i]][p[j]];
  return (
    "matrix3d(" +
    [
      r(0, 0),
      r(1, 0),
      r(2, 0),
      0,
      r(0, 1),
      r(1, 1),
      r(2, 1),
      0,
      r(0, 2),
      r(1, 2),
      r(2, 2),
      0,
      t.x * S,
      t.z * S,
      t.y * S,
      1,
    ]
      .map((v) => +v.toFixed(4))
      .join(",") +
    ")"
  );
}

// list: [{ kind, r, front, back, metal, holo }]. Returns the live scene.
// onFace(i) fires once a piece lies still face up.
export function pour(plane, list, { onImpact, onFace, instant, rand }) {
  // Layout size, not the tilted box on screen.
  const width = plane.offsetWidth,
    S = Math.min(width * 0.16, 64),
    hx = width / 2 / S - 0.15,
    hz = plane.offsetHeight / 2 / S - 0.15,
    world = tumble(
      list.map((d) => d.kind),
      hx,
      hz,
      rand,
    );
  const els = list.map((d, i) => {
    const size = 2 * d.r * S,
      t = THICK * S,
      shade = document.createElement("u"),
      el = document.createElement("button");
    shade.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`;
    el.className = "tz" + (d.metal ? " metal" : "");
    el.dataset.i = i;
    el.setAttribute("aria-label", "Chapa " + (i + 1));
    el.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`;
    el.innerHTML =
      [-t, -t / 3, t / 3, t]
        .map(
          (z) =>
            `<b style="background:${EDGE[d.kind]};transform:translateZ(${z.toFixed(1)}px)"></b>`,
        )
        .join("") +
      `<i class="front${d.holo ? " foil" : ""}" style="background-image:url(${d.front});transform:translateZ(${(t + 0.5).toFixed(1)}px)"></i>` +
      `<i class="back" style="background-image:url(${d.back});transform:rotateX(180deg) translateZ(${(t + 0.5).toFixed(1)}px)"></i>`;
    plane.append(shade, el);
    return { el, shade };
  });
  let raf = 0,
    gone = false,
    rest = 0,
    clock = 0;
  const fall = world.pieces.map(() => 0),
    lean = world.pieces.map(() => 0),
    told = new Set();
  // Still pieces report their face; one left leaning on its edge gets a nudge,
  // as a hand would give it.
  function look() {
    world.pieces.forEach((b, i) => {
      const n = normal(b),
        slow = Math.hypot(...Object.values(b.linvel())) < 1.5;
      if (Math.abs(n) >= 0.8 || !slow) lean[i] = 0;
      else if (++lean[i] > 10) {
        lean[i] = 0;
        world.nudge(b);
      }
      if (!still(b)) return;
      if (n > 0.8 && !told.has(i)) {
        told.add(i);
        onFace?.(i);
      }
    });
  }
  function draw() {
    world.pieces.forEach((b, i) => {
      const q = b.translation();
      els[i].el.style.transform = place(b, S);
      els[i].shade.style.transform =
        `translate3d(${(q.x + 0.08 * q.y) * S}px,${(q.z + 0.05 * q.y) * S}px,0.5px) scale(${1 + q.y * 0.06})`;
      els[i].shade.style.opacity = Math.max(0.15, 0.55 - q.y * 0.05);
    });
  }
  // A sixtieth of a second of the fall; true once it is over.
  function advance() {
    for (let k = 0; k < 4; k++) {
      world.step();
      world.pieces.forEach((b, i) => {
        const vy = b.linvel().y;
        if (fall[i] < -9 && vy > -2) onImpact?.(i, -fall[i]);
        fall[i] = vy;
      });
    }
    clock += 4;
    draw();
    look();
    const flat = world.pieces.every((b) => Math.abs(normal(b)) >= 0.8);
    rest = flat && world.pieces.every(still) ? rest + 1 : 0;
    return rest > 12 || clock > 240 * 12;
  }
  let beat;
  function tick(now) {
    if (!plane.isConnected) return stop();
    let done = false;
    for (let n = beat(now); n > 0 && !done; n--) done = advance();
    if (done) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function run() {
    rest = clock = 0;
    if (instant) {
      const done = () =>
        world.pieces.every((b) => still(b) && Math.abs(normal(b)) >= 0.8);
      while (clock < 240 * 12 && !(clock > 60 && done())) {
        world.step();
        if (++clock % 4 === 0) look();
      }
      draw();
      look();
    } else if (!raf) {
      beat = compas();
      raf = requestAnimationFrame(tick);
    }
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (!gone) world.w.free();
    gone = true;
  }
  draw();
  run();
  return {
    els: els.map((e) => e.el),
    faceUp: (i) => normal(world.pieces[i]) > 0,
    hop(i) {
      world.hop(world.pieces[i]);
      run();
    },
    stop,
  };
}
// Where a label goes: as close as it can to under its tazo, inside the box,
// never over another label. Candidates are the wanted spot and every slot
// beside, above or below a placed label; the nearest free one wins. With no
// free slot at all, the one that covers the least. x is the centre, y the top.
export function spot(want, size, others, box, gap = 4) {
  const { w, h } = size,
    clampX = (x) => Math.min(Math.max(x, w / 2 + gap), box.w - w / 2 - gap),
    clampY = (y) => Math.min(Math.max(y, 0), box.h - h - gap),
    xs = [
      want.x,
      ...others.flatMap((o) => [
        o.x - (o.w + w) / 2 - gap,
        o.x + (o.w + w) / 2 + gap,
      ]),
    ],
    ys = [want.y, ...others.flatMap((o) => [o.y + o.h + gap, o.y - h - gap])],
    cover = (x, y) =>
      others.reduce(
        (sum, o) =>
          sum +
          Math.max(
            0,
            Math.min(x + w / 2, o.x + o.w / 2) -
              Math.max(x - w / 2, o.x - o.w / 2) +
              gap,
          ) *
            Math.max(0, Math.min(y + h, o.y + o.h) - Math.max(y, o.y) + gap),
        0,
      );
  let best = null;
  for (const cx of xs)
    for (const cy of ys) {
      const x = clampX(cx),
        y = clampY(cy),
        // Rounded: a hair of float error is not an overlap.
        score = [Math.round(cover(x, y)), Math.hypot(x - want.x, y - want.y)];
      if (
        !best ||
        score[0] < best.score[0] ||
        (score[0] === best.score[0] && score[1] < best.score[1])
      )
        best = { x, y, score };
    }
  return { x: best.x, y: best.y };
}
