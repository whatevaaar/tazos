import { marcas, cerradura, svg } from "./arte.js";

// Cada folio muestra solo las marcas ya obtenidas. La quinta, la
// cerradura, pertenece a la primera ceremonia de admisión.
export function sealed(page, log, first = false, folio = null) {
  if (!log.length && folio === null) return page;
  const signs = log.map(({ enc }) => svg(marcas[enc], "rubrica"));
  if (folio !== null) {
    const offset = (Number(folio) % 7) * 33;
    while (signs.length < 4) signs.push("<i></i>");
    if (log.length === 3 && log.every((e) => e.winner === 0))
      signs.push(svg(cerradura, "quinta"));
    return {
      ...page,
      body:
        '<div class="carpeta" style="--desfase:' +
        offset +
        'px"><div class="visados" aria-hidden="true">' +
        signs.join("") +
        "</div>" +
        page.body +
        "</div>",
    };
  }
  if (first) signs.push(svg(cerradura, "insignia"));
  return {
    ...page,
    body:
      '<div aria-hidden="true" class="visados' +
      (first ? " iniciacion" : "") +
      '">' +
      signs.join("") +
      "</div>" +
      page.body,
  };
}

export const ritual = `
.expediente .visados {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 3vw;
  margin: 8px 0;
  color: #641c38;
}
.visados svg {
  width: clamp(30px, 10vw, 50px);
  height: auto;
  aspect-ratio: 1;
  transform: rotate(-7deg);
  mix-blend-mode: multiply;
}
.visados .insignia {
  padding: 4px;
  background: #f7c45c;
  border: 3px double #3e1520;
  border-radius: 50%;
}
.expediente .visados:not(.iniciacion) ~ .hoja.sellada .credencial-socio,
.expediente .visados:not(.iniciacion) ~ .hoja.sellada .credencial-socio *,
.expediente .visados:not(.iniciacion) ~ .hoja.sellada .credencial-socio::before,
.expediente .visados:not(.iniciacion) ~ .hoja.sellada .credencial-socio::after {
  animation: none;
}
.expediente .hoja.sellada .sello {
  font-size: clamp(26px, 8.6vw, 44px);
  max-width: 100%;
}
.expediente .hoja.sellada:has(.credencial-socio) .sello {
  color: #17614b;
  border-color: currentColor;
}
.expediente .hoja.sellada:not(:has(.credencial-socio))::before {
  content: "";
  display: block;
  width: 56px;
  aspect-ratio: 1;
  margin: 0 auto;
  border: 4px double #5c253c;
  border-radius: 50%;
  background: var(--club-puerta) center / 260%;
  box-shadow: 0 5px #281426;
  opacity: 0;
  height: 0;
  border-width: 0;
}
@keyframes club-tinta {
  0% {
    transform: scale(1.9) rotate(-19deg);
    opacity: 0;
  }
  74% {
    transform: scale(0.92) rotate(-7deg);
    opacity: 1;
  }
  100% {
    transform: rotate(-7deg);
  }
}
@keyframes club-retiro {
  0%,
  30% {
    opacity: 1;
    transform: none;
  }
  100% {
    opacity: 0;
    transform: translateY(-100px) rotate(100deg);
  }
}

@keyframes club-apertura {
  from {transform:perspective(850px) rotateY(0);opacity:1}
  85% {opacity:1}
  to {transform:perspective(850px) rotateY(-120deg);opacity:0}
}
@keyframes club-deposito {
 from {transform:translateY(-60px) rotate(4deg);opacity:0}
 to {transform:none;opacity:1}
}
@keyframes club-mango {
 0% {opacity:0;transform:translateY(-110px) scale(1.5)}
 25% {opacity:1;transform:none}
 45% {opacity:1;transform:none}
 100% {opacity:0;transform:translateY(-90px) rotate(8deg)}
}
@keyframes club-entra {
  from {
    transform: translateX(30px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .visados.iniciacion svg,
  .visados .rubrica:last-child {
    animation: club-tinta 0.24s both;
  }
  .visados.iniciacion svg:nth-child(2) {
    animation-delay: 0.12s;
  }
  .visados.iniciacion svg:nth-child(3) {
    animation-delay: 0.24s;
  }
  .visados.iniciacion svg:nth-child(4) {
    animation-delay: 0.36s;
  }
  .visados.iniciacion svg:nth-child(5) {
    animation-delay: 0.48s;
  }
  .expediente .hoja .sello {
    animation: club-tinta 0.25s 0.42s both;
  }
  .expediente .iniciacion ~ .hoja .sello {
    animation-delay: 0.76s;
  }
  .expediente .hoja.sellada:not(:has(.credencial-socio))::before {
    position: absolute;
    left: calc(50% - 28px);
    height: 56px;
    border-width: 4px;
    animation: club-retiro 0.42s both;
  }
  .expediente .hoja.sellada:not(:has(.credencial-socio))::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    transform-origin: left;
    background:
      var(--club-carpeta) center / 256px,
      #965e42;
    border-left: 9px double #59293e;
    z-index:5;backface-visibility:hidden;animation: club-apertura .6s .35s both;
  }
  .expediente .hoja.sellada {
    position: relative;
  }
  .expediente .hoja .saldo .token {
    animation: club-entra 0.34s ease-out both;
  }
  .expediente:has(.lenti.eclipse.big) {
    background: radial-gradient(ellipse, #784163, #1b1128 65%);
    color: #f4dbaa;
  }
  .expediente:has(.lenti.eclipse.big) h1,
  .expediente:has(.lenti.eclipse.big) small {
    color: #f4dbaa;
  }
}
/* Luz de escritorio, carpeta y hoja suelta. */
section.expediente:has(.carpeta, .trato, .hoja .sello[aria-label="REPROBADO"]) {
  background: radial-gradient(ellipse at 36% 26%, #aa744630,#190f1bbd 66%,#100e18 100%),
    var(--club-carpeta) center/340px, #513731;
  padding: max(16px,4vh) 6% max(12px,env(safe-area-inset-bottom));
}
section.expediente:has(.carpeta, .trato, .hoja .sello[aria-label="REPROBADO"]) > h1 {
  position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%);
}
.expediente .carpeta {position:relative; isolation:isolate; margin:0 auto 2vh}
.expediente .carpeta::before {
  content:""; position:absolute; inset:-6px -5px -6px -8px;
  background:var(--club-carpeta) center/260px,#ab7345;
  border-radius:5px; transform:rotate(-1.6deg);
  box-shadow:5px 9px 14px #090412aa; z-index:-1;
}
section.expediente .carpeta .hoja,
section.expediente .hoja:has(.sello[aria-label="REPROBADO"]) {
  background:
    linear-gradient(174deg,transparent 49%,#81472117 49.9%,#fff9 50%,transparent 51%),
    radial-gradient(ellipse at 30% 24%,#fff5cc30,transparent 36%,#74371738 95%),
    var(--club-marfil) var(--desfase,0px) 0/230px,#ead6af;
  border:0;
  box-shadow:inset 0 0 18px #8e501f42,2px 3px 4px #24121a66,4px 5px #cdb98f;
}
.expediente .carpeta .hoja {
  display:flex;flex-direction:column;justify-content:space-between;
  min-height:min(72dvh,780px);padding:42px 5% 12px;
}
.expediente .carpeta .visados {
  position:absolute;z-index:1;top:10px;left:5%;gap:4px;margin:0;
}
.carpeta .visados > * {
  width:clamp(22px,7vw,34px);aspect-ratio:1;
  border:1px dashed #5e37368a;border-radius:50%;
}
.carpeta .visados svg {border:0}
.carpeta .hoja .folio {top:15px;right:5%;font-size:12px}
.carpeta .hoja dl.filas {margin:2px 0}
.carpeta .hoja .reglas {margin:0;background:#ffeec163;padding:4px 8px}
.carpeta .hoja .reglas li + li {margin-top:0}
.carpeta .hoja .filas dd {font-size:clamp(12px,3.7vw,15px)}
.carpeta .hoja .filas div {align-items:center}
.carpeta .hoja .proximo {
  display:flex;flex-direction:column;align-items:center;gap:8px;
  margin:6px auto 0;width:100%;
}
section.expediente .proximo button {
  position:relative;width:clamp(135px,min(51vw,24dvh),235px);
  padding:7px 7px 5px;margin:3px auto;
  border:none;border-radius:1px;background:#fff9e8;
  transform:rotate(-4deg);box-shadow:1px 2px 2px #24151ccc,4px 7px 8px #24151c55;
}
.proximo button::after {
  content:"";position:absolute;top:-11px;left:9%;width:10px;height:35px;
  border:2px solid #68645d;border-radius:8px;
  box-shadow:inset 1px 1px #fff,1px 1px #fff,2px 2px 2px #24151c77;
  transform:rotate(13deg);
}
.proximo button i {display:block;width:100%;border:0}
.proximo button b {display:block;font-size:clamp(16px,4.6vw,22px);margin:6px 0 1px}
.proximo button span {font:600 11px monospace;color:#682038}
.carpeta .hoja .proximo small {text-align:center;max-width:32ch;font:600 16px/1.18 "Barlow Condensed",sans-serif}
.carpeta .saldo small {margin:8px 0 0;border-top:1px dotted #5e3736;padding-top:5px}
section.expediente .carpeta button.pieza {
  background:none;box-shadow:none;border:none;padding:0;
  width:min(31%,11vh);margin:4px -2% 0;position:relative;
}
section.expediente .carpeta button.pieza:only-child {width:min(42%,15dvh,125px)}
section.expediente .pieza .token {display:block;width:100%;font-size:0}
section.expediente .pieza .face {
  width:100%;display:block;transform:rotate(7deg);margin:0;
  box-shadow:1px 2px #392832,2px 4px 3px #231521aa,5px 8px 9px #391f263d;
}
section.expediente .pieza:nth-child(even) .face {transform:rotate(-10deg)}
section.expediente .pieza .face.k2 {box-shadow:1px 2px #aaa,2px 4px #32323b,4px 8px 6px #20122388}
section.expediente .pieza[aria-pressed="true"] {z-index:3}
section.expediente .pieza[aria-pressed="true"] .token {
  position:absolute;bottom:0;left:50%;transform:translateX(-50%);
  background:#fff4d7;padding:7px;font:600 14px/1.1 "Barlow Condensed",sans-serif;
  width:min(40vw,160px);box-shadow:0 6px 16px #20122399;
}
section.expediente .pieza[aria-pressed="true"] .face {margin:0 auto 10px}
section.expediente .hoja:has(.reglas) .proximo button {width:clamp(122px,18dvh,175px)}
section.expediente .hoja:has(.reglas) button.pieza:only-child {width:min(39%,12dvh,114px)}
@media (max-height:720px) {
  .carpeta .hoja .proximo {flex-direction:row;gap:14px}
  .carpeta .hoja .proximo button {flex:none;width:46%}
  .carpeta .hoja .proximo small {text-align:left;font-size:15px}
  .carpeta .hoja .proximo button b {font-size:15px}
  .hoja.sellada dl.filas dd {font-size:12px;max-width:63%}
}
.expediente .hoja:has(.sello[aria-label="REPROBADO"]) {
  min-height:57dvh;display:flex;flex-direction:column;justify-content:center;
  margin:7vh auto 4vh;
}
.expediente .hoja.sellada .sello[aria-label="REPROBADO"] {
  color:#9c171c;font-size:clamp(30px,10.5vw,52px);letter-spacing:1px;padding:6px 9px;
  margin:5vh auto;mix-blend-mode:normal;box-shadow:inset 0 0 2px currentColor;
  text-shadow:1px 0 #6f161850,-1px 1px #a8282455;
}

.expediente .hoja.sellada:has(.sello[aria-label="REPROBADO"])::before{display:none}
@media(prefers-reduced-motion:no-preference){
 .expediente .hoja.sellada:has(.sello[aria-label="REPROBADO"]){animation:club-deposito .35s both}
 .expediente .hoja.sellada .prensa{position:relative;isolation:isolate;width:fit-content;margin:auto}
 .expediente .hoja.sellada .prensa::before{
 content:"";position:absolute;inset:calc(5vh - 9px) -7px;z-index:1;background:radial-gradient(circle,#ac6136 2%,#59211e 15%,#35141a 19%,transparent 20%),linear-gradient(#956146,#482023);border-radius:9px;box-shadow:0 6px #27161e,0 12px 18px #2f0b16aa;animation:club-mango .7s 1.3s both}
}
@keyframes club-golpe {
  0% {opacity:0;transform:rotate(-8deg)}
  16% {opacity:1;transform:translateY(3px) scale(.97) rotate(-8deg)}
  26%,100% {opacity:1;transform:rotate(-8deg)}
}
@keyframes club-hoja {
  from {transform:translate(24px,-12px) rotate(4deg)}
  to {transform:none}
}
@keyframes club-caida {
  0% {transform:translateY(-20px) scale(1.13);opacity:0}
  62% {transform:translateY(2px);opacity:1}
  80% {transform:translateY(-3px)}
  to {transform:none}
}
@media (prefers-reduced-motion:no-preference) {
  .expediente .carpeta {animation:club-hoja .34s ease-out both}
  .expediente .hoja .saldo .pieza .token {animation:none}
  .expediente .carpeta .pieza {animation:club-caida .38s .25s backwards}
  .expediente .hoja.sellada .sello[aria-label="REPROBADO"] {
    animation:club-golpe .48s 1.5s both;
  }
}
`;
