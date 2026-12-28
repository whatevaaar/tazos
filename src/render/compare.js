import { discs } from "./discs.js";
import { finishes, updateLens } from "./finishes.js";
import { CY } from "../match/camera.js";
import { PACKED, MEMBER, names, twoTake, takeNames } from "../collection.js";
import { artKey, parseArtKey } from "../artkeys.js";

// Open Tazos.html#acabados. Use real game materials and the same projection.
// Rows: the four materials, the lenticular (Canal 99) and, since C5, the
// Eclipse (the Club's tazo), each two-take finish turning both ways.
export function compare(artwork, reverse, render = discs) {
  const root = document.createElement("div");
  root.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:#172331;color:#fff7dc;overflow:auto;font:18px sans-serif;text-align:center;touch-action:pan-y";
  document.body.append(root);
  const shadow = root.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>
    main{max-width:680px;margin:auto;padding:16px}
    h1{font-size:24px;margin:6px 0 16px;color:#ffcc55}
    label{display:grid;grid-template-columns:90px 1fr 58px;text-align:left;margin:8px 0}
    input{accent-color:#ffcc55;width:95%}output{text-align:right}
    canvas{width:100%;display:block} a{color:#8ff}
  </style><main><h1>Acabados · <span></span></h1>
  <label>Ángulo<input type="range" min="-180" max="180" value="10" step=".5"><output></output></label>
  <label>Giro<input type="range" min="-180" max="180" value="0"><output></output></label>
  <label>Diámetro<input type="range" min="32" max="156" value="132"><output></output></label>
  <label>Diseño<input type="range" min="0" max="${names.length - 1}" value="48"><output></output></label>
  <canvas></canvas><a href="./">Volver al juego</a></main>`;
  const canvas = shadow.querySelector("canvas"),
    ctx = canvas.getContext("2d"),
    inputs = [...shadow.querySelectorAll("input")],
    items = [0, 3, 2, 1, 0, 0, 0, 0].map((style, n) => ({
      b: { kind: style === 3 ? 0 : style },
      style,
      n,
    }));
  shadow.querySelector("a").onclick = (e) => {
    e.preventDefault();
    location.hash = "";
    location.reload();
  };
  let frame;
  function paint() {
    cancelAnimationFrame(frame);
    const [angle, spin, size, id] = inputs.map((el, n) => {
      el.nextElementSibling.textContent = el.value + ["°", "°", "px", ""][n];
      return +el.value;
    });
    shadow.querySelector("span").textContent = names[id];
    const w = canvas.clientWidth,
      row = Math.min(214, w / 2 + 24, size * 1.1 + 52),
      h = 4 * row,
      scale = Math.min(2, devicePixelRatio);
    if (!w) return;
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.scale(scale, scale);
    const rad = Math.PI / 360,
      unit = Math.min(size, w / 2 - 18) / 2;
    for (const item of items) {
      const { n, b, style } = item,
        a = (n % 2 && n > 3 ? -angle * 1.8 : angle) * rad,
        t = spin * rad;
      item.i = artKey({
        id: n >= 6 ? MEMBER : n >= 4 && !twoTake(id) ? PACKED : id,
        holo: style === 3,
      });
      item.slide = undefined;
      item.r =
        Math.min(size * (style === 1 ? 1.1 : 1), w / 2 - 18) / (2 * unit);
      b.translation = () => ({
        x: (w * (0.25 + 0.5 * (n % 2))) / unit,
        y: 0,
        z: ((Math.floor(n / 2) + 0.42) * row - h * CY) / (0.8 * unit),
      });
      b.rotation = () => ({
        x: Math.sin(a) * Math.cos(t),
        y: Math.cos(a) * Math.sin(t),
        z: Math.sin(a) * Math.sin(t),
        w: Math.cos(a) * Math.cos(t),
      });
    }
    if (updateLens(items.slice(4))) frame = requestAnimationFrame(paint);
    ctx.fillStyle = "#27394a";
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center";
    ctx.font = "bold 15px sans-serif";
    ctx.fillStyle = "#fff7dc";
    if (
      !render(ctx, items, w, h, unit, w / (2 * unit), 0, 0, artwork, reverse)
    ) {
      ctx.fillText("Esta vista requiere WebGL 2", w / 2, 50);
      return;
    }
    for (const { n, style, b, slide, i } of items)
      ctx.fillText(
        n < 4
          ? finishes[style].name
          : (n < 6 && !twoTake(id) ? names[PACKED] + " · " : "") +
              takeNames[twoTake(parseArtKey(i).id)] +
              (n % 2 ? " ↺ " : " ↻ ") +
              Math.round(slide * 100) +
              "%",
        b.translation().x * unit,
        (Math.floor(n / 2) + 0.94) * row,
      );
  }
  shadow.addEventListener("input", paint);
  window.addEventListener("resize", paint);
  paint();
}
