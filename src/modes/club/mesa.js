const radioMoneda = 0.34;
const cerradura = { ancho: 0.07, alto: 0.14, trazo: 3 };
import { derrumbe, espiral } from "./profundidad.js";
// La física conserva los índices de la torre hasta liquidar cada tiro.
// Las fundas solo se pintan en reposo para no tapar las piezas en vuelo.
export function sleeves(ctx, pieces, table, project, scale) {
  for (const [i, disc] of table.entries()) {
    if (!disc.funda || !pieces[i]) continue;
    const [x, y] = project(pieces[i].translation());
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale * 0.8);
    ctx.rotate(-0.08);
    ctx.beginPath();
    ctx.shadowColor = "#100b18";
    ctx.shadowBlur = scale * 0.18;
    ctx.roundRect(-1.08, -1.1, 2.16, 2.2, 0.19);
    ctx.fillStyle = "#c1fdff20";
    ctx.fill();
    ctx.lineWidth = 0.032;
    ctx.strokeStyle = "#efca86";
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.95, -0.73);
    ctx.lineTo(0.95, -0.73);
    ctx.moveTo(-0.95, -0.83);
    ctx.lineTo(0.95, -0.83);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, 0.4);
    ctx.lineTo(0.28, -1.03);
    ctx.lineTo(0.56, -1.03);
    ctx.lineTo(-1, 0.73);
    ctx.fillStyle = "#ffffff40";
    ctx.fill();
    ctx.restore();
  }
}

// Un efecto vive dentro del motivo de esta partida. Cambiar de mesa lo
// desmonta incluso si la animación no alcanzó a terminar.
export function effect(root, type, data, point, image) {
  const el = root.ownerDocument.createElement("i");
  el.className = "suceso " + type;
  if (type === "volado") el.textContent = data.ala ? "Ala" : "Luna";
  if (image) el.style.background = "center / cover url(" + image + ")";
  if (point) {
    el.style.left = point[0] + "px";
    el.style.top = point[1] + "px";
  }
  el.onanimationend = (e) => {
    if (e.target === el && !e.pseudoElement) el.remove();
  };
  root.append(el);
}

// Las marcas comparten proyección, zoom y giro con los cuerpos de Rapier.
function aro(c, x, y, r, color, w) {
  c.beginPath();
  c.ellipse(x, y, r, 0.8 * r, 0, 0, Math.PI * 2);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
const ANCHO_MARCA = 0.11,
  INICIAL = 0.15,
  AVANCE = 0.85,
  TRAZO = 6;
export function fondo(c, m, project, s) {
  const a = m.examen;
  if (a.apuesta) {
    c.save();
    c.fillStyle = "#d586151c";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
  }
  c.save();
  if (a.vacio) {
    const [x, y] = project({ x: 0, y: 0, z: 0 });
    const r = a.vacio.radio * s;
    if (a.final) {
      const v = a.vacio;
      c.save();
      c.setLineDash([TRAZO, TRAZO]);
      aro(
        c,
        x,
        y,
        s *
          v.radioMesa *
          (INICIAL + (AVANCE * (Math.floor(v.tiros / 2) + 1)) / v.rondas),
        "#ff967b",
        2,
      );
      c.restore();
    }
    const halo = c.createRadialGradient(x, y, r * 0.6, x, y, 5 * s);
    halo.addColorStop(0, "#ed372318");
    halo.addColorStop(1, m.table.length <= 2 ? "#03020bf2" : "#04031170");
    c.fillStyle = halo;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.shadowColor = "#ff3025";
    c.shadowBlur = s * 0.23;
    espiral(c, x, y, r, s, m.table.length <= 2);
    aro(c, x, y, r, "#ff4227", 2);
    c.fillStyle = "#040207";
    c.fill();
    c.shadowBlur = 0;
    aro(c, x, y, r * 0.79, "#451019", 1);
    aro(c, x, y, r * 0.6, "#2d0e18", 1);
  }
  for (const g of a.golpes) {
    const [x, y] = project({ ...g, y: 0 });
    if (g.n === 3) {
      derrumbe(c, x, y, s);
      continue;
    }
    for (let j = 0; j < g.n * 4; j++) {
      const t = j * 2.4;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 1; k <= 5; k++) {
        const angle = t + Math.sin(k * 3 + j) * 0.23;
        const [u, v] = project({
          x: g.x + k * 0.29 * Math.cos(angle),
          y: 0,
          z: g.z + k * 0.29 * Math.sin(angle),
        });
        c.lineTo(u, v);
      }
      c.strokeStyle = "#201822";
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = g.n === 2 ? "#ffb644" : "#ffead0";
      c.lineWidth = 1;
      c.stroke();
    }
  }
  c.restore();
}
const SOLAPE = 0.65;
export function marcasMesa(c, m, pieces, project, s) {
  c.save();
  const centros = m.examen.vidas ? pieces.map((b) => b.translation()) : null;
  for (const [i, d] of m.table.entries()) {
    if (!pieces[i]) continue;
    const p = centros?.[i] ?? pieces[i].translation();
    if (
      centros &&
      d.tid !== m.examen.marca &&
      centros.some(
        (q, j) =>
          q.y > p.y &&
          m.table[j].owner === d.owner &&
          Math.hypot(p.x - q.x, p.z - q.z) < SOLAPE,
      )
    )
      continue;
    const [x, y] = project(p);
    if (m.examen.vacio || m.examen.vidas) {
      aro(
        c,
        x,
        y,
        s * (d.k === 1 ? 1.31 : 1),
        d.tid === m.examen.marca && m.examen.marca != null
          ? "#fff490"
          : d.owner
            ? "#ff4028"
            : "#ffb322",
        s *
          (d.tid === m.examen.marca && m.examen.marca != null
            ? ANCHO_MARCA
            : 0.065),
      );
      continue;
    }
    if (m.examen.abiertas?.includes(d.tid) && !m.turn)
      aro(c, x, y, s, "#ffe493", cerradura.trazo);
    if (!d.funda && d.tid !== m.examen.moneda) continue;
    const coin = !d.funda;
    aro(c, x, y, s * (coin ? 0.38 : 0.22), coin ? "#713711" : "#eaffff", 2);
    c.fillStyle = coin ? "#ffc942" : "#9f1e29";
    c.fill();
    aro(c, x, y, s * (coin ? 0.29 : 0.12), coin ? "#ac6211" : "#ffdb8a", 1.5);
    if (!coin) {
      c.fillStyle = "#ffdf9b";
      c.fillRect(
        x - (s * cerradura.ancho) / 2,
        y,
        s * cerradura.ancho,
        s * cerradura.alto,
      );
    }
    if (coin) {
      c.font = "bold " + Math.round(s * 0.32) + "px serif";
      c.textAlign = "center";
      c.fillStyle = "#733810";
      c.fillText("Ⅱ", x, y + s * 0.1);
      if (m.examen.toco || m.examen.aviso === "La moneda te cubrió") {
        const radio = s * radioMoneda;
        c.beginPath();
        c.moveTo(x, y - radio);
        c.lineTo(x - radio / 2, y);
        c.lineTo(x, y);
        c.lineTo(x - radio / 2, y + radio);
        c.strokeStyle = "#501f22";
        c.stroke();
      }
    }
  }
  c.restore();
}
