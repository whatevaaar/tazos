// Estilos de la ficha única del Club (ficha.js). La tarjeta de la regla es la
// misma de Canal 99 (.corta, entrada-css.js), en papel.
export const css = `
section.expediente:has(.duelo) { --g: min(100vw / 390, 100dvh / 740); padding: max(calc(14 * var(--g)), env(safe-area-inset-top)) 5% max(10px, env(safe-area-inset-bottom)); }
section.expediente:has(.duelo) h1 { margin: 0 0 calc(6 * var(--g)); font-size: calc(35 * var(--g)); }
section.expediente:has(.duelo) .kicker { margin: 0 0 calc(6 * var(--g)); font-size: clamp(12px, 3.8vw, 15px); white-space: nowrap; }
section.expediente:has(.duelo) > .retrato { float: left; width: calc(112 * var(--g)); margin: 0 14px calc(10 * var(--g)) 0; }
section.expediente:has(.duelo) > .quote {
  display: grid;
  align-content: center;
  min-height: calc(140 * var(--g));
  margin: 0;
  font-size: calc(21 * var(--g));
}
section.expediente:has(.duelo) .regla.corta { clear: both; max-width: 400px; margin: 0 auto calc(10 * var(--g)); }
section.expediente .corta small { color: var(--c-tinta) !important; text-align: center; }
section.expediente:has(.duelo) .corta .mini { width: min(100%, calc(290 * var(--g))); margin: auto; }
section.expediente:has(.duelo) .corta .frase { font-size: calc(24 * var(--g)); }
.duelo {
  display: grid;
  grid-template-columns: 4fr 3fr;
  gap: 8px;
}
section.expediente .lado > b {
  display: block;
  margin-bottom: 5px;
  text-align: center;
  font: 800 17px/1.1 "Barlow Condensed", sans-serif;
}
section.expediente .tuyas > b { color: #7a4b00; }
section.expediente .suyas > b { color: #a3161a; }
.lado > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: flex-start;
  gap: 3px 1px;
}
section.expediente .duelo .pieza {
  --c: clamp(40px, 11.6vw, 52px);
  position: relative;
  box-sizing: border-box;
  flex: none;
  width: var(--c);
  height: var(--c);
  min-height: 0;
  margin: 0;
  padding: 3px;
  border: 0;
  border-radius: 50%;
  background: #ffb52e;
  box-shadow: 0 3px 0 #a86f00;
}
section.expediente .duelo .suyas .pieza { background: #d92b2b; box-shadow: 0 3px 0 #7e1010; }
.duelo .pieza .face { display: block; width: 100%; margin: 0; }
/* Fuera de la apuesta: baja de la fila, gris y sin canto. */
section.expediente .duelo .pieza[aria-pressed="false"] {
  background: #8d877c;
  box-shadow: none;
  transform: translateY(7px) scale(0.84);
}
.duelo .pieza[aria-pressed="false"] .face { filter: grayscale(1); opacity: 0.55; }
section.expediente .pista { display: block; margin: 9px 0 0; text-align: center; font: 700 16px/1.2 "Barlow Condensed", sans-serif; color: var(--c-tinta); }
section.expediente .riesgo { display: block; margin: 7px 0 0; text-align: center; font: 800 16px/1.2 "Barlow Condensed", sans-serif; color: #a3161a; }
section.expediente:has(.duelo) .actions { flex-flow: row wrap; gap: 8px; }
section.expediente:has(.duelo) .actions button { flex: 1 1 0; min-width: 0; min-height: 44px; margin: 0; }
section.expediente:has(.duelo) .actions .gold { flex: 1 0 100%; min-height: 50px; font: 20px Anton, sans-serif; background: #8f1f2d; color: #fff4e0; }
section.expediente:has(.duelo) .actions .gold:disabled { opacity: 1; background: #a87f84; box-shadow: none; }
/* Pantallas bajas: el retrato se encoge y la regla va de lado, para que tus
   chapas y el botón queden a la vista sin deslizar. */
@media (max-height: 700px) {
  section.expediente:has(.duelo) h1 { font-size: 30px; padding-bottom: 3px; }
  section.expediente:has(.duelo) > .retrato { width: 52px; margin-bottom: 8px; }
  section.expediente:has(.duelo) > .quote { min-height: 65px; font-size: 17px; }
  section.expediente:has(.duelo) .regla.corta { margin-bottom: 8px; padding: 7px 8px; }
  section.expediente:has(.duelo) .corta .vista:not([hidden]) {
    display: grid;
    grid-template-columns: 47% 1fr;
    align-items: center;
    gap: 0 8px;
  }
  section.expediente:has(.duelo) .corta .mini { width: 100%; }
  section.expediente:has(.duelo) .corta .frase { margin: 6px 0 0 !important; font-size: 20px; }
  section.expediente:has(.duelo) .corta .meta { grid-column: 1 / -1; font-size: 15px; margin-top: 6px !important; padding-top: 4px; }
  section.expediente .pista, section.expediente .riesgo { margin-top: 5px; font-size: 15px; }
  section.expediente .lado > b { margin-bottom: 2px; }
  section.expediente:has(.duelo) .actions { padding-top: 7px; gap: 5px; }
  section.expediente:has(.duelo) .actions .gold { min-height: 46px; }
}
/* Las miniaturas del Club. */
.mini .ambar .cara { box-shadow: 0 0 0 1.5px var(--ink), 0 calc(var(--r) * 0.2) 0 0 #ffb52e, 0 calc(var(--r) * 0.2) 0 1.5px var(--ink); }
.mini .roja .cara { box-shadow: 0 0 0 1.5px var(--ink), 0 calc(var(--r) * 0.2) 0 0 #d92b2b, 0 calc(var(--r) * 0.2) 0 1.5px var(--ink); }
.mini .oro .cara { box-shadow: 0 0 0 3px #ffd21a, 0 0 12px 5px #ffd21acc, 0 calc(var(--r) * 0.22) 0 2px #a86f00; }
.mini .holo .cara::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(from 20deg, #f0f8, #0ff8, #ff08, #f0f8, #0ff8, #ff08, #f0f8);
  mix-blend-mode: screen;
}
.mini .examina { border: 3px solid #fffaf0; background: var(--club-examinador-coleccionista) center top / cover; box-shadow: 2px 3px 5px #0008; }
.mini .nota b { font-size: 8cqw; color: #fff !important; }
.mini .cuenta b { font-size: 24cqw; color: #fff !important; }
.mini .hueco { border-radius: 50%; background: radial-gradient(#000 55%, #23262e); box-shadow: 0 0 0 3px #10131f; }
.mini .disco { border-radius: 50%; background: radial-gradient(#4b475e, #322e42); box-shadow: 0 0 0 2px #fe3717; }
.mini[data-mini="coleccionista"] { background: radial-gradient(#17616a, #08292c); }
.mini[data-mini="fortuna"] { background: radial-gradient(#1c8a90, #0a4148); }
.mini[data-mini="quebranto"] { background: #b3ab98; }
.mini[data-mini="cero"] { background: #08070c; }
`;
