// Estilos del comercial en la mesa (poder.js). Lo que late
// solo mueve transform y opacity.
export const css = `
#ad {
  position: absolute;
  z-index: 2;
  left: max(12px, env(safe-area-inset-left));
  top: 74.2%;
  box-sizing: border-box;
  width: clamp(62px, 20vw, 84px);
  height: clamp(62px, 20vw, 84px);
  margin: 0;
  padding: 2px;
  background: var(--print);
  border: 3px solid var(--ink);
  border-radius: 15px;
  box-shadow: 3px 5px 0 var(--ink);
  transform: translateY(-50%);
}
#ad[hidden], #ad[hidden] ~ #puesto, #puesto[hidden] { display: none; }
#ad[aria-pressed="true"] { background: var(--print); border-color: var(--ink); }
#ad img { display: block; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
#ad b {
  display: none;
  position: absolute;
  right: -10px;
  top: -12px;
  width: 26px;
  height: 26px;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: var(--paper);
  color: var(--ink);
  font: 800 16px/20px "Barlow Condensed", sans-serif;
}
#ad.on:not(.fijo) b { display: block; }
#ad.on img { opacity: 0.45; }
#ad.off { filter: grayscale(1) brightness(0.75); }
#ad span {
  display: none;
  position: absolute;
  left: -3px;
  bottom: calc(100% + 9px);
  padding: 3px 9px;
  background: var(--paper);
  color: var(--ink);
  border: 3px solid var(--ink);
  border-radius: 8px;
  box-shadow: 3px 3px 0 var(--chili);
  font: 18px/1.2 Anton, sans-serif;
  letter-spacing: 0;
  white-space: nowrap;
}
#ad.nuevo span { display: block; }
#ad.ready::after {
  content: "";
  position: absolute;
  inset: -7px;
  border: 5px solid #ffe748;
  border-radius: 20px;
  pointer-events: none;
}
#puesto {
  --luz: #ffd34d;
  position: absolute;
  z-index: 1;
  left: 50%;
  top: 74.2%;
  width: calc(2 * var(--r, 50px));
  height: calc(2 * var(--r, 50px));
  margin: calc(-1 * var(--r, 50px));
  pointer-events: none;
  transition: opacity 0.12s;
}
#puesto.agarrada { opacity: 0; }
#puesto[data-ad="dinamita"] { --luz: #ff6a19; }
#puesto[data-ad="pegatodo"] { --luz: #ff52ad; }
#puesto[data-ad="refresco"] { --luz: #38cfff; }
#puesto[data-ad="rayos"] { --luz: #38f08c; }
#puesto[data-ad="rebobin"] { --luz: #b06bff; }
#puesto i { position: absolute; display: block; }
#puesto .luz {
  inset: -4px;
  border-radius: 50%;
  box-shadow: 0 0 0 5px var(--luz), 0 0 0 8px var(--ink), 0 0 26px 14px var(--luz);
}
#puesto img {
  position: absolute;
  right: -14%;
  bottom: -14%;
  width: 52%;
  height: 52%;
  object-fit: contain;
  filter: drop-shadow(1px 2px 0 #000a);
}
#puesto .mecha { display: none; }
#puesto[data-ad="dinamita"] .mecha {
  display: block;
  right: 2%;
  top: -24%;
  width: 34%;
  height: 34%;
  box-sizing: border-box;
  border: 4px solid #6b3a14;
  border-color: #6b3a14 #0000 #0000 #6b3a14;
  border-radius: 60% 0 0 0;
}
#puesto .mecha::after {
  content: "";
  position: absolute;
  right: -30%;
  top: -40%;
  width: 70%;
  height: 70%;
  border-radius: 50%;
  background: radial-gradient(#fff 20%, #ffd400 45%, #ff5719 60%, #0000 72%);
}
@media (prefers-reduced-motion: no-preference) {
  #ad.ready::after { animation: poder-late 0.6s ease-in-out infinite alternate; }
  #puesto .luz { animation: poder-late 0.7s ease-in-out infinite alternate; }
  #puesto .mecha::after { animation: poder-chispa 0.16s steps(2) infinite; }
}
@keyframes poder-late { to { opacity: 0.35; } }
@keyframes poder-chispa { 50% { transform: scale(1.5) rotate(40deg); } }
/* En un teléfono angosto la frase no llega a la mosca del canal. */
@media (max-width: 340px) { main.onair > p { font-size: 15px; } }
`;
