// Estilos de la mano que enseña a lanzar (src/ui/ayuda.js). La figura quieta
// es la de base y también la de movimiento reducido: se entiende sola. El
// movimiento, abajo, solo cambia transform y opacity.
//
// --x, --y: el centro de tu chapa; --dedo: dónde se posa el dedo; --sube:
// cuánto sube y --lado, cuánto se va de lado; --largo y --giro, su flecha;
// --ciclo: lo que dura; --r: el radio de tu chapa; --tx, --ty: dónde pega;
// --salto y --baja: hacia dónde cae la volteada.
import { addStyles } from "../ui-css.js";

const css = `
#mano,
.ensayo .figura {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
#mano { z-index: 1; }
#mano[hidden] { display: none; }
#mano i,
.ensayo i {
  position: absolute;
  left: 0;
  top: 0;
  font-style: normal;
}
/* Una chapa dibujada: la cara y, debajo, su grueso. */
:is(#mano, .ensayo) :is(.lanzada, .vuelta, .pieza, .torre, .mia) {
  width: calc(2 * var(--r));
  height: calc(2 * var(--r));
  margin: calc(-1 * var(--r)) 0 0 calc(-1 * var(--r));
}
:is(#mano, .ensayo) :is(.cara, .cuerpo, .reves) {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: #1f8f86 center / cover;
}
:is(#mano, .ensayo) .cuerpo { transform: translateY(9px); }
/* La flecha del recorrido del dedo. */
.estela {
  width: 46px;
  height: var(--largo);
  margin-left: -23px;
  transform: translate(var(--x), calc(var(--dedo) - var(--largo))) rotate(var(--giro));
  transform-origin: 50% 100%;
}
.estela::before,
.estela::after {
  content: "";
  position: absolute;
  inset: 0;
  clip-path: polygon(50% 0, 100% 34px, 70% 34px, 58% 100%, 42% 100%, 30% 34px, 0 34px);
  background: var(--ink);
}
.estela::after {
  inset: 6px 7px 3px;
  background: linear-gradient(var(--sun) 40%, #ffd34d66);
}
.aro {
  width: calc(2.3 * var(--r));
  height: calc(1.5 * var(--r));
  margin: calc(-0.75 * var(--r)) 0 0 calc(-1.15 * var(--r));
  box-sizing: border-box;
  border: 5px solid var(--sun);
  border-radius: 50%;
  box-shadow: 0 0 0 3px var(--ink), inset 0 0 0 3px var(--ink);
  transform: translate(var(--tx), var(--ty));
}
.lanzada { opacity: 0; transform: translate(var(--x), var(--y)); }
/* Lo que se quiere: una chapa que salta y queda volteada. */
.vuelta {
  transform: translate(calc(var(--tx) + 2 * var(--salto)), calc(var(--ty) + var(--baja))) rotateX(180deg) scale(0.8);
}
.vuelta .cara { opacity: 0; }
:is(#mano, .ensayo) .reves {
  display: grid;
  place-items: center;
  background: var(--sun);
  color: var(--ink);
  font: calc(1.2 * var(--r)) / 1 "Barlow Condensed", sans-serif;
  font-weight: 800;
  transform: rotateX(180deg);
}
.mano {
  position: absolute;
  left: -25px;
  top: -7px;
  width: 63px;
  overflow: visible;
  fill: var(--paper);
  stroke: var(--ink);
  stroke-width: 3.5;
  stroke-linejoin: round;
  filter: drop-shadow(3px 4px 0 #0006);
}
/* Quieta: el dedo donde empieza y la flecha, libre, hacia arriba. */
.tiro .mano { transform: translate(var(--x), var(--dedo)); }
/* El dedo tocando la pantalla. */
.halo {
  width: 54px;
  height: 54px;
  margin: -27px 0 0 -27px;
  box-sizing: border-box;
  border: 4px solid var(--sun);
  border-radius: 50%;
  background: #ffd34d55;
  transform: translate(var(--x), var(--dedo));
}

/* El canto: un recuadro sobre tu chapa, con el medidor de al lado. */
.lupa {
  --w: calc(5 * var(--r));
  --h: calc(3.5 * var(--r));
  width: var(--w);
  height: var(--h);
  margin: calc(-0.42 * var(--h)) 0 0 calc(-0.5 * var(--w));
  box-sizing: border-box;
  border: 3px solid var(--ink);
  border-radius: 12px;
  background: var(--paper);
  box-shadow: 4px 4px 0 var(--chili);
  transform: translate(var(--x), var(--y));
}
:is(#mano, .ensayo) .pieza { left: 41%; top: 40%; transform: scaleY(0.34); }
:is(#mano, .ensayo) .pieza .cuerpo { transform: translateY(26px); }
.medidor {
  left: 80% !important;
  top: 14% !important;
  width: 10px;
  height: 68%;
  box-sizing: border-box;
  border: 3px solid var(--ink);
  border-radius: 6px;
  background: linear-gradient(#fff 37%, #2f9e6e 37% 71%, #fff 71%);
}
.punto {
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -7px;
  box-sizing: border-box;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: var(--sun);
  transform: translateY(calc(0.54 * 0.68 * var(--h)));
}
#mano :is(.mal, .bien),
.ensayo :is(.mal, .bien) {
  left: 8px;
  top: 6px;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: #2f9e6e;
  color: #fff;
  font: 800 22px/1 "Barlow Condensed", sans-serif;
}
#mano .mal,
.ensayo .mal { background: var(--chili-text); opacity: 0; }
/* Un poco a la derecha: que se vea la chapa. */
.canto {
  --cx: calc(var(--x) - 0.1 * var(--r));
  --alto: calc(var(--y) - 0.2 * var(--r));
  --bajo: calc(var(--y) + 0.58 * var(--r));
}
.canto .mano { transform: translate(var(--cx), var(--bajo)); }
.canto .halo { transform: translate(var(--cx), var(--bajo)); }

/* La mesita de Ajustes. */
.ensayo {
  position: relative;
  width: 280px;
  height: 300px;
  margin: 1vh auto;
  border: 3px solid var(--ink);
  border-radius: 14px;
  background: radial-gradient(circle, #0003 1.3px, transparent 1.8px) 0 0 / 8px 8px, #6f6a5f;
  box-shadow: 4px 4px 0 var(--chili);
}
.ensayo .torre { transform: translate(var(--tx), calc(var(--ty) + 9px)); }
.ensayo .torre + .torre { transform: translate(var(--tx), calc(var(--ty) - 6px)); }
.ensayo .mia { transform: translate(var(--x), var(--y)); }
section small.ensena { display: block; font-size: 19px; line-height: 1.2; }
section small.ensena + small.ensena { margin-top: 8px; }
.ensayo.canto { height: 220px; }
/* La llamada en la pausa. */
.regla button.ensena {
  display: block;
  width: 100%;
  margin: 10px 0 2px;
  border: 2px solid var(--ink);
  background: #0000;
  color: var(--ink);
  font: 800 16px "Barlow Condensed", sans-serif;
}

@media (prefers-reduced-motion: no-preference) {
  .tiro > * { animation: var(--ciclo) linear infinite both; }
  .tiro .mano { animation-name: ay-mano-tira; }
  .tiro .halo { animation-name: ay-halo-tira; }
  .tiro .estela { animation-name: ay-estela; }
  .tiro .lanzada { animation-name: ay-lanzada; }
  .tiro .aro { animation-name: ay-aro; }
  .tiro .vuelta { animation-name: ay-vuelta; }
  .vuelta > i { animation: var(--ciclo) step-end infinite both; }
  .vuelta .cara { animation-name: ay-anverso; }
  .vuelta .reves { animation-name: ay-reverso; }
  .canto > *, .canto .lupa > *, .canto .punto { animation: 6s linear infinite both; }
  .canto .lupa { animation: none; }
  .canto .mano { animation-name: ay-mano-canto; }
  .canto .halo { animation-name: ay-halo-canto; }
  .canto .pieza { animation-name: ay-pieza; }
  .canto .medidor { animation: none; }
  .canto .punto { animation-name: ay-punto; }
  .canto .mal { animation-name: ay-mal; }
  .canto .bien { animation-name: ay-bien; }
}
/* Llega, aprieta, sube de golpe y se despega todavía en movimiento. Es un tiro
   de fuerza media, que es la que voltea: test/ayuda.test.js lo mide. */
@keyframes ay-mano-tira {
  0% { opacity: 0; transform: translate(calc(var(--x) + 44px), calc(var(--dedo) + 50px)) rotate(8deg); }
  10% { opacity: 1; }
  16% { transform: translate(var(--x), var(--dedo)) scale(1.1); }
  20%, 34% { transform: translate(var(--x), var(--dedo)) scale(0.94); animation-timing-function: cubic-bezier(0.4, 0, 0.8, 0.8); }
  42% { opacity: 1; transform: translate(calc(var(--x) + var(--lado)), calc(var(--dedo) - var(--sube))) scale(0.94); }
  49% { opacity: 1; transform: translate(calc(var(--x) + 1.3 * var(--lado) + 8px), calc(var(--dedo) - 1.3 * var(--sube))) scale(1.14) rotate(9deg); }
  62%, 100% { opacity: 0; transform: translate(calc(var(--x) + 1.35 * var(--lado) + 26px), calc(var(--dedo) - 1.35 * var(--sube))) scale(1.14) rotate(14deg); }
}
@keyframes ay-halo-tira {
  0%, 17% { opacity: 0; transform: translate(var(--x), var(--dedo)) scale(1.7); }
  21%, 34% { opacity: 1; transform: translate(var(--x), var(--dedo)); animation-timing-function: cubic-bezier(0.4, 0, 0.8, 0.8); }
  42% { opacity: 1; transform: translate(calc(var(--x) + var(--lado)), calc(var(--dedo) - var(--sube))); }
  50%, 100% { opacity: 0; transform: translate(calc(var(--x) + var(--lado)), calc(var(--dedo) - var(--sube))) scale(2); }
}
@keyframes ay-estela {
  0%, 34% { opacity: 0; transform: translate(var(--x), calc(var(--dedo) - var(--largo))) rotate(var(--giro)) scaleY(0.05); }
  35% { opacity: 1; }
  42%, 74% { opacity: 1; transform: translate(var(--x), calc(var(--dedo) - var(--largo))) rotate(var(--giro)); }
  84%, 100% { opacity: 0; transform: translate(var(--x), calc(var(--dedo) - var(--largo))) rotate(var(--giro)); }
}
@keyframes ay-lanzada {
  0%, 41% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1, 0.6); }
  42% { opacity: 1; transform: translate(var(--x), var(--y)) scale(1, 0.6); }
  52% { transform: translate(calc((var(--x) + var(--tx)) / 2), calc((var(--y) + var(--ty)) / 2 - 24px)) scale(1.2, 0.6); }
  61% { opacity: 1; transform: translate(var(--tx), var(--ty)) scale(0.95, 0.4); }
  64%, 100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.95, 0.4); }
}
@keyframes ay-aro {
  0%, 59% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.5); }
  61% { opacity: 1; }
  74%, 100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(1.7); }
}
@keyframes ay-anverso {
  0% { opacity: 1; }
  72%, 100% { opacity: 0; }
}
@keyframes ay-reverso {
  0% { opacity: 0; }
  72%, 100% { opacity: 1; }
}
@keyframes ay-vuelta {
  0%, 60% { opacity: 0; transform: translate(var(--tx), var(--ty)) rotateX(0) scale(0.8); }
  62% { opacity: 1; }
  72% { transform: translate(calc(var(--tx) + var(--salto)), calc(var(--ty) - 1.4 * var(--r))) rotateX(90deg) scale(1.1); }
  82%, 94% { opacity: 1; transform: translate(calc(var(--tx) + 2 * var(--salto)), calc(var(--ty) + var(--baja))) rotateX(180deg) scale(0.8); }
  100% { opacity: 0; transform: translate(calc(var(--tx) + 2 * var(--salto)), calc(var(--ty) + var(--baja))) rotateX(180deg) scale(0.8); }
}
/* Dos agarres: arriba queda plana (mal), abajo entra de canto (bien) y sale. */
@keyframes ay-mano-canto {
  0% { opacity: 0; transform: translate(calc(var(--cx) + 40px), calc(var(--alto) + 50px)); }
  6% { opacity: 1; }
  10% { transform: translate(var(--cx), var(--alto)) scale(1.1); }
  12%, 34% { transform: translate(var(--cx), var(--alto)) scale(0.94); }
  38% { transform: translate(calc(var(--cx) + 26px), calc(var(--alto) + 30px)) scale(1.12); }
  46% { transform: translate(var(--cx), var(--bajo)) scale(1.1); }
  48%, 80% { opacity: 1; transform: translate(var(--cx), var(--bajo)) scale(0.94); animation-timing-function: cubic-bezier(0.4, 0, 0.8, 0.8); }
  86% { opacity: 1; transform: translate(var(--cx), calc(var(--bajo) - 3 * var(--r))) scale(1); }
  90%, 100% { opacity: 0; transform: translate(var(--cx), calc(var(--bajo) - 3.6 * var(--r))) scale(1.1); }
}
@keyframes ay-halo-canto {
  0%, 10% { opacity: 0; transform: translate(var(--cx), var(--alto)) scale(1.7); }
  12%, 34% { opacity: 1; transform: translate(var(--cx), var(--alto)); }
  36%, 45% { opacity: 0; transform: translate(var(--cx), var(--alto)) scale(1.7); }
  45.1% { opacity: 0; transform: translate(var(--cx), var(--bajo)) scale(1.7); }
  48%, 80% { opacity: 1; transform: translate(var(--cx), var(--bajo)); }
  84%, 100% { opacity: 0; transform: translate(var(--cx), calc(var(--bajo) - 2 * var(--r))) scale(1.7); }
}
@keyframes ay-pieza {
  0%, 46% { opacity: 1; transform: scaleY(0.86); }
  52%, 80% { opacity: 1; transform: scaleY(0.34); animation-timing-function: cubic-bezier(0.4, 0, 0.8, 0.8); }
  86% { opacity: 0; transform: translateY(calc(-3 * var(--r))) scaleY(0.34); }
  86.1%, 93% { opacity: 0; transform: scaleY(0.86); }
  100% { opacity: 1; transform: scaleY(0.86); }
}
@keyframes ay-punto {
  0%, 46% { transform: translateY(0); }
  52%, 88% { transform: translateY(calc(0.54 * 0.68 * var(--h))); }
  96%, 100% { transform: translateY(0); }
}
@keyframes ay-mal {
  0%, 15% { opacity: 0; transform: scale(0.3); }
  18% { opacity: 1; transform: scale(1.25); }
  21%, 40% { opacity: 1; transform: none; }
  44%, 100% { opacity: 0; transform: none; }
}
@keyframes ay-bien {
  0%, 54% { opacity: 0; transform: scale(0.3); }
  57% { opacity: 1; transform: scale(1.25); }
  60%, 86% { opacity: 1; transform: none; }
  92%, 100% { opacity: 0; transform: none; }
}
`;

if (globalThis.document) addStyles(globalThis.document, css, "ayuda");
export { css };
