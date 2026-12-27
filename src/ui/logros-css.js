// Estilos de Logros y del aviso de desbloqueo (src/ui/logros.js). Van al
// final del body, después de los de index.html, como ui-css.js. Cada familia
// lleva su respaldo (Anton y Barlow Condensed llegan con el juego).
export const css = `
.dock .new-feats {
  border-color: #ffd34d;
  color: #ffd34d;
}
.dock button {
  min-width: 0;
}
section:has(.masteries) {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--paper);
}
section:has(.masteries) h1 {
  margin: 5px auto 7px;
  font-size: clamp(32px, 5.4vh, 50px);
}
section:has(.masteries) > button {
  flex-shrink: 0;
  margin: 0 auto;
  font-size: 19px;
  min-height: 44px;
}
.masteries,
.goal-meter,
.unlock-notice {
  font: 600 17px/1.16 "Barlow Condensed", sans-serif;
  text-align: left;
}
.goal-meter {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 4px 12px;
  background: #091f20;
  border-radius: 12px;
  padding: 9px 13px;
}
.goal-meter strong {
  font: 20px Anton, sans-serif;
  color: var(--sun);
}
.goal-meter small {
  grid-column: 1 / -1;
}
.goal-meter small,
.masteries small,
.unlock-notice small {
  display: block;
  position: static;
  font: 600 16px/1.15 "Barlow Condensed", sans-serif;
  margin: 0;
  color: inherit;
  text-align: left;
}
.goal-meter progress,
.feat progress {
  display: block;
  width: 100%;
  height: 9px;
  accent-color: var(--sun);
  border: 0;
  border-radius: 6px;
  overflow: hidden;
}
.feat progress {
  height: 5px;
  margin-top: 6px;
}
section progress::-webkit-progress-bar {
  background: #ffffff35;
}
section progress::-webkit-progress-value {
  background: var(--sun);
}
.goal-tabs,
.records {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.goal-tabs button,
.route button {
  padding: 6px 0;
  margin: 0;
  background: #0c2829;
  color: var(--paper);
  border: 2px solid var(--ink);
  border-radius: 9px;
  font: 17px/1.1 Anton, sans-serif;
  min-height: 46px;
}
.goal-tabs span {
  display: block;
  font: 700 15px "Barlow Condensed", sans-serif;
}
.goal-tabs [aria-pressed="true"],
.route button {
  color: var(--ink);
  background: var(--sun);
  box-shadow: 0 3px var(--chili);
}
.masteries {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 3px 1px 12px;
}
.records {
  text-align: center;
  font-size: 15px;
  padding: 6px 0 12px;
}
.records strong {
  display: block;
  color: var(--sun);
  font: 24px Anton, sans-serif;
}
.feat,
.route summary {
  display: flex;
  gap: 10px;
  align-items: center;
}
.feat {
  padding: 11px 10px;
  border-bottom: 1px solid #ffffff30;
}
.feat > div,
.route summary span:first-of-type {
  flex: 1;
}
.feat strong,
.route strong {
  font: 19px Anton, sans-serif;
}
.feat > span:first-child {
  font: 24px sans-serif;
  color: #ffffff80;
}
.feat > span:last-child,
.route summary span:last-child {
  font-weight: 800;
  font-size: 17px;
}
.feat.earned {
  background: #ffd34d12;
}
.feat.earned > span,
.route summary span:last-child {
  color: var(--sun);
}
.masteries em {
  display: inline-block;
  background: #ffd34d;
  color: #102222;
  border-radius: 4px;
  font: 800 13px "Barlow Condensed", sans-serif;
  padding: 1px 5px;
  margin-left: 6px;
  text-transform: uppercase;
}
.route {
  display: block;
  border: 2px solid var(--ink);
  border-radius: 12px;
  background: #0b2526;
  margin-top: 9px;
  overflow: hidden;
}
.masteries .route summary {
  display: flex;
  color: var(--paper);
  text-decoration: none;
  cursor: pointer;
  padding: 8px;
  list-style: none;
}
.route summary::-webkit-details-marker {
  display: none;
}
.route summary:after {
  content: "+";
  font: 22px Anton, sans-serif;
}
.route[open] summary:after {
  content: "−";
}
.route[open] summary {
  background: #154443;
}
.route .face {
  margin: 0;
  width: 58px;
  height: 58px;
  flex: none;
}
.route button {
  width: 92%;
  margin: 8px 4% 12px;
}
/* El aviso: dentro de los resultados, bajo el título, sin recibir toques. */
section .unlock-notice {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: none;
  width: fit-content;
  max-width: 96%;
  margin: 10px auto 14px;
  padding: 6px 17px 7px 10px;
  color: #fff5dc;
  background: #0b2727;
  border: 2px solid #ffd34d;
  border-radius: 12px;
  box-shadow: 3px 3px #101c1c;
  pointer-events: none;
}
.unlock-notice > span {
  font-size: 32px;
  line-height: 1;
  color: #ffd34d;
  text-shadow: 2px 2px #e2552b;
  transform: rotate(-10deg);
}
.unlock-notice small {
  font-size: 14px;
  font-weight: 800;
  color: #ffd34d;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}
.unlock-notice strong {
  font: 19px/1.3 Anton, sans-serif;
}
@media (prefers-reduced-motion: no-preference) {
  .unlock-notice {
    animation: stampIn 0.28s ease-out;
  }
  @keyframes stampIn {
    from {
      opacity: 0;
      transform: translateY(-6px) scale(0.93);
    }
    75% {
      transform: scale(1.03);
    }
  }
}
`;

// Se agrega una sola vez, al final del body (en Node no hay document).
export function addStyles(doc) {
  const s = doc.createElement("style");
  s.id = "logros";
  s.textContent = css;
  doc.body.append(s);
  return s;
}
if (globalThis.document) addStyles(globalThis.document);
