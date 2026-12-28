// Las aristas siguen el mismo perfil en todos los fotogramas.
const borde = [
  1, 0.95, 1.04, 0.98, 0.89, 1, 1.06, 0.93, 1, 0.94, 1.03, 0.97, 1, 0.91, 1.03,
  0.97, 1, 0.94, 1.05, 0.93, 1, 0.96, 1.04, 0.95,
];
const pozo = {
  radio: 1.38,
  perspectiva: 0.8,
  fondo: 0.64,
  desnivel: 0.25,
  veta: 0.84,
};
export function derrumbe(c, x, y, s) {
  const r = s * pozo.radio;
  const anillo = (escala, dy) =>
    borde.map((k, i) => {
      const t = (i * Math.PI * 2) / borde.length;
      return [
        x + r * k * escala * Math.cos(t),
        y + r * pozo.perspectiva * (dy + k * escala * Math.sin(t)),
      ];
    });
  const labio = anillo(1, 0),
    veta = anillo(pozo.veta, pozo.desnivel),
    fondo = anillo(pozo.fondo, pozo.desnivel);
  function cara(puntos, color) {
    c.beginPath();
    c.moveTo(...puntos[0]);
    for (const p of puntos.slice(1)) c.lineTo(...p);
    c.fillStyle = color;
    c.fill();
  }
  cara(labio, "#100e19");
  for (const [i, p] of labio.entries()) {
    const j = (i + 1) % labio.length;
    const luz = p[1] < y;
    cara(
      [p, labio[j], veta[j], veta[i]],
      luz ? (i % 2 ? "#c99663" : "#92624a") : "#513339",
    );
    cara(
      [veta[i], veta[j], fondo[j], fondo[i]],
      luz ? (i % 2 ? "#573342" : "#422737") : "#271923",
    );
    c.beginPath();
    c.moveTo(...p);
    c.lineTo(...labio[j]);
    c.strokeStyle = luz ? "#583739" : "#ffe8ae";
    c.lineWidth = 2;
    c.stroke();
  }
  cara(fondo, "#100b17");
}
const polvo = { cantidad: 27, paso: 2.4, alcance: 1.6, curva: 0.31, alto: 0.8 };
export function espiral(c, x, y, r, s, duelo) {
  for (let i = 0; i < polvo.cantidad; i++) {
    const d = (s * polvo.alcance * (i + 1)) / polvo.cantidad;
    const t = i * polvo.paso + r / s;
    c.beginPath();
    c.moveTo(x + (r + d) * Math.cos(t), y + polvo.alto * (r + d) * Math.sin(t));
    c.lineTo(
      x + (r + d * polvo.curva) * Math.cos(t + polvo.curva),
      y + polvo.alto * (r + d * polvo.curva) * Math.sin(t + polvo.curva),
    );
    c.strokeStyle = duelo ? "#ff7252ad" : "#ffba804d";
    c.lineWidth = i % 2 ? 1 : 2;
    c.stroke();
  }
}
