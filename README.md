# Tazos

Juego web de tazos en vertical, como en la banqueta y el recreo de los noventa.

Con Node 22+: `npm ci`, `npx playwright install chromium` y `npm test`. `npm run build` genera `Tazos.html`, que se abre sin servidor.

## Cómo se juega

- **De a mentís:** nada cambia en tu colección.
- **De a devis:** lo que volteas es tuyo. El rival (Lola, Toño o Memo) iguala cada tazo en riesgo con uno del mismo material; contra un protegido pone uno de a mentís. Los cinco iniciales y tu lanzador nunca se pierden.
- Un volado decide quién abre. Si volteas, repites. Los tazos se quedan donde caen y solo se reapila si el rival acepta, según su carácter.
- El tiro se guarda antes de soltarlo: recargar la página lo resuelve, no lo deshace.
- **Calentar:** torre de práctica con tazo objetivo y racha.
- **Álbum:** 3 familias × 8 personajes × 4 acabados (plástico, holográfico, jumbo, metálico). Un sobre gratis cada 24 h.

## Control

Abajo, desliza hacia arriba para tirar. La altura donde empiezas fija la inclinación (más arriba, plano; más abajo, de canto) y aparece un medidor junto al pulgar. Desliza de lado antes de subir para cambiar el origen. La rapidez final da la fuerza; regresa al inicio para cancelar. Arriba de la torre, arrastra para girar la vista.

## Pruebas

- `?prueba` en la URL quita la espera de 24 h de los sobres.
- `npm run balance` juega miles de tiros con el motor real y falla si el juego deja de premiar la habilidad: el centro nunca voltea, el borde sí, la fuerza voltea más de la torre, el mismo tiro da lo mismo, y la curva novato → experto se mantiene abierta. Corre en CI.
- CI corre las pruebas de lógica y física, el recorrido móvil con Playwright y SonarCloud con quality gate.

## Arquitectura

Rapier a 240 Hz para la física, Three.js para los discos (Canvas 2D de respaldo), Web Audio, `localStorage` versionado y esbuild para un HTML autocontenido. `game.js` orquesta; `physics.js`, `gesture.js`, `camera.js`, `discs.js`, `rules.js`, `collection.js`, `rivals.js`, `art.js` y `effects.js` hacen una cosa cada uno.

## Comparador de acabados

Después de compilar, abre `Tazos.html#acabados` en un navegador con WebGL 2. Ajusta ángulo, giro, diámetro y diseño. Las cuatro muestras superiores aíslan el acabado. Las dos inferiores muestran la misma pieza lenticular con inclinaciones distintas. El porcentaje indica cuánto se ve de la segunda ilustración.
