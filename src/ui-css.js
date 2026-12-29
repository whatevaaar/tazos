// Estilos de las pantallas que tocó UX-3. Van después de los de index.html
// (al final del body), así que ganan a igual especificidad. El build no
// empaqueta CSS suelto: este módulo lo inserta al cargarse.
export const css = `
.transform-hint:not([hidden]) {
 text-shadow:none;
 display:block;
 width:fit-content;
 margin:5px auto;
 padding:4px 12px;
 color:#191128;
 background:#ffdb48;
 border:2px solid #191128;
 box-shadow:3px 3px #191128;
 font:bold 14px/1.12 system-ui;
 text-align:center;
}
.lift:has(.transform-hint) .disc {touch-action:none;-webkit-touch-callout:none}

.dock:has(.aqua-gift){gap:5px}
.dock:has(.aqua-gift) button{padding-inline:1px;min-width:0}
.dock:has(.aqua-gift) b{font-size:clamp(16px,4.7vw,22px)}
.dock:has(.aqua-gift) span{font-size:clamp(11px,3.2vw,13px)}
.dock .aqua-gift{border-color:#77efff;background:linear-gradient(155deg,#14687a,#152345)}
.dock .aqua-gift span{color:#8ffaff;opacity:1}
.packet.aqua-pack .body,.packet.aqua-pack .strip{background:repeating-linear-gradient(115deg,#007588 0 13px,#005b7d 13px 26px);color:#fff}
.packet.aqua-pack b{color:#9cffff}

/* Tutorial: bajo el HUD de arriba, nunca sobre la torre (src/ui.js, seat). */
#coach {
  position: absolute;
  left: 0;
  right: 0;
  top: 22%;
  margin: 0 auto;
  box-sizing: border-box;
  width: fit-content;
  max-width: 94%;
  padding: 8px 14px;
  color: var(--ink);
  background: var(--paper);
  border: 2px solid var(--ink);
  border-radius: 12px;
  box-shadow: 3px 3px var(--ink);
  font: 800 clamp(17px, 4.9vw, 20px)/1.12 "Barlow Condensed", sans-serif;
  text-align: center;
  text-wrap: balance;
  pointer-events: none;
  z-index: 2;
}
/* Pantallas bajas: más chica, para que quepa entre el HUD y la torre. */
#coach.compact {
  padding: 5px 10px;
  font-size: 15px;
}

/* El botón principal nunca bajo el pliegue: cortinillas, el show en vivo
   de Tito y la pausa fijan sus acciones abajo, como el álbum. */
section:has(.regla) .actions {
  position: sticky;
  bottom: calc(-1 * max(14px, env(safe-area-inset-bottom)));
  margin-bottom: calc(-1 * max(14px, env(safe-area-inset-bottom)));
  padding: 12px 0 calc(4px + max(14px, env(safe-area-inset-bottom)));
  flex-direction: column;
  gap: 0;
  background: linear-gradient(#0000, #070b0bd9 22px);
}
section:has(.regla) .actions button {
  flex: none;
  min-height: 48px;
  margin: 3px 0;
  font-size: inherit;
  white-space: normal;
}

/* Con dos salidas, el sonido comparte la primera fila con Continuar. */
section.pausa .actions {
  flex-flow: row wrap;
  gap: 8px;
  background: none;
}
section.pausa .actions button {
  flex: 1 1 0;
  min-width: 0;
  margin: 0;
}
section.pausa .actions .gold {
  flex-basis: 100%;
}
section.pausa .actions button.sound {
  flex: 0 0 48px;
}
section.pausa .actions:has(button:nth-child(4)) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, calc(50% - 72px)) 48px;
  gap: 18px 16px;
  max-width: 410px;
  margin-inline: auto;
}
section.pausa .actions small {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 16px;
}
section.pausa .actions:has(button:nth-child(4)) .gold {
  grid-column: span 2;
}
section.pausa .actions button:nth-child(4) {
  grid-column: span 2;
}
section.pausa .actions button:not(.gold) {
  min-height: 52px;
  padding: 9px 6px;
  font-size: clamp(15px, 4.4vw, 18px);
  line-height: 1.2;
}
section.pausa .actions button.sound {
  padding: 0;
  font-size: 0;
  background: var(--paper) center / 26px no-repeat
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2316130f' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath fill='%2316130f' d='M3 9h4l5-4v14l-5-4H3Z'/%3E%3Cpath d='M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13'/%3E%3C/svg%3E");
}
section.pausa .actions button.sound.off {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b8401c' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath fill='%2316130f' stroke='%2316130f' d='M3 9h4l5-4v14l-5-4H3Z'/%3E%3Cpath d='m16 9 6 6M22 9l-6 6'/%3E%3C/svg%3E");
}

/* Tutorial sobre un diálogo que no deja sitio (UX-2, decisión del PO): el
   diálogo se calla mientras está la tarjeta (src/ui.js, seat). */
main:has(#coach:not([hidden])) #say.tapado {
  visibility: hidden;
}

/* Una acción que no hace nada es una etiqueta, no un botón. */
section > span.label {
  display: block;
  margin: 12px auto;
  text-align: center;
  color: var(--sun);
  font: 700 18px "Barlow Condensed", sans-serif;
}

/* Elegir rival: los pies de cada tazo, legibles (12 px como mínimo). */
section:has(.foes) #grid button {
  font-size: 12px;
}

/* ¿Cómo pone?: el enlace se queda igual, el dedo atina en 44 px. */
section details summary {
  display: inline-block;
  padding: 14px 6px;
  margin: -14px -6px;
}

/* Primer arranque: Calentar lleva la mano y el sobre espera (las campañas,
   en ui/home-css.js). */
section.novato .dock .ready:not(.welcome) {
  border-color: #fff4d544;
  animation: none;
  box-shadow: none;
}
section.novato .dock .ready:not(.welcome) span {
  color: var(--paper);
  opacity: 0.75;
}
section.novato .dock .ready:not(.welcome) svg {
  animation: none;
  opacity: 0.6;
}

/* Los sobres de bienvenida: el aviso va en dos renglones sin que el dock
   crezca, y las salidas caben con «Abrir otro». */
.dock .ready.welcome {
  gap: 1px;
}
.dock .ready.welcome svg {
  width: clamp(22px, 4.6vh, 44px);
}
.dock .ready.welcome span {
  font-size: 12px;
  line-height: 1;
}
section > button.half {
  display: inline-block;
  width: calc(50% - 5px);
}
section > button.half + button.half {
  margin-left: 10px;
}
@media (max-height: 700px) {
  section:has(> .spill) h1 {
    margin: 0 auto;
  }
}

/* El sobre en espera: si lo tocas, se sacude y dice cuánto falta. */
.nudge {
  animation: nudge 0.42s ease-in-out;
}
@keyframes nudge {
  20%, 60% { translate: -5px 0; }
  40%, 80% { translate: 5px 0; }
}
@media (prefers-reduced-motion: reduce) {
  .nudge {
    animation: none;
    outline: 3px solid var(--sun);
    outline-offset: 2px;
  }
}

/* Eclipse (C5, el tazo del Club; el render de la mesa está en
   src/render/finishes.js). La toma B entra detrás de una sombra redonda que
   cruza la cara, con borde de tinta y una corona amarilla: nunca por
   franjas, como el lenticular. --t la mueve: arrastrar en la vitrina,
   tocar en las hojas del Club (.flip). Con movimiento reducido, el toque
   cambia de toma sin barrido. */
.vitrina .lent.eclipse,
.lenti.eclipse .b {
  --luna: calc(var(--t) * 125% - 75%) calc(30% + var(--t) * 20%);
  -webkit-mask: radial-gradient(60% 60% at var(--luna), #000 calc(100% + 3px), #0000 calc(100% + 4px));
  mask: radial-gradient(60% 60% at var(--luna), #000 calc(100% + 3px), #0000 calc(100% + 4px));
}
.vitrina .lent.eclipse::after,
.lenti.eclipse .b::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(
    60% 60% at var(--luna),
    #19172200 calc(100% - 14px),
    #19172266 calc(100% - 4px),
    #191722 calc(100% - 3px) 100%,
    #ffd21a 100% calc(100% + 3px),
    #0000 calc(100% + 3px)
  );
  mix-blend-mode: normal;
}
.lenti.eclipse::after {
  display: none;
}
.lenti.eclipse {
  box-shadow:
    0 0 0 3px #191722,
    0 0 22px #ffd21a66,
    6px 8px 0 #191722;
  transition: --t 0.9s cubic-bezier(0.5, 0, 0.3, 1);
}
.lenti.eclipse.spin {
  animation: eclipse 4.2s ease-in-out infinite alternate;
}
@keyframes eclipse {
  0%, 25% { --t: 0; }
  75%, 100% { --t: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .lenti.eclipse {
    transition: none;
  }
  .lenti.eclipse.spin {
    animation: none;
  }
}
`;

// Se agrega una sola vez, al final del body (en Node no hay document).
export function addStyles(doc, text = css, id = "ux3") {
  const s = doc.createElement("style");
  s.id = id;
  s.textContent = text;
  doc.body.append(s);
  return s;
}
if (globalThis.document) addStyles(globalThis.document);
