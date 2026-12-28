// El CSS del Club (ADR 0005 §3.7, M9: `mode.css`, una cadena que
// src/present/stage.js agrega al final del body). Las pantallas del Club
// llevan la clase `expediente` en el panel (view.js TONE): papelería de
// oficina de los noventa (docs/estetica/club.md). Marfil, tinta, borgoña,
// el rojo del sello y la insignia amarilla; titulares condensados (Anton),
// folios monoespaciados y texto normal en Barlow Condensed. El papel y la
// carpeta son WebP del paquete del Club: hub.js los pone como
// --club-marfil y --club-carpeta al entrar.
//
// El sello se lee sin color: palabra completa, mayúsculas, doble borde y
// tinta oscura sobre marfil (contraste alto también en gris).
export const css = `
section.expediente {
  --c-marfil: #f5e7ca;
  --c-tinta: #191722;
  --c-borgona: #641c38;
  --c-sello: #b82426;
  --c-insignia: #ffd21a;
  --c-gris: #4a4452;
  background: var(--club-marfil, none) center / 256px repeat, var(--c-marfil);
  color: var(--c-tinta);
  text-align: left;
}
section.expediente h1 {
  margin: 6px 0 10px;
  transform: none;
  color: var(--c-tinta);
  text-shadow: none;
  font: clamp(30px, 5.4vh, 46px) / 1 Anton, sans-serif;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  border-bottom: 3px solid var(--c-borgona);
  padding-bottom: 6px;
}
/* Las <b> del juego son titulares amarillos inclinados; en el papel, tinta. */
:where(section.expediente) b {
  color: var(--c-tinta);
  transform: none;
  text-shadow: none;
  -webkit-text-stroke: 0;
  font: 700 16px/1.2 "Barlow Condensed", sans-serif;
}
section.expediente small {
  color: var(--c-gris);
  margin: 6px 0;
}
section.expediente button {
  background: #fffaf0;
  color: var(--c-tinta);
  border: 2px solid var(--c-tinta);
  box-shadow: 3px 3px 0 var(--c-tinta);
  font: 800 16px "Barlow Condensed", sans-serif;
  letter-spacing: 0.5px;
}
section.expediente button.gold {
  background: var(--c-insignia);
  color: var(--c-tinta);
  box-shadow: 3px 3px 0 var(--c-borgona);
}
section.expediente .actions {
  background: linear-gradient(#f5e7ca00, var(--c-marfil) 30%);
}
section.expediente .token {
  color: var(--c-tinta);
}
section.expediente .token em {
  color: var(--c-borgona);
}
section.expediente .haul small {
  color: var(--c-borgona);
  font-weight: 700;
}
section.expediente .haul .face {
  width: min(15vw, 8vh);
}
section.expediente .haul .token {
  width: 24%;
}
section.expediente .folio,
section.expediente .kicker {
  font: 600 13px/1.3 ui-monospace, "Courier New", monospace;
  letter-spacing: 1px;
  color: var(--c-borgona);
  text-transform: uppercase;
}
section.expediente .retrato {
  display: block;
  aspect-ratio: 4 / 5;
  background: #e9d9b6 center top / cover no-repeat;
  border: 2px solid var(--c-tinta);
  box-shadow: 4px 4px 0 #19172233;
}
section.expediente .regla {
  max-width: none;
  background: #fffaf0;
  border: 2px solid var(--c-tinta);
  box-shadow: 4px 4px 0 var(--c-borgona);
}
section.expediente .regla b {
  color: var(--c-borgona);
}
section.expediente .quote {
  font-style: italic;
  color: var(--c-tinta);
}

/* El expediente: portada, pestañas, ficha, tazos y credencial. */
.expediente-hub .portada {
  display: grid;
  grid-template-columns: 52px 1fr;
  align-items: center;
  column-gap: 12px;
  padding: 12px 14px;
  background: var(--club-carpeta, none) center / 256px repeat, #c9a56a;
  border: 2px solid var(--c-tinta);
  box-shadow: 4px 4px 0 #19172255;
}
.expediente-hub .portada .cerradura {
  grid-row: span 2;
  width: 52px;
  height: 52px;
}
.expediente-hub .portada b {
  font: 22px/1.05 Anton, sans-serif;
  text-transform: uppercase;
}
.expediente-hub .portada .folio {
  margin: 2px 0 0;
  color: var(--c-tinta);
}
.expediente-hub .antes {
  margin: 8px 0 0;
}
.pestanas {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  margin: 14px 0 0;
}
section.expediente .pestanas button {
  min-height: 70px;
  margin: 0;
  padding: 4px 2px 6px;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 2px;
  border-radius: 8px 8px 0 0;
  border-bottom-width: 0;
  box-shadow: none;
  font-size: 12px;
  line-height: 1.1;
  text-align: center;
}
section.expediente .pestanas .marca {
  width: 26px;
  height: 26px;
  font: 20px/26px Anton, sans-serif;
  font-style: normal;
}
section.expediente .pestanas b {
  font: 600 11px ui-monospace, "Courier New", monospace;
}
section.expediente .pestanas .abierta {
  background: #fffaf0;
  border-top: 4px solid var(--c-borgona);
}
section.expediente .pestanas .done {
  background: #e6edd9;
}
section.expediente .pestanas .hidden {
  background: repeating-linear-gradient(
    -45deg,
    #d9c9a6,
    #d9c9a6 6px,
    #cdbb95 6px,
    #cdbb95 12px
  );
  color: var(--c-gris);
  opacity: 1;
}
.expediente-hub .ficha {
  display: grid;
  grid-template-columns: 38% 1fr;
  gap: 12px;
  padding: 12px;
  background: #fffaf0;
  border: 2px solid var(--c-tinta);
}
.expediente-hub .ficha b {
  display: block;
  font: 24px/1.05 Anton, sans-serif;
  text-transform: uppercase;
}
.expediente-hub .ficha .estado {
  margin-top: 0;
  font: 600 12px ui-monospace, "Courier New", monospace;
  color: var(--c-borgona);
  text-transform: uppercase;
}
.expediente-hub .ficha small {
  color: var(--c-tinta);
}
.expediente-hub .disponibles {
  margin: 12px 0 0;
}
.credencial {
  position: relative;
  margin: 14px 0 6px;
  padding: 12px 14px 12px 40px;
  border: 2px dashed var(--c-gris);
  border-radius: 10px;
}
.credencial .perforacion {
  position: absolute;
  left: 12px;
  top: 50%;
  width: 14px;
  height: 14px;
  margin-top: -7px;
  border-radius: 50%;
  border: 2px solid var(--c-gris);
  background: var(--c-marfil);
}
.credencial b {
  font: 18px Anton, sans-serif;
  text-transform: uppercase;
}
.credencial small {
  margin: 2px 0 0;
}
.credencial.socio {
  display: grid;
  grid-template-columns: 34px 1fr;
  column-gap: 10px;
  align-items: center;
  padding-left: 14px;
  border: 2px solid var(--c-tinta);
  background: #fffaf0;
}
.credencial.socio .cerradura {
  grid-row: span 2;
  width: 34px;
  height: 34px;
}

/* La hoja del intento (runSheet): folio, reglas, filas, próximo, sello. */
section.expediente .hoja {
  position: relative;
  padding: 14px 14px 10px;
  background: #fffaf0;
  border: 2px solid var(--c-tinta);
  box-shadow: 4px 4px 0 #19172233;
}
.hoja .folio {
  position: absolute;
  top: 6px;
  right: 10px;
  margin: 0;
}
.hoja .reglas {
  margin: 14px 0 6px;
  padding: 8px 10px;
  border-left: 4px solid var(--c-borgona);
  background: #f5e7ca;
}
.hoja .reglas b {
  font: 17px Anton, sans-serif;
  text-transform: uppercase;
  color: var(--c-borgona);
}
.hoja .reglas ol {
  margin: 6px 0 0;
  padding-left: 20px;
  font: 500 15px/1.35 "Barlow Condensed", sans-serif;
}
.hoja .reglas li + li {
  margin-top: 4px;
}
.hoja dl.filas {
  margin: 18px 0 4px;
  font: 600 16px/1.3 "Barlow Condensed", sans-serif;
}
.hoja dl.filas div {
  display: flex;
  gap: 8px;
  padding: 5px 0;
  border-bottom: 1px dotted var(--c-gris);
}
.hoja dl.filas dt {
  flex: 1;
  color: var(--c-gris);
}
.hoja dl.filas dd {
  margin: 0;
  text-align: right;
  font-family: ui-monospace, "Courier New", monospace;
  font-size: 15px;
}
.hoja .proximo {
  display: grid;
  grid-template-columns: 30% 1fr;
  column-gap: 12px;
  align-items: start;
  margin: 12px 0 0;
}
.hoja .proximo i {
  grid-row: span 2;
  aspect-ratio: 4 / 5;
  background: #e9d9b6 center top / cover no-repeat;
  border: 2px solid var(--c-tinta);
}
.hoja .proximo b {
  font: 22px/1.05 Anton, sans-serif;
  text-transform: uppercase;
}
.hoja .proximo small {
  margin: 4px 0 0;
  color: var(--c-tinta);
}
.hoja .credencial-socio {
  margin: 12px 0 0;
  padding: 10px 12px;
  border: 2px solid var(--c-tinta);
  border-radius: 10px;
  background: var(--c-marfil);
}
.hoja .credencial-socio b {
  font: 20px Anton, sans-serif;
  text-transform: uppercase;
}
.hoja .credencial-socio small {
  margin: 2px 0 0;
  color: var(--c-tinta);
}
.hoja .sello {
  display: block;
  width: max-content;
  margin: 16px auto 8px;
  padding: 4px 16px;
  color: var(--c-sello);
  border: 5px double var(--c-sello);
  border-radius: 6px;
  font: clamp(34px, 6vh, 48px) / 1 Anton, sans-serif;
  letter-spacing: 3px;
  text-transform: uppercase;
  transform: rotate(-8deg);
  mix-blend-mode: multiply;
}
.hoja.sellada dl.filas {
  margin-top: 26px;
}

/* La hoja de cada prueba (introScreen). */
section.expediente > .retrato {
  width: min(46vw, 24vh);
  margin: 4px auto 6px;
}
section.expediente .haul.mine .face,
section.expediente .haul.theirs .face {
  width: min(12vw, 6.5vh);
}

/* Elegir un tazo del saldo (rewardReveal con pick). */
section.expediente button.premio {
  display: inline-block;
  width: 31%;
  margin: 1%;
  padding: 6px 2px;
  vertical-align: top;
  box-shadow: 2px 2px 0 var(--c-tinta);
}
section.expediente button.premio .hero-win {
  margin: 0;
}
section.expediente button.premio .front {
  width: 100%;
  margin-bottom: 4px;
  box-shadow: 0 0 0 2px var(--c-tinta);
  animation: none;
}
section.expediente button.premio b {
  font: 700 13px/1.1 "Barlow Condensed", sans-serif;
}
section.expediente button.premio small {
  margin: 0;
  font-size: 12px;
}
section.expediente .hero-win .front {
  box-shadow:
    0 0 0 3px var(--c-tinta),
    0 0 0 7px var(--c-insignia);
}
section.expediente .hero-win b {
  font-family: Anton, sans-serif;
  text-transform: uppercase;
  text-align: center;
}
section.expediente .hero-win small {
  text-align: center;
}

/* La puerta del Club: un papel en blanco mientras llega su paquete. */
#sintoniza[data-modo="club"] {
  background: #f5e7ca;
}
#sintoniza[data-modo="club"] span {
  color: #191722;
  font-family: ui-monospace, "Courier New", monospace;
}

@media (max-height: 670px) {
  section.expediente:has(.expediente-hub) h1 {
    position:absolute; clip-path:inset(50%); height:1px; width:1px;
  }
  .expediente-hub .ficha {padding:6px;grid-template-columns:30% 1fr}
  .expediente-hub .ficha b {font-size:20px}
  .expediente-hub .credencial.vacia {padding-block:5px;margin:6px 0}
  .expediente-hub .disponibles {margin-top:4px}
  .expediente-hub .portada {padding-block:6px}
}
/* Hoja corta y paño de intercambio. */
section.expediente .carpeta .hoja:has(.pieza) {min-height:min(60dvh,610px)}
section.expediente .carpeta .hoja .proximo:has(button) {flex-direction:row;gap:14px;margin-block:12px}
section.expediente .carpeta .hoja .proximo button {flex:none;width:min(45%,17dvh);margin:2px}
section.expediente .carpeta .hoja .proximo small {text-align:left}
section.expediente .carpeta .hoja button.pieza:not(:only-child) {width:min(23%,9dvh);margin:2px -1%}
section.expediente .carpeta .hoja .saldo>div {display:flex;flex-wrap:wrap;justify-content:center;gap:0}
section.expediente:has(.canje),section.expediente:has(.seleccion-club) {
 background:radial-gradient(ellipse at 38% 20%,#29604bbe,#112a28ec 65%,#0b141a),var(--club-carpeta) center/270px;
 padding:max(18px,4dvh) 6% max(14px, env(safe-area-inset-bottom));
}
section.expediente:has(.canje,.seleccion-club) h1 {color:#ffe0a0;border-bottom:1px dashed #ddad6d99;text-align:center;text-shadow:2px 3px #110f1b}
section.expediente:has(.canje,.seleccion-club)>small {color:#fff0cf;text-align:center;font:600 17px/1.2 "Barlow Condensed",sans-serif}
section.expediente .canje {display:flex;align-items:center;justify-content:center;padding:3dvh 0;isolation:isolate}
.canje i {width:min(23%,12dvh);aspect-ratio:1;border-radius:50%;background-size:cover;margin-inline:-3%;transform:rotate(9deg);box-shadow:0 3px #150c1d,2px 6px 9px #090912ac}
.canje i:nth-child(odd){transform:rotate(-12deg) translateY(-6%)}
section.expediente:has(.canje)>button {margin:6px auto;min-height:45px}
section.expediente:has(.canje)>button.oferta-club {
 display:flex;align-items:center;justify-content:space-between;
 text-align:left;font:clamp(16px,4.7vw,21px) Anton,sans-serif;
 padding:9px 16px;min-height:clamp(52px,8dvh,80px);
 background:var(--club-marfil) center/270px,#ffedcd;
 border:0;border-radius:2px;transform:rotate(-1deg);
 box-shadow:1px 4px 6px #0b1012bb,inset 0 0 11px #75331452;
}
section.expediente:has(.canje)>button.oferta-club:nth-child(odd){transform:rotate(1deg)}
section.expediente button.oferta-club::after {content:attr(data-precio);border-left:2px dashed #92583780;padding-left:12px;font:800 17px "Barlow Condensed",sans-serif;color:#7b2438}
section.expediente:has(.canje)>button.small {color:#f8e9c6;background:none;border:none;box-shadow:none;text-decoration:underline}
section.expediente:has(.seleccion-club) .actions {background:linear-gradient(transparent,#102322 33%);z-index:4}
section.expediente:has(.seleccion-club) button.premio {background:var(--club-marfil) center/230px;border-radius:2px;box-shadow:2px 4px 6px #050d10a1}
`;
