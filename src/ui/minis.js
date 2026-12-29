// Miniaturas: lo que hace una regla o un poder, visto en una mesita, en un
// bucle corto y sin palabras. Cada modo declara las suyas como datos
// (src/modes/<id>/minis.js) y esto las pinta.
//
// Una miniatura es { clave, piezas }:
//   clave    el momento que lo explica solo (0..1): el cuadro que queda
//            quieto con movimiento reducido
//   piezas   de atrás a adelante. Cada una lleva `pasos`: [t, x, y, extra],
//            con t de 0 a 1 y la mesita de ANCHO × ALTO unidades; extra es
//            { s: escala, sy, rz: giro, rx: volteo, o: opacidad }. Un solo
//            paso no se mueve. Y una de estas formas:
//     { chapa: papel, r, clase? }   una chapa; papel es la llave de `caras`
//     { dibujo: nombre, r }         un dibujo de DIBUJOS
//     { caja: clase, w, h }         un <i> que viste el CSS (minis-css.js)
//     { texto, clase }              una palabra o un signo
//
// Solo se animan transform y opacity, con la Web Animations API: nada corre
// por cuadro en JS y al cambiar de pantalla se van con su HTML.
import { DIBUJOS } from "./minis-dibujos.js";
import "./minis-css.js";

const ANCHO = 200;
// Lo que dura una vuelta (ms).
export const VUELTA = 3400;
// Una unidad, en cqw: la mesita entera es 100cqw.
const CQW = 100 / ANCHO;
const u = (n) => +(n * CQW).toFixed(2) + "cqw";

const QUIETO = { s: 1, rz: 0, rx: 0, o: 1 };
const extra = (e) => {
  const v = { ...QUIETO, ...e };
  return { ...v, sy: e?.sy ?? v.s };
};
const pose = (x, y, e) => {
  const { s, sy, rz, rx } = extra(e);
  return (
    `translate(${u(x)},${u(y)}) scale(${s},${sy}) ` +
    `rotate(${rz}deg) rotateX(${rx}deg)`
  );
};
// Con opacidad de por medio el navegador aplana el 3D y el reverso no se ve:
// solo la llevan las piezas que de verdad se desvanecen.
const vela = (pasos) => pasos.some(([, , , e]) => e?.o != null);

// Los cuadros de una pieza, como los pide element.animate.
export function cuadros(pasos) {
  const fade = vela(pasos),
    out = pasos.map(([offset, x, y, e]) => ({
      ...{ offset, transform: pose(x, y, e), easing: "ease-out" },
      ...(fade && { opacity: extra(e).o }),
    }));
  if (pasos.at(-1)[0] < 1) out.push({ ...out.at(-1), offset: 1 });
  return out;
}
// Cómo se ve una pieza en t, quieta.
export function quieta(pasos, t) {
  const a = pasos.findLast((p) => p[0] <= t) ?? pasos[0],
    b = pasos.find((p) => p[0] > t) ?? a,
    k = b === a ? 0 : (t - a[0]) / (b[0] - a[0]),
    [ea, eb] = [extra(a[3]), extra(b[3])],
    mix = (p, q) => p + (q - p) * k,
    e = Object.fromEntries(Object.keys(ea).map((n) => [n, mix(ea[n], eb[n])]));
  return {
    transform: pose(mix(a[1], b[1]), mix(a[2], b[2]), e),
    opacity: vela(pasos) ? e.o : 1,
  };
}

const caja = (w, h) =>
  `width:${u(w)};height:${u(h)};margin:${u(-h / 2)} 0 0 ${u(-w / 2)}`;
const FORMAS = {
  chapa: ({ chapa, r, clase = "" }, { caras, reverso }) => ({
    clase: "chapa " + clase,
    estilo: `--r:${u(r)};` + caja(2 * r, 2 * r),
    html:
      `<b class="cara" style="background-image:url(${caras[chapa]})"></b>` +
      `<b class="reves" style="background-image:url(${reverso})"></b>`,
  }),
  dibujo: ({ dibujo, r }) => ({
    clase: "dibujo",
    estilo: caja(2 * r, 2 * r),
    html: DIBUJOS[dibujo],
  }),
  caja: ({ caja: clase, w, h }) => ({ clase, estilo: caja(w, h), html: "" }),
  texto: ({ texto, clase }) => ({
    clase: "letra " + clase,
    estilo: "",
    html: `<b>${texto}</b>`,
  }),
};

// El lugar de una miniatura en el HTML de una pantalla. Decora: lo que dice
// lo dice la frase de al lado.
export const lugar = (id) =>
  `<span class="mini" data-mini="${id}" aria-hidden="true"></span>`;

// Llena los lugares de `root`. arte: { caras: { papel: url }, reverso: url }.
export function anima(root, minis, arte, reduce = false) {
  for (const host of root.querySelectorAll("[data-mini]")) {
    const mini = minis[host.dataset.mini];
    if (!mini) continue;
    host.replaceChildren();
    for (const pieza of mini.piezas) {
      const forma = Object.keys(FORMAS).find((k) => k in pieza),
        { clase, estilo, html } = FORMAS[forma](pieza, arte),
        el = document.createElement("i");
      el.className = clase;
      el.innerHTML = html;
      const { transform, opacity } = quieta(pieza.pasos, mini.clave);
      el.style.cssText = estilo + `;transform:${transform};opacity:${opacity}`;
      host.append(el);
      if (!reduce && pieza.pasos.length > 1)
        el.animate(cuadros(pieza.pasos), {
          ...{ duration: VUELTA, iterations: Infinity },
        });
    }
  }
}
