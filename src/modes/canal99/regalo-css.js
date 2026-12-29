// Estilos de la victoria con su regalo (regalo.js): el piso del programa, el
// golpe de «¡Ganaste!» y dos cajas que caen. Solo se mueven transform y
// opacity, una vez; con movimiento reducido todo aparece en su lugar. Los
// botones de abajo no se pueden tocar hasta que se ven, para que el último
// toque de la mesa no se salte el regalo.
//
// --g: la unidad; achica todo junto en pantallas bajas.
export const css = `
section.regalo {
  --g: min(100vw / 390, 100dvh / 720);
  isolation: isolate;
  overflow: clip;
  justify-content: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(11 * var(--g));
  padding:
    max(calc(16 * var(--g)), env(safe-area-inset-top))
    max(16px, env(safe-area-inset-right))
    max(12px, env(safe-area-inset-bottom))
    max(16px, env(safe-area-inset-left));
  background: linear-gradient(#04121f9c, #04121fd9), var(--piso, none) center / cover, #07091d;
}
/* El renglón de un logro nuevo, al pie, también cabe sin deslizar. */
section.regalo:has(.logro) { --g: min(100vw / 390, 100dvh / 755); }
section.regalo::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: repeating-conic-gradient(#ffd34d2b 0 8deg, #0000 8deg 18deg);
  pointer-events: none;
}
section.regalo [hidden] { display: none; }
section.regalo h1 {
  margin: 0;
  font-size: calc(58 * var(--g));
  line-height: 1.1;
  transform: rotate(-4deg);
  text-transform: uppercase;
}
.regalo .cabeza {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
}
.regalo .placa {
  padding: 4px 12px;
  background: var(--paper);
  color: var(--ink);
  border: 3px solid var(--ink);
  border-radius: 9px;
  box-shadow: 3px 3px 0 var(--chili);
  font: calc(36 * var(--g))/1.1 Anton, sans-serif;
  white-space: nowrap;
}
.regalo .placa small {
  display: block;
  margin: 0;
  color: var(--ink);
  font: 800 13px/1.1 "Barlow Condensed", sans-serif;
}
.regalo .porque { margin: 0; color: #fff4d5; font-size: 16px; }
.cortesia {
  align-self: stretch;
  margin: 0 calc(-1 * max(16px, env(safe-area-inset-left)));
  background: #07091d;
}
.cortesia::before {
  content: "";
  display: block;
  height: 8px;
  background: linear-gradient(90deg, #fff5da 14%, #ffdc29 14% 28%, #38faff 28% 42%, #68ef58 42% 56%, #ff43ab 56% 70%, #f2393b 70% 84%, #4250ff 84%);
}
.regalo .cortesia b {
  display: block;
  padding: 3px;
  color: #fff;
  font: 700 15px/1.2 "Barlow Condensed", sans-serif;
  letter-spacing: 0.5px;
  text-shadow: none;
  transform: none;
  -webkit-text-stroke: 0;
}
section.regalo .pide {
  position: static;
  width: auto;
  min-height: 1.15em;
  margin: 0;
  color: #fff4d5;
  font: calc(28 * var(--g))/1.15 Anton, sans-serif;
  text-shadow: 0 3px 0 #000, 0 0 12px #000a;
}
.regalo .ads {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  width: min(100%, 460px, 60dvh);
}
.regalo button.ad {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  padding: 0 0 calc(9 * var(--g));
  background: var(--paper);
  color: var(--ink);
  border: 3px solid #10092b;
  border-radius: 14px;
  box-shadow: 4px 6px 0 #10092b;
  letter-spacing: 0;
  text-transform: none;
}
.regalo .marca {
  /* En pantallas altas la marca se queda con parte del espacio que sobra. */
  height: min(180px, 42vw, 20dvh);
  border-bottom: 3px solid #10092b;
  border-radius: 10px 10px 0 0;
  background: var(--print);
}
.regalo .marca img {
  width: 100%;
  height: 100%;
  padding: 4px;
  box-sizing: border-box;
  object-fit: contain;
  filter: drop-shadow(2px 4px 0 #12052b66);
}
.regalo .demo {
  max-height: 15dvh;
  overflow: hidden;
  border-bottom: 3px solid #10092b;
}
.regalo .demo .mini { width: 136%; margin-left: -18%; border-radius: 0; }
.regalo .ad small {
  display: grid;
  place-items: center;
  min-height: calc(74 * var(--g));
  margin: 0;
  padding: calc(6 * var(--g)) 6px 0;
  color: var(--ink);
  font: max(16px, calc(21 * var(--g)))/1.12 Anton, sans-serif;
  text-wrap: balance;
}
.regalo .ad i:not(.mini i) { font-style: normal; }
.regalo .ad > i {
  display: none;
  position: absolute;
  top: -12px;
  right: -7px;
  padding: 3px 11px;
  background: #ffe748;
  border: 3px solid var(--ink);
  font: calc(27 * var(--g))/1.2 Anton, sans-serif;
  transform: rotate(7deg);
}
.regalo .ad[aria-pressed="true"] {
  background: var(--paper);
  box-shadow: 0 0 0 4px #ffe748, 5px 9px 0 3px #f23865;
  transform: rotate(-1.5deg) scale(1.02);
}
.regalo .ad[aria-pressed="true"] > i { display: block; }
.regalo.elegido .ad[aria-pressed="false"] { opacity: 0.6; transform: scale(0.93); }
.regalo .logro {
  margin: auto 0 0;
  color: var(--sun);
  font: 700 15px/1.2 "Barlow Condensed", sans-serif;
  text-shadow: 0 1px 3px #000;
}
.regalo .logro + .pie { margin-top: 0; }
.regalo .pie {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 12px;
  width: min(100%, 460px, 60dvh);
  margin-top: auto;
}
.regalo .pie button { margin: 0; }
@media (max-height: 680px) {
  section.regalo { gap: 5px; }
  section.regalo h1 { font-size: 7dvh; }
  .regalo .marca { height: 17dvh; }
  .regalo .demo { max-height: 12dvh; }
  .regalo .ad small { font-size: 16px; }
}
.regalo .pie .gold {
  flex: 1 0 100%;
  min-height: 50px;
  border: 3px solid var(--ink);
  box-shadow: 4px 4px 0 var(--chili);
}
.regalo .pie .no {
  flex: 1 0 auto;
  width: auto;
  min-height: 44px;
  white-space: nowrap;
  background: none;
  border: 0;
  box-shadow: none;
  color: #fff4d5;
  font: 700 16px "Barlow Condensed", sans-serif;
  text-decoration: underline;
  text-underline-offset: 4px;
  text-shadow: 0 1px 3px #000;
}
/* La trama de cada marca. */
[data-ad="dinamita"] { --print: repeating-conic-gradient(#ffbd13 0 11deg, #ff5719 11deg 22deg); }
[data-ad="pegatodo"] {
  --print: radial-gradient(ellipse at 14% 12%, #e7ff47 0 13%, transparent 14%),
    radial-gradient(ellipse at 86% 95%, #c6fc27 0 21%, transparent 22%),
    repeating-radial-gradient(ellipse at 40% 50%, #ff52ad 0 12%, #ff86bc 13% 24%);
}
[data-ad="refresco"] {
  --print: radial-gradient(circle at 60% 20%, #fff9 1px, transparent 2px 4px, #85faff 5px, transparent 6px) 0 0 / 41px 52px,
    radial-gradient(circle, #9ffbff 1px, transparent 3px) 0 0 / 18px 24px,
    linear-gradient(135deg, #161ac8, #00bafa 55%, #1135ac);
}
[data-ad="rayos"] {
  --print: linear-gradient(#16ff7c55 1px, transparent 1px) 0 0 / 16px 16px,
    linear-gradient(90deg, #16ff7c55 1px, transparent 1px) 0 0 / 16px 16px,
    radial-gradient(#087c40, #001316);
}
[data-ad="rebobin"] {
  --print: repeating-linear-gradient(0deg, #11022666 0 2px, transparent 2px 5px),
    linear-gradient(154deg, #371070 36%, #ef42c6 36% 43%, #ff9068 43% 49%, #42eeff 49% 55%, #75179a 55%);
}
@media (prefers-reduced-motion: no-preference) {
  .regalo h1 { animation: regalo-golpe 0.38s 0.1s cubic-bezier(0.2, 1.5, 0.4, 1) backwards; }
  .regalo .placa { animation: regalo-golpe 0.3s 0.4s backwards; }
  .regalo .cabeza { animation: regalo-sube 0.4s 0.95s cubic-bezier(0.3, 1.3, 0.5, 1) backwards; }
  .regalo :is(.cortesia, .pide, .porque) { animation: regalo-sale 0.3s 1.2s backwards; }
  .regalo .ad { animation: regalo-cae 0.55s 1.35s cubic-bezier(0.3, 1.4, 0.5, 1) backwards; }
  .regalo .ad + .ad { animation-delay: 1.5s; }
  .regalo :is(.pie, .logro) { animation: regalo-sale 0.3s 2s backwards; }
  .regalo .ad[aria-pressed="true"] > i { animation: regalo-golpe 0.25s backwards; }
}
@keyframes regalo-golpe { from { opacity: 0; transform: scale(2.4) rotate(8deg); } }
@keyframes regalo-sube { from { transform: translateY(28vh) scale(1.2); } }
@keyframes regalo-cae { from { transform: translateY(-100vh) rotate(-14deg); } }
@keyframes regalo-sale { from { opacity: 0; visibility: hidden; } }
`;
