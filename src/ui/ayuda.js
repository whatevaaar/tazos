// La mano que enseña a lanzar (src/ayuda.js decide qué falta). Sale sobre tu
// chapa con el gesto de verdad, en bucle: solo CSS (transform y opacity), sin
// trabajo por cuadro en JS ni en el canvas. Se quita al tocar y vuelve si te
// quedas quieto. Las mismas figuras están en Ajustes y en la pausa (pagina).
//
// host = {
//   state, save()  el guardado
//   main           el <main> de la mesa: ahí van la tarjeta y la figura
//   cara()         la URL de la cara de tu lanzador
//   mesa()         { W, H, r, abre, torre, punto, alto, columna }: el ancho y alto
//                  de la mesa, el radio de tu chapa, si es el primer tiro de la
//                  partida y a dónde le tira (meta, en src/ayuda.js)
//   screen(...)    pinta una pantalla
// }
import * as saber from "../ayuda.js";
import { REST_Y, toward } from "../match/gesture.js";
import { seat } from "../ui.js";
import "./ayuda-css.js";

// Quieto este rato, la demostración vuelve (ms).
const QUIETO = 2600;
// Lo que dura un aviso sin demostración (ms).
const AVISO = 2800;
// El gesto, en partes del alto: dónde se posa el dedo (la inclinación buena)
// y cuánto sube a paso normal. Lo que sube de verdad, y hacia qué lado, sale de
// la chapa a la que le tira (toward): si sube más, tarda más, y la fuerza es
// la misma.
export const DEDO = 0.768,
  SUBE = 0.135;
// Lo que dura el ciclo del tiro a paso normal (s).
export const CICLO = 2.8;
// El recorrido del dedo: a un lado, hacia arriba, el largo y el giro de su
// flecha y cuánto tarda (1: a paso normal).
function recorre(dx, dy, ritmo = 1) {
  return {
    ...{ lado: dx, sube: dy, largo: Math.hypot(dx, dy) },
    giro: Math.atan2(dx, dy) + "rad",
    ciclo: CICLO * ritmo + "s",
  };
}
const ABAJO = { junto: 0.4, lejos: 1.7 };
// Dónde cae la volteada: a un lado, si la torre está en el centro; si no, hacia
// adentro y abajo, para no taparle la de junto.
const cae = (lejos, r) =>
  Math.abs(lejos) < r / 2
    ? { salto: r, baja: r * ABAJO.junto }
    : { salto: (-Math.sign(lejos) * r) / 2, baja: r * ABAJO.lejos };
// La mesita de Ajustes (px).
const RADIO = 38,
  ALZA = 96,
  ENSAYO = {
    tiro: {
      x: 140,
      y: 212,
      dedo: 224,
      r: RADIO,
      tx: 140,
      ty: 84,
      ...cae(0, RADIO),
    },
    canto: { x: 140, y: 100, r: 48 },
  };

const MANO =
  '<svg class="mano" viewBox="0 0 60 76"><path d="M18 42V11a6 6 0 0 1 12 0v20a5.5 5.5 0 0 1 11 1v3a5 5 0 0 1 10 1v3a4 4 0 0 1 7 2v11c0 13-8 21-20 21h-5c-8 0-12-4-16-10L6 47c-3-6 3-10 8-6Z"/></svg>';
const chapa = (cls, cara) =>
  '<i class="' +
  cls +
  '"><i class="cuerpo"></i><i class="cara" style="background-image:url(' +
  cara +
  ')"></i></i>';
const FIGURA = {
  tiro: (cara) =>
    '<i class="estela"></i><i class="aro"></i>' +
    chapa("lanzada", cara) +
    '<i class="vuelta"><i class="cara" style="background-image:url(' +
    cara +
    ')"></i><i class="reves">✓</i></i><i class="halo"></i>' +
    MANO,
  canto: (cara) =>
    '<i class="lupa">' +
    chapa("pieza", cara) +
    '<i class="medidor"><i class="punto"></i></i><i class="mal">✗</i><i class="bien">✓</i></i><i class="halo"></i>' +
    MANO,
};
const esTecnica = (que) => saber.TECNICAS.some((t) => t.id === que);
const px = (o) =>
  Object.entries(o)
    .map(([k, v]) => "--" + k + ":" + (+v === v ? Math.round(v) + "px" : v))
    .join(";");

export function createAyuda(host) {
  const { state, save, main, mesa } = host,
    tarjeta = main.querySelector("#coach"),
    figura = main.querySelector("#mano"),
    memo = saber.memoria();
  saber.arranca(state);
  // Lo que se ve: "tiro", "canto", una técnica, "aviso" o null; y lo que está
  // por salir. Una técnica es solo su tarjeta, sin figura.
  let ahora = null,
    espera = null,
    tocada = false;

  function quita() {
    clearTimeout(espera);
    espera = ahora = null;
    tarjeta.hidden = figura.hidden = true;
  }
  function coloca() {
    const { W, H, r, torre, punto, alto } = mesa(),
      { dx, dy } = toward(punto, W, H);
    figura.style.cssText = px({
      x: W / 2,
      y: H * REST_Y,
      dedo: H * DEDO,
      ...recorre(dx, dy, dy / (H * SUBE)),
      ...{ r, tx: torre[0], ty: torre[1] },
      ...cae(torre[0] - W / 2, r),
    });
    seat(tarjeta, alto);
  }
  function pinta(que, texto = saber.textos[que]) {
    clearTimeout(espera);
    espera = null;
    ahora = que;
    figura.className = que;
    figura.innerHTML = FIGURA[que]?.(host.cara()) ?? "";
    figura.hidden = !FIGURA[que];
    // El texto cambia con la tarjeta ya a la vista: así lo dice el lector.
    tarjeta.hidden = false;
    tarjeta.querySelector("span").textContent = texto;
    if (que === "canto") memo.vio = true;
    if (esTecnica(que)) memo.nueva = que;
    coloca();
  }
  function primera(que) {
    if (que === "tiro") return !state.coach && !tocada;
    return que === "canto" ? !memo.vio : !memo.nueva;
  }
  // En cada cambio de la mesa. libre: te toca y nada más pide tu atención.
  function mira(libre) {
    if (libre && ahora === "aviso") return coloca();
    const que = libre ? saber.leccion(state, memo, mesa) : null;
    if (!que) return quita();
    if (ahora === que) return coloca();
    if (espera) return;
    // La primera vez sale luego luego; después, si te quedas quieto.
    if (primera(que)) return pinta(que);
    quita();
    espera = setTimeout(() => pinta(que), QUIETO);
  }
  // Las técnicas que ya te presentaron, para repasarlas.
  const tecnicas = () =>
    saber.TECNICAS.slice(0, saber.presentadas(state))
      .map(({ id }) => `<small class="ensena">${saber.textos[id]}</small>`)
      .join("");
  // Las dos demostraciones, cuando las pidas. back: de dónde vienes.
  function pagina(back, que = "tiro") {
    const otra = que === "tiro" ? "canto" : "tiro",
      cara = host.cara(),
      torre = chapa("torre", cara) + chapa("torre", cara),
      propia = chapa("mia", cara);
    host.screen(
      que === "tiro" ? "Cómo se lanza" : "El canto",
      '<div class="ensayo ' +
        que +
        '" role="img" aria-label="' +
        saber.textos[que] +
        '" style="' +
        px({ ...ENSAYO[que], ...recorre(0, ALZA) }) +
        '">' +
        (que === "tiro" ? torre + propia : "") +
        '<div class="figura ' +
        que +
        '">' +
        FIGURA[que](cara) +
        '</div></div><small class="ensena">' +
        saber.textos[que] +
        "</small>" +
        (que === "canto" ? tecnicas() : ""),
      [
        [
          que === "tiro" ? "Ver el canto" : "Ver el tiro",
          () => pagina(back, otra),
          que === "tiro" ? "gold" : "",
        ],
        ["Volver", back, que === "tiro" ? "" : "gold"],
      ],
    );
  }
  return {
    ...{ mira, quita, pagina },
    toca: () => (tocada = true),
    // Un tiro tuyo: { power, tilt }.
    tira(tiro) {
      if (saber.tira(state, memo, tiro)) save();
    },
    // Soltó sin impulso (gesture.js, slip): se dice y se vuelve a enseñar.
    falla(como) {
      saber.suelta(state, memo);
      quita();
      const texto = saber.textos[como];
      if (saber.leccion(state, memo) === "tiro") return pinta("tiro", texto);
      pinta("aviso", texto);
      espera = setTimeout(quita, AVISO);
    },
  };
}
