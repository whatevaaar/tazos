import { marcas, cerradura, svg } from "./arte.js";

// Cada folio muestra solo las marcas ya obtenidas. La quinta, la
// cerradura, pertenece a la primera ceremonia de admisión.
export function sealed(page, log, first = false) {
  if (!log.length) return page;
  const signs = log.map(({ enc }) => svg(marcas[enc], "rubrica"));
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
@keyframes club-cierre {
  from {
    transform: perspective(850px) rotateY(-89deg);
  }
  60% {
    transform: perspective(850px) rotateY(0);
  }
  to {
    transform: perspective(850px) rotateY(0);
    opacity: 0;
  }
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
    animation: club-cierre 0.48s 0.81s both;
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
`;
