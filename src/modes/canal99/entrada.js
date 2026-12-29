// La entrada a un programa. Una regla nueva se detiene: su miniatura, 8
// palabras o menos y un botón; el detalle completo está en «?». Una regla que
// ya jugaste no pide nada: una franja con el anfitrión pasa sobre la mesa y
// se quita sola, o al tocar. Páginas puras (datos y HTML) y su DOM aparte.
import { lugar } from "../../ui/minis.js";
import * as tv from "./canal.js";
import { cortas, meta } from "./reglas.js";

// El reverso del canal, entre los de las familias.
const CANAL = 6;
const $ = (q) => document.querySelector(q);

// Las tres mangas del repaso, la de ahora marcada (en la pausa).
export const repaso = (review, now = -1) =>
  '<ol class="repaso">' +
  review
    .map((rule, i) => {
      const r = tv.repaso[rule],
        state = i === now ? "now" : i < now ? "done" : "";
      return `<li class="${state}"><b>${i + 1}</b><span>${r.name}<em>${r.note}</em></span></li>`;
    })
    .join("") +
  "</ol>";

const dicho = (who, quote) => `<small class="quote">${who}: “${quote}”</small>`;
// La tarjeta: lo que se ve, la frase y, tras «?», todo lo demás.
const tarjeta = (ep, vista, extra = "", mas = "") =>
  '<div class="regla corta">' +
  '<button type="button" class="duda" aria-expanded="false" aria-label="La regla completa">?</button>' +
  `<div class="vista">${vista}<small class="frase">${cortas[ep]}</small>${extra}</div>` +
  `<div class="completa" hidden><small>${tv.shows[ep].rule}</small>${mas}<small>${tv.format(ep)}</small></div></div>`;

// teach: el primer programa de la cuenta; solo ahí se dice cómo se gana.
export function page(ep, { teach = false }, kit) {
  const show = tv.shows[ep];
  return {
    title: show.name,
    body:
      kit.lenti(show.id, "spin") +
      dicho(show.host, show.quote) +
      tarjeta(
        ep,
        lugar(ep),
        teach ? `<small class="meta">${meta(ep)}</small>` : "",
      ),
    actions: [["¡A jugar!", "play", "gold"]],
  };
}
// El Show de Tito: sus mangas salen del sábado, así que siempre se enseñan;
// cada una dice su regla en la mesa cuando empieza (live.js announce).
export function show(review, kit) {
  const { id, name } = tv.shows.tito,
    cara = (rule) => {
      const ep = tv.shows[rule],
        src = ep ? kit.url({ id: ep.id, k: 0 }) : kit.backs[CANAL].src;
      return `<i style="background-image:url(${src})"></i>`;
    };
  return {
    title: name,
    body:
      `<div class="foco">${kit.lenti(id, "spin")}</div>` +
      dicho("Tito", "¡Bienvenidos a lo mejor del sábado!") +
      tarjeta(
        "tito",
        `<span class="trio" aria-hidden="true">${review.map(cara).join("")}</span>`,
        "",
        repaso(review),
      ),
    actions: [["¡Que empiece el show!", "play", "gold"]],
  };
}
// «?» cambia lo que se ve por la regla completa, y de regreso.
export function wire(panel) {
  const duda = panel.querySelector(".duda");
  duda.onclick = () => {
    const abre = duda.getAttribute("aria-expanded") !== "true";
    duda.setAttribute("aria-expanded", String(abre));
    panel.querySelector(".vista").hidden = abre;
    panel.querySelector(".completa").hidden = !abre;
    panel.classList.toggle("leyendo", abre);
  };
}

// Lo que tarda en pasar la franja (ms): lo mismo que entrada-css.js.
export const PASA = 2000;
// La franja de un programa conocido. No recibe toques: el que la quita es el
// mismo con el que ya estás agarrando tu chapa.
export function createFranja({ kit }) {
  let el = null,
    timer;
  const quita = () => {
    clearTimeout(timer);
    if (el) el.hidden = true;
  };
  function monta() {
    const main = $("main");
    el = document.createElement("div");
    el.id = "franja";
    el.setAttribute("role", "status");
    main.append(el);
    main.addEventListener?.("pointerdown", quita, true);
  }
  function pasa(ep) {
    if (!el) monta();
    const { id, quote } = tv.shows[ep];
    el.dataset.ep = ep;
    el.hidden = true;
    el.innerHTML =
      `<i style="background-image:url(${kit.url({ id, k: 0 })})"></i>` +
      `<div><b>${tv.team(ep)}</b><small>“${quote}”</small></div>`;
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(quita, PASA);
  }
  return { pasa, quita };
}
