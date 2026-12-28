export const ambiente = `
.expediente .trato {margin:4dvh auto 3dvh}
.expediente .trato .hoja{
 display:grid;justify-items:center;gap:2dvh;padding:5dvh 6% 3dvh;
 background:var(--club-marfil) center/230px,#ead6af;
 box-shadow:3px 6px 10px #180a0b99;transform:rotate(-1deg)
}
.expediente .trato .proximo{display:flex;flex-direction:column;text-align:center;gap:10px}
.expediente .trato .proximo small{max-width:25ch;font:600 18px/1.2 "Barlow Condensed",sans-serif}
.expediente .trato .hoja > .objeto{padding:0;position:relative;overflow:hidden;touch-action:none;border-radius:2px;
 content:"";width:min(48vw,26dvh);aspect-ratio:1.65;
 border:3px double #93795b;transform:rotate(5deg);box-shadow:2px 6px 6px #35150066;
 background:radial-gradient(circle at 50% 56%,#7f2020 7%,#ad4b36 8% 10%,transparent 11%),
 linear-gradient(30deg,#24232b 49%,#87694d 50%,transparent 51%) left top/50% 100% no-repeat,
 linear-gradient(-30deg,#24232b 49%,#87694d 50%,transparent 51%) right top/50% 100% no-repeat,#17151b
}
.expediente .custodia .hoja > .objeto{
 background:repeating-radial-gradient(circle,#aa803f 0 3%,#212629 4% 9%,#8c8272 10% 11%,#383e40 12% 18%,#27282b 19% 100%);
 border:8px ridge #646165
}
.expediente .archivo .hoja > .objeto{background-size:cover;filter:grayscale(1);background:repeating-linear-gradient(#19161c 0 8px,#dbc497 8px 16px);border:8px solid #362926}

.expediente .archivo .hoja > .objeto {background-size:cover;background-position:center 28%;aspect-ratio:1.1;width:min(32vw,19dvh)}
.trato .objeto::after{content:"";position:absolute;inset:0;pointer-events:none}
.sobre .objeto::after{top:35%;height:5px;background:#dcb289;border-block:1px dashed #433229;width:var(--corte,0%)}
.expediente .trato .saldo .token{position:relative;z-index:2}
.expediente .trato .objeto+small{font:600 16px "Barlow Condensed",sans-serif;color:#622522}
section.expediente:has(.carpeta) button.gold{position:relative;z-index:3;background:#8f2630;color:#ffefd6;border:4px double #ffdd9c;transform:rotate(-1deg);box-shadow:0 4px #4c1929}
main:has(.motivo-mesa.c-fortuna) #piles{--ficha:var(--club-examinador-fortuna)}
main:has(.motivo-mesa.c-quebranto) #piles{--ficha:var(--club-examinador-quebranto)}
main:has(.motivo-mesa.c-coleccionista) #piles{--ficha:var(--club-examinador-coleccionista)}
main:has(.motivo-mesa.c-cero) #piles{--ficha:var(--club-examinador-cero)}
main:has(.motivo-mesa:is(.c-coleccionista,.c-fortuna,.c-quebranto,.c-cero):not([data-outro])) #piles::before{content:"";position:fixed;inset:auto auto 77% 4%;pointer-events:none;width:min(12vw,7dvh);aspect-ratio:4/5;background:var(--ficha) center/cover;border:3px solid #f2dbad;box-shadow:1px 3px 6px #140614a6;transform:rotate(-8deg)}
#stack.apuesta{touch-action:none;min-height:62px;min-width:62px;max-width:84px;aspect-ratio:1;border:5px double #70340f;border-radius:50%;background:radial-gradient(circle at 38% 25%,#fff6ae,#efac34 63%,#925123);color:#48200b;box-shadow:0 4px #70340f,0 7px 8px #0007;white-space:normal;font:16px/1 Anton,sans-serif}
#stack.apuesta.arriesga{color:#fff5cf;background:#8f2630;border-color:#fdcf62}
@media(prefers-reduced-motion:no-preference){
 #stack.apuesta.arriesga{animation:club-moneda .46s ease-out}
 section.expediente:has(.carpeta) button.gold:active{transform:scale(.94)}
}
@keyframes club-moneda{from{transform:translateY(-30px) rotateY(540deg)}to{transform:none}
}
.expediente .conocida .retrato{filter:sepia(.9) contrast(1.3);transform:rotate(-6deg)}
.expediente .visados .quinta{opacity:.38;transform:rotate(30deg)}
.expediente .hoja .foto-baja{
 width:min(14dvh,31vw);aspect-ratio:1;margin:0 auto 1.5dvh;
 background:center/cover;border:5px solid #f5ebcf;box-shadow:1px 3px 4px #35231e66;
 transform:rotate(6deg);filter:grayscale(1) sepia(.4)
}

/* Al entrar desde Jugar, sin interceptar el expediente. */
section.expediente.ingreso::before,
section.expediente.ingreso::after {
  content: "";
  position: fixed;
  top: 0;
  bottom: 0;
  width: min(50vw, 305px, 36dvh);
  z-index: 20;
  background:
    var(--club-puerta) left center / 200% 100% no-repeat,
    #211625;
  pointer-events: none;
  transform-origin: left;
  animation: club-abrir 0.94s cubic-bezier(0.65, 0, 0.24, 1) both;
}
section.expediente.ingreso::before {
  right: 50%;
}
section.expediente.ingreso::after {
  left: 50%;
  background-position: right;
  transform-origin: right;
  --giro: -97deg;
}
@keyframes club-abrir {
  0%,
  22% {
    transform: perspective(840px) rotateY(0);
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: perspective(840px) rotateY(var(--giro, 97deg));
    opacity: 0;
  }
}
main:has(.motivo-mesa:is(.c-coleccionista, .c-fortuna, .c-quebranto, .c-cero))
  section.pausa {
  background:
    linear-gradient(#1b101efe, #210f19dd),
    var(--club-carpeta) center / 280px;
}
main:has(.motivo-mesa:is(.c-coleccionista, .c-fortuna, .c-quebranto, .c-cero))
  section.pausa
  h1 {
  color: #f7deb0;
  text-shadow: none;
  transform: none;
  -webkit-text-stroke: 0;
  font:
    400 clamp(29px, 5vh, 48px)/1.2 Anton,
    sans-serif;
  text-transform: uppercase;
  letter-spacing: 0.13em;
}
main:has(.motivo-mesa:is(.c-coleccionista, .c-fortuna, .c-quebranto, .c-cero))
  section.pausa
  .regla {
  background:
    var(--club-marfil) center/256px,
    #f6e9cb;
  border: 4px double #9d7343;
  border-radius: 3px;
  box-shadow: 0 9px 18px #0006;
}
.motivo-mesa .suceso {
  position: absolute;
  display: grid;
  place-items: center;
  top: calc(26% + var(--b, 0px) * 0.52);
  left: calc(50% + var(--b, 0px));
  margin: calc(-30px - var(--b, 0px));
  width: 60px;
  height: 60px;
  border-radius: 50%;
  border: 4px double #472425;
  background: radial-gradient(
    ellipse at 32% 20%,
    #fff4b2,
    #e6ac40 65%,
    #834324
  );
  font:
    19px Anton,
    sans-serif;
  color: #401a25;
  box-shadow:
    0 4px #734420,
    0 8px 9px #0006;
  animation: club-volado 0.84s ease-out forwards;
}
@keyframes club-volado {
  from {
    transform: translateY(25px) rotateX(0);
    opacity: 0;
  }
  35% {
    transform: translateY(-42px) rotateX(540deg);
    opacity: 1;
  }
  60%,
  83% {
    transform: translateY(0) rotateX(1080deg);
    opacity: 1;
  }
  to {
    transform: rotateX(1080deg);
    opacity: 0;
  }
}
.motivo-mesa .quiebre {
  background: var(--club-carpeta) center/cover;
  border: 5px double #edd498;
  animation: club-confisca 0.67s ease-in forwards;
}
@keyframes club-confisca {
  from {
    transform: rotate(0);
  }
  to {
    transform: translate(10vw, -32vh) rotate(600deg) scale(0.32);
    opacity: 0;
  }
}
.motivo-mesa .funda {
  background: none;
  border: none;
  box-shadow: none;
  animation: club-rotura 0.48s forwards;
}
.motivo-mesa .funda::before,
.motivo-mesa .funda::after {
  content: "";
  position: absolute;
  inset: -18px;
  background: #c2ffff73;
  border: 2px solid #f3ffff;
  clip-path: polygon(0 0, 60% 0, 40% 35%, 66% 46%, 43% 100%, 0 100%);
  animation: club-mitad 0.48s ease-out both;
}
.motivo-mesa .funda::after {
  --lado: 38px;
  clip-path: polygon(60% 0, 100% 0, 100% 100%, 43% 100%, 66% 46%, 40% 35%);
}
@keyframes club-mitad {
  to {
    transform: translateX(var(--lado, -38px)) rotate(16deg);
  }
}
@keyframes club-rotura {
  to {
    opacity: 0;
  }
}
@keyframes club-funda {
  from {
    transform: translateY(-80%);
  }
  to {
    transform: translateY(0);
    opacity: 0;
  }
}

.motivo-mesa.c-cero {
  /* La sombra interior caía dentro del borde de 36vmin del atlas. */
  background: radial-gradient(ellipse at center, transparent 42%, #18082c55);
  background-origin: border-box;
}
.motivo-mesa.c-quebranto:not([data-outro]) {
  mask-image: linear-gradient(to bottom, #0003 calc(60px + env(safe-area-inset-top)), #000 calc(120px + env(safe-area-inset-top)));
}
@media (prefers-reduced-motion: no-preference) {
  #corte.c-coleccionista {
    inset: 0;
    mask: none;
    -webkit-mask: none;
    animation: club-funda 0.44s both;
    background: linear-gradient(155deg, #142a33aa, #91ccd944);
  }
  #corte.c-coleccionista::after {
    inset: -5%;
    width: auto;
    height: auto;
    border: 3px double #c9ffff;
    background: linear-gradient(
      120deg,
      #a2dfe966,
      transparent 40%,
      #fff8 44%,
      transparent 48%,
      #c2efff33
    );
    animation: club-funda 0.44s ease-out both;
  }
  #corte.c-fortuna::after {
    inset: 45% auto auto 50%;
    margin: -42px;
    width: 84px;
    height: 84px;
    background: radial-gradient(circle, #ffe4a2, #cc8d2d);
    border: 5px double #522839;
    border-radius: 50%;
    clip-path: none;
    animation: club-volado 0.42s both;
  }
}
@media (prefers-reduced-motion: reduce) {
  section.expediente.ingreso::before,
  section.expediente.ingreso::after {
    display: none;
  }
}
`;
