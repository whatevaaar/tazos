// Ganar un programa: la victoria y su regalo en una sola pantalla. Primero
// «¡Ganaste!», un segundo limpio, y luego caen dos productos sobre el piso
// del programa. Un toque y es tuyo; se puede cambiar o soltar. `page` es pura
// (datos y HTML, como las vistas de view.js) y `wire` le pone los toques.
//
// Aquí no se decide nada: las dos marcas y lo que llevas vienen de la
// programación (comerciales.js), ya guardados.
import { lugar } from "../../ui/minis.js";
import * as tv from "./canal.js";
import { decidio } from "./cuenta.js";
import { commercial, spots } from "./themes.js";

// Cuándo entran los patrocinadores, después del golpe de la victoria: lo que
// espera su jingle (s) y, en regalo-css.js, su caída.
const JINGLE = 1.1;
export const entrada = commercial.map((n) => ({
  ...n,
  at: (n.at ?? 0) + JINGLE,
}));

// El marcador de la victoria, en una placa; un desempate va aparte.
function placa(m) {
  if (!m) return "";
  const { score, tb } = tv.tally(m),
    dicho = `Tú ${score[0]} · ${tv.team(m.enc)} ${score[1]}`;
  return (
    '<span class="placa" role="img" aria-label="' +
    dicho +
    (tb ? " · desempate " + tb.join("–") : "") +
    '">' +
    score.join("–") +
    (tb ? "<small>Desempate " + tb.join("–") + "</small>" : "") +
    "</span>"
  );
}
const producto = (kit, chosen) => (id) => {
  const ad = tv.ads[id];
  return (
    `<button type="button" class="ad" data-ad="${id}" ` +
    `aria-pressed="${id === chosen}" aria-label="${ad.name}. ${ad.note}">` +
    `<span class="marca"><img alt="" src="${kit.brands[id]}"></span>` +
    `<span class="demo">${lugar(id)}</span>` +
    `<small>${ad.note}</small><i>¡Tuyo!</i></button>`
  );
};
// Un logro nuevo, en un renglón al pie: se dice sin competir con el regalo.
// Completo, en Logros.
const logro = (list = []) =>
  list.length
    ? `<small class="logro" role="status">★ ${list[0].edition ? "Edición" : "Logro"}: ${list[0].text}` +
      (list.length > 1 ? ` · +${list.length - 1}` : "") +
      "</small>"
    : "";
const dejas = (held) => (held ? "Dejas " + tv.ads[held].short : "");

// gift: { offer, held, chosen } (run.between). m: el programa ganado, o null
// si vuelves a un regalo que dejaste esperando (ya no hay marcador).
export function page({ gift, tour, m = null }, kit) {
  const { offer, held, chosen } = gift,
    why = m && decidio(m);
  return {
    title: "¡Ganaste!",
    body:
      placa(m) +
      (why ? `<small class="porque">${why}</small>` : "") +
      '<div class="cortesia"><b>Cortesía de nuestros patrocinadores</b></div>' +
      `<p class="pide" role="status">${chosen ? dejas(held) : "Escoge uno"}</p>` +
      `<div class="ads">${offer.map(producto(kit, chosen)).join("")}</div>` +
      logro(m?.unlocks),
    actions: [
      ["Seguir contra " + tv.team(tour.eps[tour.at]), "next", "gold"],
      [held ? "Me quedo con " + tv.ads[held].short : "Ahora no", "skip", "no"],
      ["Salir", "home", "no"],
    ],
    cue: "victory",
  };
}

// on: { pick(ad | null), sound(notas) }. Tocar el que llevas lo suelta.
export function wire(panel, { gift, on }) {
  const { held } = gift,
    cards = [...panel.querySelectorAll(".ad")],
    [seguir, saltar] = ["button.gold", "button.no"].map((q) =>
      panel.querySelector(q),
    ),
    pide = panel.querySelector(".pide");
  let { chosen } = gift;
  function pinta() {
    for (const c of cards)
      c.setAttribute("aria-pressed", String(c.dataset.ad === chosen));
    panel.classList.toggle("elegido", !!chosen);
    pide.textContent = chosen ? dejas(held) : "Escoge uno";
    seguir.hidden = !chosen;
    // Con uno en la mano ya no hay nada que saltar, salvo volver al que
    // traías.
    saltar.hidden = !!chosen && !held;
  }
  for (const c of cards)
    c.onclick = () => {
      chosen = c.dataset.ad === chosen ? null : c.dataset.ad;
      on.pick(chosen);
      pinta();
      if (chosen) on.sound(spots[chosen]);
    };
  pinta();
}
