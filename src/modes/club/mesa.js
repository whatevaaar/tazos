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
    ctx.roundRect(-1.08, -1.1, 2.16, 2.2, 0.19);
    ctx.fillStyle = "#c1fdff20";
    ctx.fill();
    ctx.lineWidth = 0.032;
    ctx.strokeStyle = "#c6ffffda";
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
