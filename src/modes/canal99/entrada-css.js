// Estilos de la entrada a un programa (entrada.js): la tarjeta corta de la
// cortinilla y la franja que pasa sobre la mesa. El vestuario de cada
// cortinilla sigue en index.html.
export const css = `
section.cortinilla h1:has(~ .corta), section.envivo h1:has(~ .corta) { margin-block: 2vh 1.5vh; }
.regla.corta {
  position: relative;
  max-width: 360px;
  padding: 8px 8px 12px;
}
.corta [hidden] { display: none; }
.corta .duda {
  position: absolute;
  z-index: 1;
  right: -8px;
  top: -16px;
  width: 44px;
  min-height: 44px;
  height: 44px;
  margin: 0;
  padding: 0;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 2px 2px 0 var(--ink);
  font: 21px/1 Anton, sans-serif;
}
.corta .duda[aria-expanded="true"] { background: var(--sun); }
.corta .frase {
  display: block;
  margin: 10px 4px 0 !important;
  font: clamp(21px, 6.4vw, 27px)/1.12 Anton, sans-serif;
  text-wrap: balance;
}
.corta .meta {
  display: block;
  margin-top: 9px !important;
  padding-top: 7px;
  border-top: 2px dashed #16130f55;
  font-size: 17px;
  font-weight: 800;
}
.corta .completa { padding: 14px 8px 4px; }
.corta .completa small { display: block; font-size: 17px; line-height: 1.3; }
.corta .completa small:last-child { margin-top: 10px !important; }
/* Leyendo la regla completa, la chapa le deja su lugar. */
section.leyendo :is(.lenti, .foco, .quote) { display: none; }
.trio { display: flex; justify-content: center; gap: 12px; padding: 14px 0 4px; }
.trio i {
  width: 27%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: center / cover;
  box-shadow: 0 0 0 3px var(--ink), 0 6px 0 2px #6b2fb0;
}
@media (max-height: 640px) {
  section:has(.corta) .lenti { width: 17vh; margin-block: 0.6vh; }
  section.cortinilla h1:has(~ .corta), section.envivo h1:has(~ .corta) { font-size: 40px; }
  section:has(.corta) .quote { margin-block: 4px; }
  .corta:has(.meta) .mini { width: 84%; margin: auto; }
  .regla.corta { margin-block: 14px 6px; }
  .corta .completa small { font-size: 16px; }
}
#franja {
  --fondo: #1b2c6b;
  --letra: #ffd34d;
  position: absolute;
  z-index: 3;
  left: -3%;
  right: -3%;
  top: 37%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 8%;
  border-block: 4px solid var(--letra);
  background: linear-gradient(90deg, #0006, #0000 40% 60%, #0006), var(--fondo);
  color: #fff;
  text-align: left;
  pointer-events: none;
  transform: rotate(-3deg);
}
#franja[hidden] { display: none; }
#franja i {
  flex: none;
  width: clamp(76px, 26vw, 112px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: center / cover;
  box-shadow: 0 0 0 3px var(--ink), 4px 5px 0 var(--ink);
}
#franja b {
  display: block;
  color: var(--letra);
  font: clamp(30px, 10vw, 46px)/1.05 Anton, sans-serif;
  text-shadow: 3px 3px 0 var(--ink);
  text-transform: uppercase;
}
#franja small {
  display: block;
  margin-top: 4px;
  font: italic 700 18px/1.15 "Barlow Condensed", sans-serif;
  text-shadow: 0 1px 2px #000;
}
#franja[data-ep="pancho"] { --fondo: #a31217; --letra: #ffd400; }
#franja[data-ep="mugre"] { --fondo: #2f6b22; --letra: #ffb3da; }
#franja[data-ep="chicas"] { --fondo: #6a2aa8; --letra: #ffd0f0; }
#franja[data-ep="mandibula"] { --fondo: #0d4f73; --letra: #e9eef2; }
#franja[data-ep="rocco"] { --fondo: #4d1272; --letra: #9be02a; }
#franja[data-ep="profesor"] { --fondo: #12406b; --letra: #ffffff; }
#franja[data-ep="gallo"] { --fondo: #9a3500; --letra: #ffe748; }
/* Una chica se presenta donde sale «¡Último tiro!»: bajo la torre. */
#flash.chica { top: 59%; box-shadow: 5px 5px 0 #ff8fc8; }
@media (prefers-reduced-motion: no-preference) {
  #franja {
    animation:
      franja-entra 0.28s ease-out,
      franja-sale 0.28s 1.72s ease-in forwards;
  }
}
@keyframes franja-entra { from { transform: translateX(-105%) rotate(-3deg); } }
@keyframes franja-sale { to { transform: translateX(105%) rotate(-3deg); } }
`;
