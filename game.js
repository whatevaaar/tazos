import { discs } from "./discs.js";
function paint(c, i) {
  c.drawImage(img, i * 400 + 5, 5, 390, 390, 0, 0, 384, 384);
}
import { cue, sound, unlock, toggle } from "./effects.js";
let sinceImpact = Infinity,
  freeze = 0,
  kick = 0,
  nextSound = 0;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
function feedback(event, impulse, k) {
  const strength = Math.min(1, impulse / 65);
  if (["fall", "roll", "slide"].includes(event)) {
    if (performance.now() > nextSound) {
      sound(cue(event, k), Math.min(0.42, strength * 1.4));
      nextSound = performance.now() + 175;
    }
    return;
  }
  sound(cue(event, k), 0.25 + 0.65 * strength, k === 1 ? 0.8 : 1);
  if (!reduce.matches && event === "hit") {
    sinceImpact = 0;
    freeze = 0.026 * strength;
    kick = 4 * strength;
    navigator.vibrate?.(Math.round(18 * strength));
  }
}
import { follow, turn, rotateFace } from "./camera.js";
let yaw = 0,
  orbit = null;
import { still } from "./flight.js";
let held;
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
  drag = null,
  target = null;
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
}
function circle() {
  const g = c;
  g.save();
  g.translate(W * 0.5 - X * S, H * 0.39 - Z * S * 0.8);
  g.scale(S, S);
  g.strokeStyle = "#fff5dd55";
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    g.ellipse(0, 0, 3, 2.4, -0.06, i * 0.47, i * 0.47 + 0.37 + 0.05);
    g.lineWidth = 1.8 / S;
    g.stroke();
  }
  g.restore();
}
function fit() {
  X = Z = 0;
  S = W * 0.137;
  if (!game.pieces.length) return;
  const pts = game.pieces.map((b) => turn(b.translation(), yaw));
  const xs = pts.map((q) => q.x),
    zs = pts.map((q) => q.z);
  X = (Math.min(...xs) + Math.max(...xs)) / 2;
  Z = (Math.min(...zs) + Math.max(...zs)) / 2;
  S = Math.min(
    S,
    (W * 0.94) / (Math.max(...xs) - Math.min(...xs) + 2.9),
    (H * 0.46) / (Math.max(...zs) - Math.min(...zs) + 2.9),
  );
}
function project(point) {
  const q = turn(point, yaw);
  return [W / 2 + (q.x - X) * S, H * 0.39 + ((q.z - Z) * 0.8 - q.y * 0.6) * S];
}
function draw(x, y, r, i, b) {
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
    c.fillStyle =
      n > 0 ? ["#246d74", "#dd9721", "#696873"][b?.kind ?? kind] : "#fff2cd";
    c.fill();
    if (!n) {
      c.clip();
      if (A * D - B * C > 0)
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
      if ((b?.kind ?? kind) === 2) {
        const sheen = c.createLinearGradient(-r, -r, r, r);
        ["#17243a55", "#fff0", "#ffffff66", "#fff0", "#839fbb44"].forEach(
          (color, i) => sheen.addColorStop(i / 4, color),
        );
        c.fillStyle = sheen;
        c.fillRect(-r, -r, r * 2, r * 2);
        c.strokeStyle = "#cad2dd";
        c.lineWidth = r * 0.105;
        c.stroke();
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
  circle();
  let list = game.pieces.map((b, i) => ({
    b,
    i: match?.table[i].id ?? (i + 2) % 3,
    r: types[b.kind][0],
  }));
  if (shot?.isEnabled()) list.push({ b: shot, i: kind, r: types[kind][0] });
  for (let { b, r } of list) {
    let q = b.translation();
    let [x, y] = project({ ...q, y: 0 });
    c.beginPath();
    c.ellipse(
      x + S * (0.06 + q.y * 0.09),
      y + S * (0.07 + q.y * 0.04),
      S * r,
      S * r * 0.8,
      0,
      0,
      7,
    );
    c.fillStyle = "#0005";
    c.shadowBlur = Math.min(40, 4 + q.y * 10);
    c.shadowColor = "black";
    c.fill();
    c.shadowBlur = 0;
  }
  const depth = (b) => {
    const q = turn(b.translation(), yaw);
    return 0.8 * q.y + 0.6 * q.z;
  };
  list.sort((a, b) => depth(a.b) - depth(b.b));
  if (!shot) {
    const a = target?.angle || 0,
      h = drag ? hand.tilt / 2 : 0;
    const pos = turn(
      {
        x: X + (origin() - W / 2) / S,
        y: 12,
        z: Z + (((0.742 - 0.39) * H) / S + 7.2) / 0.8,
      },
      -yaw,
    );
    if (!held || held.kind !== kind) {
      if (held) game.w.removeRigidBody(held);
      held = game.hold(kind, pos);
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
    list.push({ b: held, r: types[kind][0], i: kind });
  }
  if (!discs(c, list, W, H, S, X, Z, yaw, paint))
    for (let { b, r, i } of list)
      draw(...project(b.translation()), r * S, i, b);
  if (target) guide();
}
function status() {
  if (match) {
    $("output").innerText =
      "TÚ " +
      match.won[0].length +
      " · LOLA " +
      match.won[1].length +
      "\nMESA " +
      match.table.length;
    return;
  }
  $("output").innerText =
    "TIROS  " +
    count +
    "\nVOLTEADOS  " +
    game.pieces.filter((b) => normal(b) < 0).length +
    " / 5";
}
function reset() {
  yaw = 0;
  sinceImpact = Infinity;
  freeze = kick = 0;
  cv.style.transform = "";
  orbit = null;
  $("p").textContent = "Gira arriba · Lanza desde abajo";
  drag = target = null;
  held = null;
  game?.w.free();
  game = match
    ? lab(
        match.table.length,
        match.table.map((d) => d.k),
        feedback,
      )
    : lab(5, [1, 0, 2, 0, 0], feedback);
  shot = null;
  count = 0;
  fit();
  status();
  render();
}
function launch(x, z, p, a, tilt) {
  if (shot) return;
  $("#stack").hidden = true;
  $("p").textContent = "";
  const pt = turn({ x, z }, -yaw);
  shot = game.shoot(kind, pt.x, pt.z, p, a + yaw, tilt, held);
  held = null;
  const q = shot.rotation(),
    cs = Math.cos(yaw / 2),
    sn = Math.sin(yaw / 2);
  shot.setRotation(
    {
      x: q.x * cs + q.z * sn,
      y: -q.w * sn,
      z: q.z * cs - q.x * sn,
      w: q.w * cs,
    },
    true,
  );

  elapsed = 0;
  count++;
  let last = performance.now(),
    acc = 0,
    local = shot;
  function frame(now) {
    if (local !== shot) return;
    const delta = Math.min(0.05, (now - last) / 1000);
    if (freeze > 0) {
      freeze = Math.max(0, freeze - delta);
      last = now;
      return requestAnimationFrame(frame);
    }
    kick *= 0.58;
    cv.style.transform = kick > 0.1 ? "translateY(" + kick + "px)" : "";
    acc += delta;
    last = now;
    while (acc >= dt) {
      game.advance();
      elapsed += dt;
      acc -= dt;
      if (freeze > 0) break;
    }
    const old = [X, Z, S];
    fit();
    sinceImpact += delta;
    const f = follow(delta, sinceImpact);
    [X, Z, S] = [X, Z, S].map((v, i) => old[i] + (v - old[i]) * f);
    if (elapsed > 0.42 && shot.isEnabled() && still(shot)) {
      shot.setEnabled(false);
      elapsed = 0;
    }
    if (!shot.isEnabled() && elapsed > 0.16 && game.pieces.every(still)) {
      game.w.removeRigidBody(shot);
      shot = null;
      fit();
      status();
      if (match) settle();
      else $("p").textContent = "Desliza para otro tiro";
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
        if (shot || drag) return;
        kind = i;
        buttons.forEach((el) => el.setAttribute("aria-pressed", el === b));
        render();
      }),
  );
  buttons[0].click();
  $("#mute").onclick = () => {
    const on = toggle();
    $("#mute").textContent = on ? "SFX" : "OFF";
    $("#mute").setAttribute(
      "aria-label",
      on ? "Silenciar sonido" : "Activar sonido",
    );
  };
  $("#reset").onclick = reset;
  $("#home").onclick = menu;
  $("#stack").onclick = propose;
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
  if (location.hash !== "#practica") home();
  window.onresize = () => {
    cancel();
    resize();
    fit();
    render();
  };
  cv.onpointerdown = (e) => {
    if (match?.turn || shot || drag || !e.isPrimary || e.button !== 0) return;
    if (e.clientY < H * 0.54) {
      orbit = { id: e.pointerId, x: e.clientX, yaw };
      cv.setPointerCapture(e.pointerId);
      $("p").textContent = "Gira la vista";
      return;
    }
    unlock();
    drag = anchor = e;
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
        Z + (t.y - H * 0.39) / (0.8 * S),
        t.power,
        t.angle,
        t.tilt,
      );
  };
  cv.onpointercancel = cv.onlostpointercapture = (e) => {
    if (e.pointerId === drag?.pointerId || orbit?.id === e.pointerId) cancel();
  };
  window.onblur = cancel;
  window.onkeydown = (e) => {
    if (e.key === "Escape") cancel();
  };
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
  orbit = null;
  drag = target = null;
  $("p").textContent = shot ? "" : "Gira arriba · Lanza desde abajo";
  render();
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
    { x: X + (x - W / 2) / S, z: Z + (y - H * 0.39) / (0.8 * S) },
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
import { round, take, cpu } from "./rules.js";
let match, timer;
const panel = $("section");
function screen(title, body, actions) {
  clearTimeout(timer);
  panel.hidden = false;
  panel.innerHTML = "<h1>" + title + "</h1>" + body;
  for (const [text, fn, cls] of actions) {
    const b = document.createElement("button");
    b.textContent = text;
    b.className = cls || "";
    b.onclick = fn;
    panel.append(b);
  }
}
function home() {
  $("#stack").hidden = true;
  match = null;
  screen("TAZOS", "<small>GEN I　/　LA BANQUETA</small>", [
    ["De a mentís", () => start(false), "gold"],
    ["Práctica libre", () => board()],
  ]);
}
function start(real) {
  const mine = [0, 1, 2].map((id) => ({ id, k: 0 })),
    theirs = [1, 0, 2].map((id) => ({ id, k: 0 }));
  match = round(mine, theirs, real);
  board();
}
function board() {
  panel.hidden = true;
  $("footer").hidden = !!match;
  $("#reset").hidden = !!match;
  kind = 0;
  buttons.forEach((el, i) => el.setAttribute("aria-pressed", i === 0));
  reset();
  if (match) turnReady();
}
function turnReady() {
  status();
  $("#stack").hidden = !!match.turn || match.table.length < 2;
  $("p").textContent = match.turn
    ? "Lola prepara el tiro…"
    : "Tu turno · Desliza hacia arriba";
  if (match.turn)
    timer = setTimeout(() => {
      const coords = game.pieces.map((b) => turn(b.translation(), yaw));
      launch(...cpu(coords));
    }, 850);
}
function settle() {
  const ids = game.pieces.flatMap((b, i) => (normal(b) < 0 ? [i] : []));
  const n = take(match, ids).length;
  game.pieces.splice(
    0,
    game.pieces.length,
    ...game.pieces.filter((b, i) => {
      if (!ids.includes(i)) return true;
      game.w.removeRigidBody(b);
      return false;
    }),
  );
  fit();
  status();
  if (!match.table.length) {
    const [a, b] = match.won.map((w) => w.length);
    screen(
      a === b ? "Empate" : a > b ? "Ganaste" : "Ganó Lola",
      "<small>Tú " + a + "　·　Lola " + b + "</small>",
      [["Volver al menú", home, "gold"]],
    );
    return;
  }
  turnReady();
  if (n)
    $("p").textContent =
      (match.turn ? "Lola repite" : "Vuelves a tirar") + " · +" + n;
}
function menu() {
  if (shot || drag) return;
  if (!match) return home();
  screen("Pausa", "<small>Tres tazos por lado. Si volteas, repites.</small>", [
    [
      "Continuar",
      () => {
        panel.hidden = true;
        turnReady();
      },
      "gold",
    ],
    ["Abandonar", home],
  ]);
}
function propose() {
  if (!match || match.turn || shot) return;
  if (Math.random() < 0.5) {
    $("p").textContent = "Lola prefiere seguir así";
    $("#stack").hidden = true;
    return;
  }
  board();
  $("p").textContent = "Lola aceptó · Tu turno";
}
