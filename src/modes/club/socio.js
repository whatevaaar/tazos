// La iniciación y la credencial del socio (C5, ADR 0005 §3.8). Vistas puras
// como las de view.js (el shell, hub.js, las pinta) y el CSS de la escena.
//
// La escena (la spec de preproducción, «Iniciación»; ADR 0005, C5):
// 1. La misma hoja de resultado recibe APROBADO (view.approved): se perfora
//    la credencial, se imprime el número de socio y la credencial entra a
//    la carpeta. Es CSS sobre la hoja de C3 (abajo), sin escena aparte.
// 2. El tazo del Club se revela (tazo): el Eclipse, que ya entró al álbum
//    al aprobar (run.pay, guardado antes de pintar nada).
// 3. Se elige el tazo del saldo (view.pick, C3).
// La credencial se vuelve a consultar desde el expediente (credencial).
//
// Identidades ambiguas (docs/estetica/club.md): nadie firma. Quien expide
// la credencial está tachado; el tazo lleva el alias, no un nombre.
import { MEMBER, names, takeNames, twoTake } from "../../collection.js";
import { cerradura, svg } from "./arte.js";
import { esc, fecha, TONE } from "./view.js";

// ¿Ya tiene el tazo del socio? (lo pagó run.pay).
const paid = (p) => !!p.member?.eclipse?.paid;

// Paso 2: el tazo del Club, con su segunda lectura (rewardReveal sin
// empaque). Se toca o se arrastra para ver la otra toma (wire).
export const tazo = (p = null, id = p?.member?.eclipse?.latest ?? MEMBER) => ({
  title: "La chapa del Club",
  quote: {
    text:
      p?.passed > 1
        ? "Una Eclipse por cada examen aprobado."
        : "Tu membresía es permanente. Esta chapa no se apuesta nunca.",
  },
  container: null,
  items: [
    {
      lenti: id,
      cls: "eclipse big spin",
      note:
        esc(names[id]) +
        " · " +
        takeNames[twoTake(id)] +
        " · tócala o arrástrala",
    },
  ],
  pick: null,
  actions: [["Elegir tu chapa del saldo", "pick", "gold"]],
  cue: "reveal",
  tone: TONE,
});

// La credencial, para volver a consultarla desde el expediente. Una página
// como las de screens.js ({ title, body, actions, tone… }). kit.lenti pinta
// el tazo si ya es tuyo.
export function credencial(p, kit) {
  const m = p.member;
  if (!m) return null;
  const row = (k, v) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>";
  return {
    title: "Credencial",
    body:
      '<div class="credencial-grande">' +
      '<span class="perforacion" aria-hidden="true"></span>' +
      svg(cerradura, "cerradura") +
      '<b class="club">El Club de la Última Chapa</b>' +
      '<dl class="filas">' +
      row("Socio Nº", esc(m.number)) +
      row("Rango", esc(m.rank ?? "")) +
      (m.since ? row("Desde", fecha(m.since)) : "") +
      row("Membresía", "Permanente") +
      row(
        "Expide",
        '<s class="tachado" aria-label="ilegible">' +
          "\u2588".repeat(7) +
          "</s>",
      ) +
      "</dl>" +
      (paid(p) ? kit.lenti(MEMBER, "eclipse") : "") +
      "</div>",
    actions: [["Al expediente", "hub", "gold"]],
    tone: TONE,
    cue: null,
    pick: null,
    once: null,
  };
}

// DOM: cada tazo Eclipse de `root` cambia de toma al tocarlo (.flip) y
// sigue al dedo al arrastrarlo (--t). Sin giroscopio. Con movimiento
// reducido, el toque cambia de toma sin barrido (ui-css.js).
export function wire(root) {
  for (const el of root.querySelectorAll(".lenti.eclipse")) {
    let from = null,
      moved = 0;
    el.onpointerdown = (e) => {
      el.setPointerCapture?.(e.pointerId);
      from = { x: e.clientX, t: el.classList.contains("flip") ? 1 : 0 };
      moved = 0;
      el.classList.remove("spin");
    };
    el.onpointermove = (e) => {
      if (!from) return;
      const dx = e.clientX - from.x;
      moved = Math.max(moved, Math.abs(dx));
      if (moved < 6) return;
      const t = Math.min(1, Math.max(0, from.t + dx / el.clientWidth));
      el.style.setProperty("--t", t);
      el.classList.add("held");
    };
    el.onpointerup = el.onpointercancel = () => {
      if (!from) return;
      const t = Number(el.style.getPropertyValue("--t") || 0);
      el.style.removeProperty("--t");
      el.classList.remove("held");
      // Un toque cambia de toma; un arrastre se queda en la más cercana.
      el.classList.toggle("flip", moved < 6 ? !from.t : t > 0.5);
      from = null;
    };
  }
}

// La escena sobre la hoja de C3 y la credencial grande. Va con el CSS del
// Club (index.js), después del de css.js.
export const css = `
/* Iniciación: la misma hoja recibe APROBADO; se perfora la credencial, se
   imprime el número y la credencial entra a la carpeta. */
.expediente .hoja.sellada .credencial-socio {
  position: relative;
  padding-left: 40px;
  overflow: hidden;
  animation: carpeta 0.6s 1.9s cubic-bezier(0.3, 0.7, 0.3, 1) both;
}
.expediente .hoja.sellada .credencial-socio::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 14px;
  height: 14px;
  margin-top: -7px;
  border-radius: 50%;
  background: var(--c-tinta);
  box-shadow: inset 2px 2px 0 #000a, 0 0 0 2px var(--c-gris);
  animation: perfora 0.22s 0.7s steps(2, jump-none) both;
}
.expediente .hoja.sellada .credencial-socio b {
  display: inline-block;
  white-space: nowrap;
  animation: imprime 0.8s 1s steps(6, end) both;
}
.expediente .hoja.sellada .credencial-socio::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  height: 7px;
  background: var(--c-borgona);
  border-radius: 0 0 8px 8px;
  animation: solapa 0.6s 1.9s both;
}
@keyframes perfora {
  from { transform: scale(0); }
  to { transform: scale(1); }
}
@keyframes imprime {
  from { opacity: 0; transform: translateX(-6px); }
  to { opacity: 1; transform: none; }
}
@keyframes carpeta {
  from { transform: translateY(-10px) rotate(-1.5deg); }
  to { transform: none; }
}
@keyframes solapa {
  from { opacity: 0; }
  to { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .expediente .hoja.sellada .credencial-socio,
  .expediente .hoja.sellada .credencial-socio::before,
  .expediente .hoja.sellada .credencial-socio::after,
  .expediente .hoja.sellada .credencial-socio b {
    animation: none;
  }
}

/* La credencial en el expediente se abre (un botón). */
button.credencial.socio {
  width: 100%;
  text-align: left;
  cursor: pointer;
}

/* La credencial grande. */
.credencial-grande {
  position: relative;
  margin: 8px 0;
  padding: 16px 16px 12px 48px;
  background: #fffaf0;
  border: 2px solid var(--c-tinta);
  border-radius: 12px;
  box-shadow: 4px 4px 0 var(--c-borgona);
}
.credencial-grande .perforacion {
  position: absolute;
  left: 16px;
  top: 22px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--c-tinta);
  box-shadow: 0 0 0 2px var(--c-gris);
}
.credencial-grande .cerradura {
  float: right;
  width: 44px;
  height: 44px;
}
.credencial-grande .club {
  display: block;
  font: 22px/1.05 Anton, sans-serif;
  text-transform: uppercase;
  color: var(--c-borgona);
}
.credencial-grande dl.filas {
  clear: both;
  margin: 10px 0 6px;
  font: 600 16px/1.3 "Barlow Condensed", sans-serif;
}
.credencial-grande dl.filas div {
  display: flex;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px dotted var(--c-gris);
}
.credencial-grande dl.filas dt {
  flex: 1;
  color: var(--c-gris);
}
.credencial-grande dl.filas dd {
  margin: 0;
  font-family: ui-monospace, "Courier New", monospace;
}
.credencial-grande .tachado {
  text-decoration: none;
  letter-spacing: -1px;
}
.credencial-grande .lenti {
  width: min(40vw, 20vh);
}
section.expediente .lenti.eclipse {
  touch-action: none;
}
`;
