// La ficha de una prueba con vidas: una sola hoja con quién examina, su regla
// (miniatura y 8 palabras o menos), las chapas de los dos lados y el botón
// que apuesta. Reemplaza a la hoja entre pruebas más la ficha; los folios de
// revisiones anteriores siguen con las suyas (view.js between e intro).
//
// `page` es pura y `wire` le pone los toques. Las reglas no cambian: qué se
// puede apostar lo dice cambista.js (disponible, apostar, apuesta). Desde la
// segunda prueba, tocar una chapa tuya la saca de la apuesta y otro toque la
// regresa, hasta arriba de tu pila; con Cero empiezan tres y las demás
// esperan de reserva. Cada cambio válido se guarda en el toque.
import { names } from "../../collection.js";
import { speak } from "../../match/opponent.js";
import { anima, lugar } from "../../ui/minis.js";
import { tarjeta, wireRegla } from "../../ui/regla.js";
import { minis } from "./minis.js";
import { ORDER } from "./config.js";
import { apuesta, apostar, disponible } from "./cambista.js";
import { encounters } from "./encounters.js";
import { rivalStake } from "./run.js";
import { instrucciones } from "./vidas.js";
import { esc, ficha as retrato, finish, TONE, TOTAL } from "./view.js";

export const cortas = {
  coleccionista: "Quiere tu dorada. Si la roba, recupérala.",
  fortuna: "Cobra, o arriesga por una holográfica.",
  quebranto: "Al tercer golpe, el piso se hunde.",
  cero: "Empuja las rojas al vacío.",
};
// Lo que vale en las cuatro pruebas; tras «?» y en la pausa.
const COMO =
  "Vacía la pila roja antes de perder la tuya. A la última de cada lado le basta un golpe directo.";
const FINAL = 3;
const CUANTAS = ["", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete"];
const cuantas = (n) => CUANTAS[n] ?? String(n);

// Las que juegan (ids en el orden de la pila) y cuántas hacen falta: `justas`
// si son exactamente ésas, null si basta una. `fija`: no hay qué elegir.
export function mesa(r) {
  const libre = disponible(r) && !r.pacto && r.pool.length > 1,
    cero = ORDER[r.at] === "cero",
    justas = cero ? Math.min(FINAL, r.pool.length) : null;
  return {
    ids: apuesta(r).map((d) => d.tid),
    justas,
    fija: !libre || justas === r.pool.length,
    cero,
  };
}
// «Venciste al Coleccionista», «a Madame Fortuna».
const a = (name) => esc(("a " + name).replace(/^a El /, "al "));
const vale = ({ justas }, n) => (justas ? n === justas : n > 0);
export const boton = (m, n, total) =>
  !vale(m, n)
    ? "Elige " + (m.justas ? cuantas(m.justas) : "una")
    : m.cero
      ? "Entrar con " + cuantas(n)
      : "Apostar " + (n > 1 && n === total ? "las " : "") + cuantas(n);

const nombre = (d) => esc(names[d.id] + ", " + finish(d));
const pieza = (d, kit, { fija, juega }) =>
  fija
    ? `<span class="pieza" role="img" aria-label="${nombre(d)}">${kit.face(d)}</span>`
    : `<button type="button" class="pieza" data-tid="${d.tid}" aria-pressed="${juega}" aria-label="${nombre(d)}">${kit.face(d)}</button>`;
const lado = (cls, title, body) =>
  `<div class="lado ${cls}"><b>${title}</b><div>${body}</div></div>`;

export function page(r, kit, { first = false, rand = Math.random } = {}) {
  const id = ORDER[r.at],
    { name, lines } = encounters[id].opponent,
    m = mesa(r),
    prev = r.log.at(-1),
    gana = prev ? prev.end - prev.start : 0,
    lista = r.pool.map((d) =>
      pieza(shown(d), kit, { fija: m.fija, juega: m.ids.includes(d.tid) }),
    );
  return {
    title: esc(name),
    tone: TONE,
    body:
      '<small class="kicker">' +
      (prev
        ? `Venciste ${a(encounters[prev.enc].opponent.name)}` +
          (gana ? ` · ${gana > 0 ? "+" : "−"}${Math.abs(gana)}` : "")
        : `Prueba ${r.at + 1} de ${TOTAL}`) +
      "</small>" +
      `<i class="retrato" style="background-image:url(${kit.art(retrato(id))})"></i>` +
      `<small class="quote">“${esc(speak(lines, "start", rand))}”</small>` +
      tarjeta({
        ...{ vista: lugar(id), frase: cortas[id] },
        extra: first
          ? '<small class="meta">Vacía su pila antes que la tuya.</small>'
          : "",
        completa: `<small>${instrucciones[id]}</small><small>${COMO}</small>`,
      }) +
      '<div class="duelo">' +
      lado("tuyas", "Tuyas", lista.join("")) +
      lado(
        "suyas",
        "Suyas",
        rivalStake(r)
          .map((d) => pieza(shown(d), kit, { fija: true }))
          .join(""),
      ) +
      "</div>" +
      (m.fija
        ? ""
        : `<small class="pista" role="status">${pista(m, m.ids.length, r.pool.length)}</small>`) +
      '<small class="riesgo">Si pierdes, se acaba el examen.</small>',
    actions: [
      [boton(m, m.ids.length, r.pool.length), "enter", "gold"],
      ...(disponible(r) ? [["El Cambista", "cambiar"]] : []),
      ["Guardar y volver", "hub", "small"],
    ],
  };
}
// Una pieza del pool como la pinta el kit: sin `play` ni su id de folio.
const shown = ({ play, ...d }) => d;
// Qué pasa al tocar una tuya, y después, qué pasó.
const pista = (m, n, total) =>
  m.cero
    ? vale(m, n)
      ? "Empiezan tres. Toca para cambiarlas."
      : "Las grises esperan de reserva."
    : n === total
      ? "Toca una para no apostarla."
      : "Las grises no se juegan.";

// save(): guarda la apuesta; reduce: sin movimiento.
export function wire(panel, r, { kit, save, reduce }) {
  const m = mesa(r),
    cara = (d) => kit.url(shown(d));
  wireRegla(panel);
  anima(
    panel,
    minis,
    {
      caras: {
        ...{ mia: cara(r.pool[0]), otra: cara(r.pool.at(-1)) },
        suya: cara(rivalStake(r)[0]),
      },
      reverso: kit.backs[0].src,
    },
    reduce,
  );
  if (m.fija) return;
  const ids = new Set(m.ids),
    piezas = [...panel.querySelectorAll("button.pieza")],
    oro = panel.querySelector("button.gold"),
    aviso = panel.querySelector(".pista"),
    total = r.pool.length;
  for (const p of piezas)
    p.onclick = () => {
      const tid = Number(p.dataset.tid);
      if (!ids.delete(tid)) ids.add(tid);
      p.setAttribute("aria-pressed", String(ids.has(tid)));
      const n = ids.size,
        ok = vale(m, n);
      oro.disabled = !ok;
      oro.textContent = boton(m, n, total);
      aviso.textContent = pista(m, n, total);
      if (ok && apostar(r, [...ids])) save();
    };
}
