# Tazos
Práctica libre en vertical. Con Node 22+, ejecuta `npm ci`, `npx playwright install chromium` y `npm test`. Abre Tazos.html sin servidor. Para recompilar usa `npm run build`.
 
Rapier a 240 Hz, cilindros redondeados y proyección ortográfica en Canvas. El primer contacto añade un impulso excéntrico para aproximar la flexión del plástico y separar el lanzador. El giro final se mide con la normal física. El laboratorio cuenta caras invertidas y deja todas las piezas en el suelo. No hay turnos ni inventario.

Desliza hacia arriba en el campo y ajusta la mira antes de soltar. La rapidez y el recorrido controlan la fuerza. Regresa el dedo a la altura inicial para cancelar. Elige otro lanzador abajo o reinicia la torre con ↻. Se reutilizan tres ilustraciones de referencia en esta fase.

## Control de tiro 1.7

- Arrastra horizontalmente en la mitad superior para rodear la torre.
- Abajo, desliza primero de lado para cambiar el origen. Comienza más arriba para un golpe plano o más abajo para entrar de canto. Sube para apuntar, termina rápido para aumentar la fuerza o regresa a la altura inicial para cancelar.
- SFX activa o silencia los efectos. La vibración depende del navegador. La preferencia de movimiento reducido desactiva la sacudida y la pausa de impacto.
- La torre de práctica contiene un jumbo, tres plásticos y un metálico. Los discos volteados siguen en juego.

El modelo aproxima la flexión con impulsos en el disco tocado y, si Rapier mide suficiente impulso de contacto en los cuatro pasos siguientes, en un apoyo directo. El giro final lo resuelve la simulación. La preparación interpola la pose en pantalla hasta la suelta física. La vista usa proyección ortográfica y orden de profundidad por centro.

Para repetir el barrido de 90 lanzamientos ejecuta `node balance.js`. Cada columna representa un punto de mira y cada cifra el número de volteos. No estima una tasa de éxito humana.
