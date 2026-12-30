// El comercial que traes, en la mesa: vive junto a tu mano. Un toque se lo
// pone a tu chapa y otro se lo quita, hasta que tires. Aquí solo se pinta; qué
// se puede usar y cuándo lo dice canal.js (adBlock), y lo decide live.js.
//
//   #ad      el botón: la caja del producto, en su lugar de siempre. Late si
//            lo puedes usar, gris si no (al tocarlo dice por qué) y con una ✕
//            cuando lo traes puesto
//   #puesto  lo que lleva tu chapa: un halo del color de la marca, su
//            calcomanía y, con Dinamita, la mecha. Se aparta al agarrarla:
//            ya la viste, y así nada va detrás del dedo por cuadro
//
// host = { kit: { brands } }
import { ads } from "./canal.js";

const $ = (q) => document.querySelector(q);

export function createPoder({ kit }) {
  let traje = null;
  // El traje va después de #ad en <main>: se esconde con él (poder-css.js).
  function vestuario() {
    if (traje) return traje;
    const main = $("main");
    traje = document.createElement("i");
    traje.id = "puesto";
    traje.setAttribute("aria-hidden", "true");
    main.append(traje);
    const suelta = () => traje.classList.remove("agarrada");
    main.addEventListener?.("pointerdown", (e) => {
      if (e.target.matches?.("canvas")) traje.classList.add("agarrada");
    });
    for (const type of ["pointerup", "pointercancel"])
      main.addEventListener?.(type, suelta);
    return traje;
  }
  // id: el comercial, o null si no hay; on: lo traes puesto; block: por qué
  // no se puede usar ahora, o null; fijo: ya no se puede quitar; nuevo: nunca
  // has usado uno; r: el radio de tu chapa (px).
  return function pinta({ id, on, block, fijo = false, nuevo, r }) {
    const el = $("#ad"),
      ropa = vestuario();
    el.hidden = !id;
    ropa.hidden = !id || !on;
    if (!id) return;
    const { name, note } = ads[id];
    if (el.dataset.ad !== id) {
      el.dataset.ad = ropa.dataset.ad = id;
      el.innerHTML = `<img alt="" src="${kit.brands[id]}"><b aria-hidden="true">✕</b><span aria-hidden="true">¡Úsalo!</span>`;
      ropa.innerHTML = `<i class="luz"></i><i class="mecha"></i><img alt="" src="${kit.brands[id]}">`;
    }
    if (r) ropa.style.setProperty("--r", Math.round(r) + "px");
    for (const [name, yes] of Object.entries({
      ...{ on, fijo },
      ready: !on && !block,
      off: !on && !!block,
      nuevo: nuevo && !on && !block,
    }))
      el.classList.toggle(name, !!yes);
    el.setAttribute("aria-label", name + ". " + note);
    el.setAttribute("aria-pressed", String(!!on));
    el.setAttribute("aria-disabled", String(fijo || (!on && !!block)));
  };
}
