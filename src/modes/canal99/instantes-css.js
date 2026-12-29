// Estilos del instante en que actúa un comercial (instantes.js). Con
// movimiento reducido aparece quieto y se va.
export const css = `
#fx {
  position: absolute;
  inset: 0;
  z-index: 4;
  overflow: hidden;
  pointer-events: none;
}
#fx[hidden] { display: none; }
#fx .golpe {
  position: absolute;
  left: var(--x, 50%);
  top: var(--y, 63%);
  width: 0;
  height: 0;
}
#fx i {
  position: absolute;
  display: block;
  left: -31vw;
  top: -31vw;
  width: 62vw;
  height: 62vw;
}
#fx :is(svg, img) { display: block; width: 100%; height: 100%; object-fit: contain; overflow: visible; }
/* La palabra va arriba del golpe: abajo está lo que volteó. */
#fx b {
  position: absolute;
  left: var(--dx, 0px);
  bottom: 13vw;
  translate: -50% 0;
  rotate: -6deg;
  color: #ffe748;
  font: clamp(40px, 14vw, 66px)/1 Anton, sans-serif;
  text-transform: uppercase;
  white-space: nowrap;
  text-shadow: 3px 4px 0 #e2262b, 5px 8px 0 var(--ink), 0 0 6px var(--ink);
}
#fx.chicle i { left: -19vw; top: -16vw; width: 38vw; height: 38vw; }
#fx.chicle b { color: #ffb3da; text-shadow: 3px 4px 0 #a3126a, 5px 8px 0 var(--ink), 0 0 6px var(--ink); }
#fx.vhs { background: repeating-linear-gradient(#0000 0 3px, #0005 3px 5px); }
#fx:is(.vhs, .rayo) i { left: -16vw; top: -9vw; width: 32vw; height: 32vw; }
#fx:is(.vhs, .rayo) b { bottom: 9vw; font-size: clamp(30px, 10vw, 46px); }
#fx.vhs b { color: #f4f4f4; text-shadow: -3px 0 #ff2a6d, 3px 0 #05d9e8, 0 4px 0 var(--ink); }
#fx.vhs b::before { content: "◀◀ "; }
#fx.rayo b { color: #ffe748; text-shadow: 3px 4px 0 #1135ac, 5px 7px 0 var(--ink), 0 0 6px var(--ink); }
@media (prefers-reduced-motion: no-preference) {
  #fx i { animation: fx-truena 0.62s cubic-bezier(0.2, 1.2, 0.4, 1) both; }
  #fx b { animation: fx-palabra 1s ease-out both; }
  #fx.chicle i { animation: fx-jala 1s ease-in-out both; transform-origin: 50% 85%; }
  #fx.vhs { animation: fx-cinta 1s steps(8) both; }
  #fx.vhs i { animation: fx-rebobina 1s linear both; }
  #fx.rayo i { animation: fx-sube 1s cubic-bezier(0.2, 1.4, 0.4, 1) both; }
}
@keyframes fx-truena {
  0% { opacity: 0; transform: scale(0.15) rotate(-25deg); }
  25% { opacity: 1; transform: scale(1.08); }
  55% { opacity: 0.9; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.35) rotate(8deg); }
}
@keyframes fx-palabra {
  0% { opacity: 0; transform: scale(0.3); }
  16% { opacity: 1; transform: scale(1.2); }
  28%, 72% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-7vw); }
}
@keyframes fx-jala {
  0% { opacity: 0; transform: scale(0.8, 0.3); }
  12% { opacity: 0.95; transform: scale(0.8, 1.5); }
  38% { opacity: 0.95; transform: scale(0.85, 1.35); }
  52% { opacity: 0.95; transform: scale(1.3, 0.55); }
  66%, 78% { opacity: 0.8; transform: scale(1.1, 0.65); }
  100% { opacity: 0; transform: scale(1.1, 0.6); }
}
@keyframes fx-cinta {
  0%, 50% { transform: translateX(-5px); }
  25%, 75% { transform: translateX(5px); }
  85% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: none; }
}
@keyframes fx-rebobina {
  0% { opacity: 0; transform: translateX(40vw); }
  15% { opacity: 1; transform: translateX(8vw) skewX(12deg); }
  80% { opacity: 1; transform: translateX(-8vw) skewX(12deg); }
  100% { opacity: 0; transform: translateX(-40vw); }
}
@keyframes fx-sube {
  0% { opacity: 0; transform: translateY(20vw) scale(0.4) rotate(-20deg); }
  25% { opacity: 1; transform: scale(1.1) rotate(8deg); }
  75% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-8vw); }
}
`;
