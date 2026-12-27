// La carta de invitación (C2, ADR 0005 §3.8: «la carta de invitación es de
// cada modo»). Una página como las de screens.js (la pinta el shell,
// hub.js), el gesto del lacre (wire) y su CSS.
//
// La carta está construida en código, como pide la spec: dorso, forro,
// hoja plegada, bolsillo frontal, solapa y lacre, apilados. El arte es el
// entregado: el lacre (carta/lacre.webp), el papel de la hoja (marfil), el
// sobre (cubierta) y el forro (papel/forro.webp, en `inicio` desde C5). Se
// parte el lacre en dos con recortes complementarios.
//
// El gesto: el dedo arrastra el lacre hacia arriba; la solapa se tensa y su
// sombra crece. Antes del umbral, soltar lo regresa. Al cruzarlo, un solo
// gesto continuo basta: el lacre se parte, la solapa pivota sobre el doblez
// y la hoja sale y se despliega. No exige precisión: el umbral es corto y
// cualquier arrastre hacia arriba cuenta.
// La alternativa: el lacre es un botón (tocarlo, Enter o Espacio lo
// rompen) y «Abrir la carta» hace lo mismo. Con movimiento reducido el
// lacre no sigue al dedo y la carta se muestra abierta sin animación.
//
// Lo que se guarda lo decide el shell: la carta queda entregada antes de
// pintarse y abierta antes de animarse (onOpen), así que recargar a media
// animación o a medio gesto no la pierde ni la repite.
import { LETTER } from "./config.js";
import { cerradura, svg } from "./arte.js";
import { esc } from "./view.js";

export const TONE = "carta-club";
export const ART = {
  cubierta: "assets/club/carta/cubierta.webp",
  lacre: "assets/club/carta/lacre.webp",
  marfil: "assets/club/papel/marfil.webp",
  forro: "assets/club/papel/forro.webp",
};
// Cuánto hay que subir el lacre (px) para romperlo, y lo que dura la
// apertura (ms; la hoja termina de desplegarse).
export const UMBRAL = 56;
export const ABRE = 1600;

// La página. `open`: la carta ya abierta, quieta (después de la animación,
// o al volver a ella).
export function page(kit, { open = false, folio = "0001" } = {}) {
  const vars = Object.entries(ART)
    .map(([k, key]) => {
      const u = kit.art?.(key);
      return u ? "--carta-" + k + ":url(" + u + ")" : "";
    })
    .filter(Boolean)
    .join(";");
  const hoja =
    '<div class="hoja"' +
    (open ? "" : ' aria-hidden="true"') +
    ">" +
    '<div class="pliego"><span>' +
    esc(LETTER.lines[0]) +
    '</span></div><div class="pie">' +
    LETTER.lines
      .slice(1)
      .map((l) => "<span>" + esc(l) + "</span>")
      .join("") +
    '<span class="firma">' +
    svg(cerradura, "cerradura") +
    "<span>" +
    esc(LETTER.sign) +
    '</span></span><b class="registro">Nº ' +
    esc(folio) +
    "</b></div></div>";
  return {
    title: "Una carta para ti",
    body:
      '<div class="carta" data-estado="' +
      (open ? "leida" : "cerrada") +
      '"' +
      ' style="' +
      vars +
      '">' +
      '<div class="sobre">' +
      '<i class="dorso" aria-hidden="true"></i>' +
      '<i class="sombra" aria-hidden="true"></i>' +
      hoja +
      '<i class="bolsillo" aria-hidden="true"></i>' +
      '<i class="solapa" aria-hidden="true"><i class="cara"></i><i class="dentro"></i></i>' +
      (open
        ? ""
        : '<button class="lacre" type="button" aria-label="Romper el lacre y abrir la carta">' +
          '<i class="mitad a"></i><i class="mitad b"></i></button>') +
      "</div>" +
      "</div>",
    actions: open
      ? [
          ["Presentarse", "enter", "gold"],
          ["Volver", "home", "small"],
        ]
      : [
          ["Abrir la carta", "open", "gold"],
          ["Más tarde", "later", "small"],
        ],
    tone: TONE,
    cue: null,
    pick: null,
    once: null,
  };
}

// DOM: el gesto del lacre. `broke()` corre una vez, al romperse (el shell
// guarda la apertura y suena); `shown()` cuando la hoja terminó de
// desplegarse (de inmediato con movimiento reducido). Devuelve `open()`,
// la misma apertura para el botón «Abrir la carta».
export function wire(
  root,
  { broke, shown, reduced = false, wait = setTimeout },
) {
  const carta = root.querySelector(".carta"),
    lacre = root.querySelector(".lacre");
  if (!carta || !lacre) return () => {};
  let from = null,
    done = false;
  const tension = (t) => {
    if (reduced) return;
    carta.style.setProperty("--t", t.toFixed(3));
  };
  function open() {
    if (done) return;
    done = true;
    from = null;
    carta.classList.remove("tirando");
    carta.style.removeProperty("--t");
    carta.dataset.estado = "abierta";
    lacre.disabled = true;
    broke();
    wait(shown, reduced ? 0 : ABRE);
  }
  lacre.onpointerdown = (e) => {
    if (done) return;
    lacre.setPointerCapture?.(e.pointerId);
    from = { y: e.clientY, moved: 0 };
    carta.classList.add("tirando");
  };
  lacre.onpointermove = (e) => {
    if (!from) return;
    const up = Math.max(0, from.y - e.clientY);
    from.moved = Math.max(from.moved, Math.abs(from.y - e.clientY));
    if (up >= UMBRAL) return open();
    tension(up / UMBRAL);
  };
  // Tocar el lacre, Enter o Espacio: la alternativa sin arrastre. Un
  // arrastre que no llegó al umbral no cuenta como toque.
  let dragged = false;
  lacre.onpointerup = lacre.onpointercancel = () => {
    if (!from) return;
    // Antes del umbral, el lacre regresa (transición de CSS).
    dragged = from.moved > 8;
    from = null;
    carta.classList.remove("tirando");
    carta.style.removeProperty("--t");
  };
  lacre.onclick = () => {
    if (dragged) return void (dragged = false);
    open();
  };
  return open;
}

// El CSS de la carta. Solo se animan transform y opacity. Va con el CSS del
// Club (index.js).
export const css = `
section.${TONE} {
  --c-marfil: #f5e7ca;
  --c-tinta: #191722;
  --c-borgona: #641c38;
  --c-insignia: #ffd21a;
  background: radial-gradient(ellipse at 50% 38%, #2b2735, #110f17 72%);
  color: var(--c-marfil);
  text-align: center;
}
section.${TONE} h1 {
  color: var(--c-marfil);
  text-shadow: none;
  transform: none;
  font: clamp(26px, 4.6vh, 40px) / 1 Anton, sans-serif;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  margin: 4px 0 6px;
}
section.${TONE} button {
  background: #fffaf0;
  color: var(--c-tinta);
  border: 2px solid var(--c-tinta);
  box-shadow: 3px 3px 0 #000;
  font: 800 16px "Barlow Condensed", sans-serif;
}
section.${TONE} button.gold {
  background: var(--c-insignia);
  box-shadow: 3px 3px 0 var(--c-borgona);
}
section.${TONE} button.small {
  background: transparent;
  color: var(--c-marfil);
  border-color: transparent;
  box-shadow: none;
  text-decoration: underline;
}
.carta {
  --t: 0;
  position: relative;
  width: min(86vw, 340px);
  height: min(58vh, 430px);
  margin: 6px auto 4px;
}
.carta .pista {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  color: #cfc6b4;
  font: 600 14px "Barlow Condensed", sans-serif;
}
.carta .sobre {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 22px;
  height: 52%;
}
.carta .sobre > i,
.carta .hoja,
.carta .lacre {
  position: absolute;
}
.carta .dorso {
  inset: 0;
  background: var(--carta-forro, none) center / 64px repeat, #5c0d1d;
  border-radius: 4px;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.55);
}
/* Dos mitades rígidas articuladas en el doblez. */
.carta .hoja {
  left: 5%; right: 5%; bottom: 4%; height: 170%; z-index: 1;
  color: var(--c-tinta); text-align: left; pointer-events:none;
  font: 600 clamp(16px, 2.6vh, 20px) / 1.15 "Barlow Condensed", sans-serif;
  perspective: 850px;
}
.carta .pliego, .carta .pie {
  position:absolute; left:0; right:0; height:50%; box-sizing:border-box;
  display:flex; flex-direction:column; padding:0 9%;
  background:var(--carta-marfil) center / 256px, var(--c-marfil);
  box-shadow:inset 0 0 20px #79420624,0 2px 4px #10091726;
}
.carta .pliego {
  top:0; z-index:2; transform-origin:bottom; transform:rotateX(-180deg);
  justify-content:flex-end; padding-bottom:6%;
}
.carta .pliego::after {
  content:""; position:absolute; inset:0;
  background:var(--carta-marfil) center / 256px, var(--c-marfil);
  box-shadow:inset 0 0 20px #79420633;
}
.carta .pliego::before {
  content:"✦"; color:#f4cd82; text-align:center; display:grid; place-items:center; font:22px Georgia,serif; position:absolute; top:12%; left:8%; right:8%; height:20%;
  background:var(--carta-cubierta) center 3% / cover; border-bottom:2px solid #bd9645;
}
.carta .pie { top:50%; padding-top:4%; border-top:1px solid #b8a17866; }
.carta .registro {
  position:absolute; bottom:8%; right:8%; padding:2px 6px;
  font: bold 12px monospace; color:#74243a; border:1px solid;
  transform:rotate(-6deg); opacity:.85;
}
.carta .hoja .firma {
  margin-top: 0.6em;
  display: flex;
  align-items: center;
  gap: 8px;
  font: 400 15px / 1.1 Anton, sans-serif;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: var(--c-borgona);
}
.carta .hoja .cerradura {
  width: 26px;
  height: 26px;
  flex: none;
}
.carta .bolsillo {
  inset: 0;
  z-index: 2;
  background: var(--carta-cubierta) center / 100% 100%, #54142a;
  clip-path: polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%);
  border-radius: 4px;
}
.carta .sombra {
  left: 0;
  right: 0;
  top: 0;
  height: 64%;
  z-index: 3;
  background: linear-gradient(rgba(0, 0, 0, 0.5), transparent);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  opacity: calc(0.35 + var(--t) * 0.45);
  transform: translateY(calc(var(--t) * 7px));
  transition:
    opacity 0.25s,
    transform 0.25s;
}
.carta .solapa {
  left: 0;
  right: 0;
  top: 0;
  height: 60%;
  z-index: 4;
  transform-origin: 50% 0;
  transform-style: preserve-3d;
  transform: perspective(700px) rotateX(calc(var(--t) * -22deg));
  transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.5, 1);
}
.carta .solapa > i {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}
.carta .solapa .cara {
  background: var(--carta-cubierta) center top / 100% 167%, #54142a;
}
.carta .solapa .dentro {
  background: var(--carta-forro, none) center / 64px repeat, #5c0d1d;
  transform: rotateX(180deg);
}
.carta .lacre {
  left: 50%;
  top: 60%;
  width: 34%;
  aspect-ratio: 1;
  z-index: 5;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  box-shadow: none;
  border-radius: 50%;
  touch-action: none;
  cursor: grab;
  transform: translate(-50%, calc(-50% - var(--t) * 44px))
    rotate(calc(var(--t) * -4deg));
  transition: transform 0.25s cubic-bezier(0.3, 1.6, 0.5, 1);
}
section.${TONE} .carta .lacre {
  background: none;
  border: 0;
  box-shadow: none;
}
.carta .lacre:focus-visible {
  outline: 3px solid var(--c-insignia);
  outline-offset: 4px;
}
.carta .lacre .mitad {
  position: absolute;
  inset: 0;
  background: var(--carta-lacre, none) center / contain no-repeat;
  filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.45));
  transition:
    transform 0.35s ease-out,
    opacity 0.35s ease-in 0.1s;
}
/* Recortes complementarios: una grieta en zigzag por el centro. */
.carta .lacre .a {
  clip-path: polygon(0 0, 52% 0, 44% 22%, 56% 41%, 45% 60%, 55% 79%, 47% 100%, 0 100%);
}
.carta .lacre .b {
  clip-path: polygon(52% 0, 100% 0, 100% 100%, 47% 100%, 55% 79%, 45% 60%, 56% 41%, 44% 22%);
}
.carta.tirando .solapa,
.carta.tirando .lacre,
.carta.tirando .sombra {
  transition: none;
}
/* Abierta: el lacre se parte, la solapa pivota sobre el doblez y la hoja
   sale y se despliega al frente. */
.carta[data-estado="abierta"] .lacre {
  pointer-events: none;
  transform: translate(-50%, -50%);
}
.carta[data-estado="abierta"] .lacre .a {
  transform: translate(-30%, 22%) rotate(-24deg);
  opacity: 0;
}
.carta[data-estado="abierta"] .lacre .b {
  transform: translate(30%, 26%) rotate(20deg);
  opacity: 0;
}
.carta[data-estado="abierta"] .solapa {
  transform: perspective(700px) rotateX(-180deg);
  opacity: 0;
  transition:
    transform 0.45s cubic-bezier(0.5, 0, 0.3, 1) 0.12s,
    opacity 0.35s 0.75s;
}
.carta[data-estado="abierta"] .sombra {
  opacity: 0;
}
section.carta-club h1 { position:absolute; clip-path:inset(50%); width:1px; height:1px; overflow:hidden; }
section.carta-club .gold { font-size:18px; }
section.carta-club:has(.carta[data-estado="abierta"]) > button { visibility:hidden; }
.carta[data-estado="cerrada"] .sobre {
  animation: deposito .38s ease-out both;
}
.carta[data-estado="cerrada"]:not(.tirando) .lacre {
  animation: destello 2.6s ease-in-out infinite;
}
@keyframes deposito {
  from { transform:translateY(-12%) rotate(-6deg); opacity:0 }
  75% { transform:translateY(2%) rotate(1deg) }
  to { transform:none; opacity:1 }
}
@keyframes destello { 50% { filter:brightness(1.22) drop-shadow(0 2px 5px #f6c77477) } }
.carta[data-estado="abierta"] :is(.dorso,.bolsillo) {
  animation: guardar .47s .62s ease-in both;
}
@keyframes guardar {
  0% { transform:none }
  85% { opacity:1 }
  100% { transform:translateY(130%) rotate(7deg); opacity:0 }
}
.carta[data-estado="abierta"] .hoja { animation: extraer .74s .39s ease-in-out both }
@keyframes extraer {
  0% { transform:none; z-index:1 }
  50% { transform:translateY(-48%); z-index:1 }
  51% { z-index:6 }
  100% { transform:none; z-index:6 }
}
.carta[data-estado="abierta"] .pliego { animation: pliegue .49s .86s ease-out both }
@keyframes pliegue { from {transform:rotateX(-180deg)} to {transform:none} }
.carta[data-estado="abierta"] .pliego::after { animation: reverso .49s .86s steps(1) both }
@keyframes reverso { 0% {opacity:1} 35%,100% {opacity:0} }
.carta[data-estado="abierta"] .registro { animation: numero .22s 1.35s ease-in both }
@keyframes numero {
  from {opacity:0; transform:scale(2) rotate(-12deg)}
  80% {opacity:1; transform:scale(.93) rotate(-6deg)}
}
.carta[data-estado="leida"] .pliego { transform:none }
.carta[data-estado="leida"] :is(.dorso,.bolsillo,.solapa,.sombra) { opacity:0 }
.carta[data-estado="leida"] .pliego::after { display:none }
@media (prefers-reduced-motion: reduce) {
  .carta *, .carta *::after {
    transition: none !important;
    animation: none !important;
  }
}

`;
