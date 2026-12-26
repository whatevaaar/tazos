# ADR 0002 · Hápticos como efectos de presentación

## Decisión

Centralizar los eventos semánticos en `haptics.js`, con catálogo puro y driver
inyectable. La PWA utiliza Vibration API cuando existe; Safari en iOS no la
expone (incluso instalada). El juego sigue funcionando sin vibración.
No se agrega Capacitor todavía. La API web diferencia duración y pausas,
no amplitud ni nitidez; las intensidades son aproximaciones.

Las preferencias opcionales `state.haptics = { level, ui }` usan el guardado
v2 actual (normal/menús sí por defecto), independientemente de sonido y
movimiento reducido. No se cambia el formato de partidas ni el timestep.
El servicio filtra eventos por prioridad y tiempo de pared, cancela al cambiar
de pantalla, ocultar la página o deshabilitarlo y nunca bloquea la simulación.
Los eventos de replay son silenciosos, incluso al contabilizar las capturas.

## Validación

Pruebas unitarias con reloj y driver falsos, recorrido móvil con API simulada,
CI y calibración pendiente en hardware. No interpretar Chromium emulado como
prueba de la sensación física.
