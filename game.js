import { lab, ready, dt, types, normal } from "./physics.js";
const $ = (s) => document.querySelector(s),
  cv = $("canvas"),
  c = cv.getContext("2d"),
  img = $("img"),
  buttons = [...document.querySelectorAll("footer button")];
let W,
  H,
  S,
  X,
  Z,
  game,
  shot,
  kind = 0,
  count = 0,
  elapsed = 0,
  texture,
  started = false;
function resize() {
  W = cv.clientWidth;
  H = cv.clientHeight;
  const d = Math.min(2, devicePixelRatio);
  cv.width = W * d;
  cv.height = H * d;
  c.scale(d, d);
  texture = document.createElement("canvas");
  texture.width = W;
  texture.height = H;
  let g = texture.getContext("2d");
  for (let i = 0; i < W * H * 0.45; i++) {
    g.fillStyle = Math.random() < 0.5 ? "#0002" : "#fff1";
    g.fillRect(Math.random() * W, Math.random() * H, Math.random() * 2, 1);
  }
  g.strokeStyle = "#fff5dd55";
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    g.ellipse(
      W * 0.5,
      H * 0.388,
      W * 0.4 + Math.random() * 4,
      W * 0.3 + Math.random() * 3,
      -0.06,
      i * 0.47,
      i * 0.47 + 0.37 + Math.random() * 0.15,
    );
    g.lineWidth = 1 + Math.random() * 2;
    g.stroke();
  }
}
function fit() {
  X = Z = 0;
  S = W * 0.137;
  if (!game.pieces.length) return;
  const pts = game.pieces.map((b) => b.translation());
  const xs = pts.map((q) => q.x),
    zs = pts.map((q) => q.z);
  X = (Math.min(...xs) + Math.max(...xs)) / 2;
  Z = (Math.min(...zs) + Math.max(...zs)) / 2;
  S = Math.min(
    S,
    (W * 0.94) / (Math.max(...xs) - Math.min(...xs) + 2.4),
    (H * 0.46) / (Math.max(...zs) - Math.min(...zs) + 2.4),
  );
}
function project(q) {
  return [W / 2 + (q.x - X) * S, H * 0.39 + ((q.z - Z) * 0.8 - q.y * 0.6) * S];
}
function draw(x, y, r, i, b) {
  const {
    x: a,
    y: h,
    z: j,
    w: k,
  } = b?.rotation() || { x: 0, y: 0, z: 0, w: 1 };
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
    c.fillStyle = n > 0 ? ["#246d74", "#dd9721", "#696873"][i] : "#fff2cd";
    c.fill();
    if (!n) {
      c.clip();
      if (!b || normal(b) > 0)
        c.drawImage(img, i * 400 + 5, 5, 390, 390, -r, -r, 2 * r, 2 * r);
      else {
        c.scale(1, -1);
        c.fillStyle = "#222b32";
        c.fillRect(-r, -r, r * 2, r * 2);
        c.fillStyle = "#ffce44";
        c.font = r * 0.45 + "px Anton";
        c.textAlign = "center";
        c.fillText("TAZOS", 0, r * 0.18);
      }
      c.strokeStyle = "#fff9";
      c.lineWidth = r * 0.035;
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}
function render() {
  c.clearRect(0, 0, W, H);
  c.drawImage(texture, 0, 0);
  let list = game.pieces.map((b, i) => ({ b, i: (i + 2) % 3, r: 1 }));
  if (shot?.isEnabled()) list.push({ b: shot, i: kind, r: types[kind][0] });
  for (let { b, r } of list) {
    let q = b.translation();
    let [x, y] = project({ ...q, y: 0 });
    c.beginPath();
    c.ellipse(x + S * 0.1, y + S * 0.1, S * r, S * r * 0.8, 0, 0, 7);
    c.fillStyle = "#0005";
    c.shadowBlur = 12;
    c.shadowColor = "black";
    c.fill();
    c.shadowBlur = 0;
  }
  list.sort((a, b) => a.b.translation().y - b.b.translation().y);
  for (let { b, r, i } of list) draw(...project(b.translation()), r * S, i, b);
  if (!shot) draw(W / 2, H * 0.742, W * 0.124 * types[kind][0], kind);
}
function status() {
  $("output").innerText =
    "TIROS  " +
    count +
    "\nVOLTEADOS  " +
    game.pieces.filter((b) => normal(b) < 0).length +
    " / 5";
}
function reset() {
  game?.w.free();
  game = lab();
  shot = null;
  count = 0;
  fit();
  status();
  render();
}
function launch(x, z, p, a) {
  if (shot) return;
  shot = game.shoot(kind, x, z, p, a);
  elapsed = 0;
  count++;
  let last = performance.now(),
    acc = 0,
    local = shot;
  function frame(now) {
    if (local !== shot) return;
    acc += Math.min(0.05, (now - last) / 1000);
    last = now;
    while (acc >= dt) {
      game.advance();
      elapsed += dt;
      acc -= dt;
    }
    if (elapsed > 1.1 && shot.isEnabled()) shot.setEnabled(false);
    if (
      elapsed > 1.15 &&
      (game.pieces.every(
        (d) =>
          Math.hypot(...Object.values(d.linvel())) < 0.1 &&
          Math.hypot(...Object.values(d.angvel())) < 0.1,
      ) ||
        elapsed > 4)
    ) {
      game.w.removeRigidBody(shot);
      shot = null;
      fit();
      status();
    } else requestAnimationFrame(frame);
    render();
  }
  requestAnimationFrame(frame);
}
Promise.all([ready, img.decode(), document.fonts.ready]).then(() => {
  resize();
  reset();
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (shot) return;
        kind = i;
        buttons.forEach((el) => el.setAttribute("aria-pressed", el === b));
        render();
      }),
  );
  buttons[0].click();
  $("#reset").onclick = reset;
  window.onresize = () => {
    resize();
    fit();
    render();
  };
  cv.onpointerdown = () => launch(0, 0, 0.7, 0);
});
