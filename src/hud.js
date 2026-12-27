// El encabezado de la mesa (UX-2): uno solo para la calle y Canal 99, la
// composición de la fase 68. Fila 1: [☰] [letrero de turno] ··· [marcador].
// `paint` solo pinta una vista y no sabe de qué modo viene; cada modo arma
// la suya con funciones puras (`street`, `onAir`) que se prueban en Node.
// ADR 0005 (M7): `format.hud(m)` puede devolver esta misma vista.
//
// Vista: {
//   turn: { text, mine },            letrero («Tu turno», amarillo si tiras tú)
//   sides: [{ name, short?, value, on, extra? }, …],   tú y el rival
//   count,                           la línea bajo el marcador
//   chip?,                           poder activo (etiqueta de regla)
// }
// `short` es el nombre en pantallas bajas, donde la etiqueta no cabe: lleva
// el poder como ícono junto al nombre («ITZEL 0 ⬇75 %»).
import { canal99 as tv } from "./modes/index.js";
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

// La calle: de a mentís, de a devis y la reta.
export function street(m, named) {
  const over = !m.table.length,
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
      value: m.won[i].length,
      on: m.turn === i,
    })),
    count: "EN LA MESA " + m.table.length,
  };
}

// Canal 99: el turno sabe de pilas que llegan (`airing`), de Vicky y del
// desempate; la cuenta, de tiros, mangas y desempates.
export function onAir(m, { airing, offering, named }) {
  const c = m.canal,
    t = c.tito,
    over = c.winner != null,
    // Fase 67: mientras llega una pila o una manga nadie tira, así que el
    // letrero todavía no dice «Tu turno». Mientras Vicky ofrece repetir, es
    // de ella.
    mine = !m.turn && !airing && !offering,
    girl = over ? -1 : offering ? 1 : c.ep === "chicas" ? tv.girl(m) : -1,
    soon = over || offering || girl < 0 ? null : tv.nextGirl(m),
    turns = (k) => "en " + k + (k > 1 ? " turnos" : " turno"),
    score = (i) =>
      c.duel ? (c.duel.got[i] ?? "–") : t ? t.pts[i] : tv.tally(m).score[i],
    next = tv.turnOf(m);
  return {
    turn: {
      mine: mine && !over,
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
                ? "Tu turno"
                : // Fase 68: el rival se nombra una vez, en el marcador.
                  "Su turno",
    },
    sides: [0, 1].map((i) => ({
      // Fase 68: el lado de las Chicas es del equipo; la que manda se
      // nombra una vez, en la etiqueta con su poder, o en el marcador con
      // su ícono donde la etiqueta no cabe.
      name: (i && c.ep === "chicas" ? tv.team(c.ep) : named(i)).toUpperCase(),
      short:
        i && c.ep === "chicas"
          ? over || c.duel
            ? tv.team(c.ep).toUpperCase()
            : tv.girls[girl].name.toUpperCase()
          : null,
      power: i && girl >= 0 && !c.duel ? powers[girl] : null,
      value: score(i),
      on: m.turn === i,
      // Ultra Gallo Z: la carga va junto al marcador de cada lado, solo si
      // hay (fase 68).
      extra: c.charge?.[i] ? bolt + c.charge[i] + "/" + tv.CHARGE : "",
    })),
    count: c.duel
      ? (c.tied ? "EMPATE " + c.tied.join("–") : "MANGA EMPATADA") +
        " · UNO Y UNO"
      : c.tied
        ? "DESEMPATE " + tv.tally(m).tb.join("–")
        : t
          ? "MANGA " +
            (t.manga + 1) +
            "/3 · " +
            t.mangas[0] +
            "–" +
            t.mangas[1] +
            (over ? "" : " · TIRO " + tv.titoTurn(m) + "/" + tv.PER_MANGA)
          : over
            ? "FINAL"
            : "TIRO " +
              next.n +
              "/" +
              tv.SIDE +
              (next.free ? " · EXTRA " + next.extra + "/" + (tv.RUN - 1) : ""),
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

const side = (s) =>
  '<span class="' +
  (s.on ? "on" : "") +
  '">' +
  (s.short
    ? '<span class="team">' +
      s.name +
      '</span><span class="girl">' +
      s.short +
      "</span>"
    : s.name) +
  " " +
  s.value +
  (s.extra ? " " + s.extra : "") +
  // UX-4: el ícono se toca y saca la etiqueta completa como globo.
  (s.power
    ? '<button type="button" class="poder" aria-expanded="false">' +
      s.power[0] +
      s.power[1] +
      "</button>"
    : "") +
  "</span>";

// Pinta la vista en el letrero y el marcador. Sin vista (Calentar) no hay
// letrero y el marcador queda para quien lo use.
export function paint(v, sign, out) {
  sign.hidden = !v;
  if (!v?.chip) globo(out, false);
  if (!v) return;
  sign.textContent = v.turn.text;
  sign.classList.toggle("mine", !!v.turn.mine);
  // Nombres largos (la reta, Mugre y Pelusa): el marcador se aprieta en
  // teléfonos angostos en lugar de cortarse.
  out.classList?.toggle(
    "apretado",
    v.sides.map((s) => (s.short ?? s.name) + " " + s.value).join(" · ").length >
      16,
  );
  out.innerHTML =
    '<span class="marca">' +
    v.sides.map(side).join(" · ") +
    '</span><br><span class="cuenta">' +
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
