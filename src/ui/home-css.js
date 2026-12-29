// Estilos de las tarjetas de campaña del inicio y de los grupos de «A jugar»
// (src/ui/home.js). La forma es una para todas: mismo tamaño, misma
// jerarquía. Lo que cambia es la identidad, y la pone cada modo en su CSS
// sobre la clase de su tarjeta (`cls`) con estas variables:
//
//   --id-fondo    el fondo            --id-acento  el título
//   --id-texto    el estado           --id-sombra  la sombra impresa
//
// Van al final del body, después de los de index.html, como ui-css.js.
export const css = `
.campanas {
  display: grid;
  grid-auto-rows: 1fr;
  gap: 9px;
  margin: 6px 0 9px;
  flex-shrink: 0;
}
section .campana {
  display: grid;
  grid-template-columns: 54px 1fr auto;
  align-items: center;
  gap: 12px;
  min-height: 74px;
  margin: 0;
  padding: 6px 12px 6px 10px;
  text-align: left;
}
section :is(.campana, .modo) {
  color: var(--id-texto, var(--ink));
  background: var(--id-fondo, #fff4d5);
  border: 3px solid var(--ink);
  border-radius: 10px;
  box-shadow: 4px 4px 0 var(--id-sombra, var(--ink));
}
section :is(.campana, .modo):active {
  transform: translate(3px, 3px);
  box-shadow: 1px 1px 0 var(--ink);
}
:is(.campana, .modo, .dock button, .hero):focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}
/* El hueco del arte mide lo mismo con o sin él: nada salta cuando llega. */
.campana .arte {
  position: relative;
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
}
.campana .arte .face {
  width: 54px;
  margin: 0;
}
.campana strong {
  display: block;
  color: var(--id-acento, inherit);
  font: 800 14px/1.2 "Barlow Condensed", sans-serif;
  text-transform: uppercase;
}
.campana small {
  margin: 1px 0 0;
  color: inherit;
  font: 700 17px/1.15 "Barlow Condensed", sans-serif;
  letter-spacing: 0;
  text-wrap: balance;
}
.campana > i {
  color: var(--id-acento, inherit);
  font: normal 28px/1 Arial, sans-serif;
}
/* El logo trae su propio arco, tinta y sombra: nada de los titulares. */
:is(h1, header b, .packet b):has(> .logo) {
  transform: none;
  text-shadow: none;
  -webkit-text-stroke: 0;
  line-height: 0;
}
.logo {
  display: inline-block;
  overflow: visible;
}
section:has(> .dock) h1:has(> .logo) {
  margin: 0 auto;
}
h1 .logo {
  width: min(66vw, 31vh);
}
/* Calentar y dos tarjetas: el logo también cede. */
section.novato:has(.campana + .campana) h1 .logo {
  width: min(56vw, 22vh);
}
.packet .logo {
  width: min(51vw, 28vh);
}
header .logo {
  width: clamp(84px, 14vh, 118px);
}

/* Primer arranque: Calentar lleva la mano; las campañas y el sobre esperan,
   apagados pero legibles. */
section.novato .campana {
  filter: saturate(0.5) brightness(0.82);
  box-shadow: none;
}

/* «A jugar»: un título por grupo y cada renglón con lo que significa. */
section:has(> .modos) h1 {
  margin: 2vh auto 3vh;
  font-size: min(9vh, 19vw);
}
.modos h2 {
  margin: 1.8vh 2px 5px;
  color: var(--sun);
  font: 800 15px/1.1 "Barlow Condensed", sans-serif;
  letter-spacing: 1px;
  text-align: left;
  text-transform: uppercase;
}
section .modo {
  display: block;
  min-height: 66px;
  margin: 0 0 9px;
  padding: 4px 8px;
}
.modo span {
  display: block;
  color: var(--id-acento, inherit);
  font: 18px/1.25 Anton, sans-serif;
}
.modo small {
  margin: 0;
  color: inherit;
  font: 600 14px/1.2 "Barlow Condensed", sans-serif;
  letter-spacing: 0;
}

@media (max-height: 700px) {
  .campanas {
    gap: 7px;
    margin: 4px 0 6px;
  }
  section .campana {
    grid-template-columns: 46px 1fr auto;
    gap: 10px;
    min-height: 64px;
    padding: 3px 10px 3px 8px;
  }
  .campana .arte,
  .campana .arte .face {
    width: 46px;
    height: 46px;
  }
  .campana strong {
    font-size: 13px;
  }
  .campana small {
    font-size: 16px;
  }
  /* Dos campañas: el lanzador cede el alto que hace falta. */
  section:has(.campana + .campana) .hero .face {
    width: 13vh;
  }
  section.novato:has(.campana + .campana) .hero .face {
    width: 8vh;
  }
  section.novato:has(.campana + .campana) h1 {
    margin: 0 auto;
  }
  section:has(> .modos) h1 {
    margin: 0 auto 4px;
    font-size: 36px;
  }
  .modos h2 {
    margin: 7px 2px 3px;
    font-size: 14px;
  }
  section .modo {
    min-height: 51px;
    margin-bottom: 7px;
    padding: 1px 6px;
  }
  .modo span {
    font-size: 16px;
  }
  .modo small {
    font-size: 13px;
  }
}
`;

// Se agrega una sola vez, al final del body (en Node no hay document).
export function addStyles(doc) {
  const s = doc.createElement("style");
  s.id = "inicio";
  s.textContent = css;
  doc.body.append(s);
  return s;
}
if (globalThis.document) addStyles(globalThis.document);
