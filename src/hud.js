// El encabezado de la mesa (UX-2): uno solo para la calle y Canal 99, la
// composición de la fase 68. Fila 1: [☰] [letrero de turno] ··· [marcador].
// `paint` solo pinta una vista y no sabe de qué modo viene; cada modo arma
// la suya con funciones puras (`street`, `onAir`) que se prueban en Node.
// ADR 0005 (M7): la cuenta y el marcador salen de `format.hud(m)`
// (src/match/format.js), el formato de la partida que da el registro
// (`play(m)`); el modo pone lo suyo encima (los nombres, las Chicas, la
// carga de Gallo).
//
// Vista: {
//   turn: { text, mine },            letrero («Tu turno», amarillo si tiras tú)
//   sides: [{ name, short?, value, on, extra?, fichas? }, …],   tú y el
//          rival; fichas: { left, of }, los tiros que le quedan
//   count,                           la línea bajo el marcador
//   chip?,                           poder activo (etiqueta de regla)
// }
// `short` es el nombre en pantallas bajas, donde la etiqueta no cabe: lleva
// el poder como ícono junto al nombre («ITZEL 0 ⬇75 %»).
import { NO_REPEAT } from "./match/format.js";
import { canal99 as tv, play } from "./modes/index.js";
import "./hud-css.js";

// Arte fijo y chico del HUD. Nombres y cuentas van como texto.
const ink = (label, body, cls = "") =>
  `<svg class="ink-icon ${cls}" viewBox="0 0 24 24" role="img" aria-label="${label}">${body}</svg>`;
export const bolt = ink(
  "Carga",
  `<path fill="#ffd34d" stroke="#07091d" stroke-width="2" stroke-linejoin="round" d="M11 1h11l-9 9h7L3 23l6-10H3Z"/>
  <path fill="#fff8ce" d="M12 3h5l-8 7Z"/>`,
  "bolt",
);
// El poder de cada chica, en corto (mismo orden que tv.girls).
const powers = [
  [
    ink(
      "Gravedad",
      `<path fill="#c9b8ff" stroke="#07091d" stroke-width="2" stroke-linejoin="round" d="M9 2h6v10h5l-8 10-8-10h5Z"/>`,
    ),
    "75 %",
  ],
  [
    ink(
      "Repites",
      `<path fill="none" stroke="#07091d" stroke-width="5" stroke-linecap="round" d="M19 12a7 7 0 1 1-3-5.7"/>
      <path fill="none" stroke="#ff8fc8" stroke-width="2.4" stroke-linecap="round" d="M19 12a7 7 0 1 1-3-5.7"/>
      <path fill="#ff8fc8" stroke="#07091d" stroke-width="1.6" stroke-linejoin="round" d="m13 2 7 3-5 5Z"/>`,
    ),
    "repite",
  ],
  [
    ink(
      "Imán",
      `<path fill="#ed6743" stroke="#07091d" stroke-width="2" stroke-linejoin="round" d="M3 3h6v9a3 3 0 0 0 6 0V3h6v9a9 9 0 0 1-18 0Z"/>
      <path fill="#e8edf0" stroke="#07091d" stroke-width="2" d="M3 3h6v4H3ZM15 3h6v4h-6Z"/>`,
    ),
    "imán",
  ],
];

// La cuenta y el marcador de una partida, de su formato.
const count = (m) => play(m).format.hud(m);

// La calle: de a mentís, de a devis y la reta.
export function street(m, named, view = count(m)) {
  const over = view.over,
    duo = !!m.duo;
  return {
    turn: over
      ? { text: "Fin de la partida" }
      : duo
        ? // Los dos tiran en este teléfono: siempre le toca a alguien, y
          // el letrero dice a quién («Tira Ana»; «Tu turno» si se llama Tú).
          {
            text: named(m.turn) === "Tú" ? "Tu turno" : "Tira " + named(m.turn),
            mine: true,
          }
        : { text: m.turn ? "Su turno" : "Tu turno", mine: !m.turn },
    sides: [0, 1].map((i) => ({
      name: named(i).toUpperCase(),
      value: view.score[i],
      on: m.turn === i,
    })),
    count: view.count,
  };
}

// La línea tras un tiro que volteó en la calle: quién repite o, en el primer
// tiro de la partida, por qué no (ADR 0009). En la reta, a quién se le pasa.
export const told = (m, n, opening, named) =>
  (opening
    ? NO_REPEAT
    : m.duo || m.turn
      ? named(m.turn) + " repite"
      : "Vuelves a tirar") +
  " · +" +
  n +
  (opening && m.duo
    ? " · Le toca a " + named(m.turn) + " · pásale el teléfono"
    : "");

// Canal 99: el turno sabe de pilas que llegan (`airing`), de Vicky y del
// desempate; la cuenta (tiros, mangas y desempates) es la del formato.
export function onAir(
  m,
  { airing, offering, last = false, named, view = count(m) },
) {
  const c = m.fmt,
    ep = m.enc,
    over = view.over,
    // Fase 67: mientras llega una pila o una manga nadie tira, así que el
    // letrero todavía no dice «Tu turno». Mientras Vicky ofrece repetir, es
    // de ella.
    mine = !m.turn && !airing && !offering,
    girl = over ? -1 : offering ? 1 : ep === "chicas" ? tv.girl(m) : -1,
    soon = over || offering || girl < 0 ? null : tv.nextGirl(m),
    turns = (k) => "en " + k + (k > 1 ? " turnos" : " turno"),
    t = c.series;
  return {
    turn: {
      mine: mine && !over,
      last: last && !over && !airing && !offering,
      text: over
        ? "Fin del programa"
        : offering
          ? "Vicky: ¿repites?"
          : airing
            ? c.duel
              ? "Desempate"
              : t
                ? "Manga " + (t.manga + 1)
                : "Mesa nueva"
            : c.duel
              ? "Desempate · " + (!m.turn ? "tú" : "rival")
              : mine
                ? last
                  ? "¡Último tiro!"
                  : "Tu turno"
                : // Fase 68: el rival se nombra una vez, en el marcador.
                  last && !offering
                  ? "Su último tiro"
                  : "Su turno",
    },
    sides: [0, 1].map((i) => ({
      // Fase 68: el lado de las Chicas es del equipo; la que manda se
      // nombra una vez, en la etiqueta con su poder, o en el marcador con
      // su ícono donde la etiqueta no cabe.
      name: (i && ep === "chicas" ? tv.team(ep) : named(i)).toUpperCase(),
      short:
        i && ep === "chicas"
          ? over || c.duel
            ? tv.team(ep).toUpperCase()
            : tv.girls[girl].name.toUpperCase()
          : null,
      power: i && girl >= 0 && !c.duel ? powers[girl] : null,
      value: view.score[i],
      on: m.turn === i,
      // Los tiros como fichas que se gastan; en el de Tito, además, las
      // mangas ganadas.
      fichas: view.shots[i],
      gratis: view.free && m.turn === i,
      mangas: t ? t.mangas[i] : null,
      // Ultra Gallo Z: la carga va junto al marcador de cada lado, solo si
      // hay (fase 68).
      extra: m.mods.charge?.charge[i]
        ? bolt + m.mods.charge.charge[i] + "/" + tv.CHARGE
        : "",
    })),
    count: view.count,
    // Las fichas ya dicen los tiros: la cuenta se queda para el lector de
    // pantalla, y se ve solo cuando dice algo más (mangas y desempates).
    calla: girl >= 0 || !(t || c.tied || c.duel),
    // Fase 68: la etiqueta es solo para un poder que cambia de ronda (las
    // Chicas); fase 65: quién sigue y cuándo.
    chip:
      girl >= 0 && !c.duel
        ? [
            tv.girls[girl].name + ": " + tv.girls[girl].tag,
            soon
              ? "sigue " + tv.girls[soon.girl].name + " " + turns(soon.in)
              : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : "",
  };
}

// El tablero de Canal 99: cada lado en su caja, con su marcador grande y sus
// tiros como fichas. La última que se gastó cae una vez (`gasta`: hace cuántos
// ms), aunque el encabezado se vuelva a pintar a media caída.
const CAE = 700;
const mangasPara = 2;
const mangas = (s) =>
  s.mangas == null
    ? ""
    : '<span class="mangas">' +
      Array.from({ length: mangasPara }, (_, i) =>
        i < s.mangas ? "★" : "☆",
      ).join("") +
      "</span>";
function fichas(s, gasta) {
  const { left, of } = s.fichas,
    una = (i) =>
      i < left
        ? s.on && !s.gratis && i === left - 1
          ? '<i class="va"></i>'
          : "<i></i>"
        : i === left && gasta < CAE
          ? '<i class="ya gasta" style="animation-delay:-' + gasta + 'ms"></i>'
          : '<i class="ya"></i>';
  return (
    '<span class="fichas" role="img" aria-label="Le quedan ' +
    left +
    " de " +
    of +
    (s.mangas == null ? "" : ". Mangas ganadas: " + s.mangas) +
    '">' +
    Array.from({ length: of }, (_, i) => una(i)).join("") +
    mangas(s) +
    "</span>"
  );
}
const lado = (s, gasta) =>
  '<span class="lado' +
  (s.on ? " on" : "") +
  '"><span class="quien"><span class="nombre">' +
  (s.short
    ? '<span class="team">' +
      s.name +
      '</span><span class="girl">' +
      s.short +
      "</span>"
    : s.name) +
  "</span>" +
  (s.gratis
    ? '<span class="libre" role="img" aria-label="Tiro extra">+1</span>'
    : "") +
  (s.extra ? '<span class="carga">' + s.extra + "</span>" : "") +
  (s.power ? poder(s.power) : "") +
  '</span> <span class="puntos' +
  (String(s.value).length > 1 ? " dos" : "") +
  '">' +
  s.value +
  "</span> " +
  fichas(s, gasta) +
  "</span>";
// UX-4: el ícono se toca y saca la etiqueta completa como globo.
const poder = ([icon, text]) =>
  '<button type="button" class="poder" aria-expanded="false">' +
  icon +
  "<span>" +
  text +
  "</span></button>";
// Cuánto hace que cada lado gastó su última ficha, según lo pintado antes.
function gastadas(out, v) {
  const now = performance.now(),
    antes = out.fichas ?? [];
  out.fichas = v.sides.map((s, i) => {
    const { left, t } = antes[i] ?? {};
    return {
      left: s.fichas.left,
      t: s.fichas.left === left - 1 ? now : s.fichas.left === left ? t : null,
    };
  });
  return out.fichas.map(({ t }) => (t == null ? CAE : Math.round(now - t)));
}

const side = (s) =>
  '<span class="' +
  (s.on ? "on" : "") +
  '">' +
  s.name +
  " " +
  s.value +
  "</span>";

// Pinta la vista en el letrero y el marcador. Sin vista (Calentar) no hay
// letrero y el marcador queda para quien lo use.
export function paint(v, sign, out) {
  sign.hidden = !v;
  if (!v?.chip) globo(out, false);
  if (!v) return;
  sign.textContent = v.turn.text;
  sign.classList.toggle("ultimo", !!v.turn.last);
  sign.classList.toggle("mine", !!v.turn.mine);
  // Nombres largos (la reta, Mugre y Pelusa): el marcador se aprieta en
  // teléfonos angostos en lugar de cortarse.
  out.classList?.toggle(
    "apretado",
    v.sides.map((s) => s.name + " " + s.value).join(" · ").length > 16,
  );
  const tablero = !!v.sides[0].fichas,
    gasta = tablero && gastadas(out, v);
  out.classList?.toggle("tablero", tablero);
  out.innerHTML =
    '<span class="marca">' +
    (tablero
      ? v.sides.map((s, i) => lado(s, gasta[i])).join(" ")
      : v.sides.map(side).join(" · ")) +
    "</span><br>" +
    '<span class="cuenta' +
    (v.calla ? " callada" : "") +
    '">' +
    v.count +
    "</span>" +
    (v.chip ? '<br><span class="activa">' + v.chip + "</span>" : "");
  out.querySelector?.(".poder")?.setAttribute("aria-expanded", String(open));
  out.onclick = toca;
}

// UX-4: en pantallas bajas la etiqueta del poder no cabe y solo queda el
// ícono. Tocar el marcador (todo él, más de 44 px; el ícono incluido) la
// saca como globo, que se cierra solo, con otro toque o al tocar fuera.
// Tocar fuera no se come el toque: escucha en captura y pasivo, así que el
// tiro empieza igual. Con la etiqueta a la vista no hace nada.
function toca(e) {
  const out = e.currentTarget;
  if (out.querySelector(".poder")?.getClientRects().length) globo(out);
}
let open = false;
export function globo(out, on = !open, ms = 3000) {
  open = on;
  out.classList?.toggle("globo", on);
  out.querySelector?.(".poder")?.setAttribute("aria-expanded", String(on));
  clearTimeout(out.cierra);
  const doc = out.ownerDocument;
  doc?.removeEventListener("pointerdown", out.fuera, true);
  if (!on) return false;
  out.cierra = setTimeout(() => globo(out, false), ms);
  out.fuera = (e) => out.contains(e.target) || globo(out, false);
  doc?.addEventListener("pointerdown", out.fuera, {
    capture: true,
    passive: true,
  });
  return true;
}

// Menú durante un tiro o un cambio de pila: la pausa queda pendiente y se
// abre al caer el tazo. El botón se queda presionado y avisa un momento.
// Otro toque la cancela. `take` la cobra (y suelta el botón) una sola vez.
export function pause(btn, ms = 1800) {
  const on = btn.getAttribute("aria-pressed") !== "true";
  btn.setAttribute("aria-pressed", String(on));
  btn.dataset.hold = on ? "Pausa al caer" : "";
  clearTimeout(btn.held);
  if (on) btn.held = setTimeout(() => (btn.dataset.hold = ""), ms);
  return on;
}
export function take(btn) {
  const on = btn.getAttribute("aria-pressed") === "true";
  btn.removeAttribute("aria-pressed");
  btn.dataset.hold = "";
  clearTimeout(btn.held);
  return on;
}
