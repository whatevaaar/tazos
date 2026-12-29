// Estilos de la entrada a un programa (entrada.js): lo que rodea a la
// tarjeta de la regla (src/ui/regla.js) y la franja que pasa sobre la mesa. El vestuario de cada
// cortinilla está en src/ui/cortinilla.css.
export const css = `
section.cortinilla h1:has(~ .corta), section.envivo h1:has(~ .corta) { margin-block: 2vh 1.5vh; }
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
