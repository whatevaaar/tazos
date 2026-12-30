# ADR 0002 · Hápticos como efectos de presentación

Estado: aceptada.

## Decisión

Centralizar los eventos semánticos en `haptics.js`, con catálogo puro y driver
inyectable. La PWA utiliza Vibration API cuando existe; Safari en iOS no la
expone (incluso instalada). El juego sigue funcionando sin vibración.
No se agrega Capacitor todavía (desde el [ADR 0010](0010-app-de-ios.md), la app de iOS usa un driver nativo). La API web diferencia duración y pausas,
no amplitud ni nitidez; las intensidades son aproximaciones.

Las preferencias opcionales `state.haptics = { level, ui }` usan el guardado
v2 actual (normal/menús sí por defecto), independientemente de sonido y
movimiento reducido. No se cambia el formato de partidas ni el timestep.
El servicio filtra eventos por prioridad y tiempo de pared, cancela al cambiar
de pantalla, ocultar la página o deshabilitarlo y nunca bloquea la simulación.
Los eventos de replay son silenciosos, incluso al contabilizar las capturas.

## Integración del combate y Canal 99

- `feedback` lee impulso y tipo físico (plástico, jumbo, metal); acabados
  holográfico/lenticular no cambian el contacto. Un impacto decisivo,
  un fallo si toca piso primero y, tras el golpe, la caída del lanzador;
  no se emiten pulsos durante roll/slide ni contactos persistentes.
- La caída del lanzador (`land`) es una por tiro, en el paso en que toca el
  piso u otra chapa; un roce con la pared no cuenta. Su fuerza sale de la
  velocidad real de caída y del material, con tope en la del golpe y un mínimo
  de 12 ms en normal. Prioridad: captura y poderes, golpe, caída. Las demás
  piezas no vibran al caer: la primera cae junto con el golpe y las otras
  taparían la tuya. El tiro del rival se siente igual, salvo si lo apuras.
- Captura: uno a tres pulsos según las capturas reales, después de escudos
  y pegamento; no por un vuelco transitorio. Los patrones de poder importantes
  pueden reemplazar un pulso menor si coinciden.
- Gallo, Mandíbula, Rocco, Profesor, Chicas y comerciales: eventos discretos
  en la aplicación efectiva, sin datos hápticos en el snapshot. El lenticular
  solo produce señal al cruzar el umbral al arrastrar en vitrina (histéresis);
  no al renderizar el tablero o una animación automática.
- Tras fases 62–65: la Dinamita vibra una vez al estallar la mecha; el rebote
  de Rocco, al contar; Relámpago, con el turno de regalo; cada manga de Tito
  que cierra reutiliza victoria/derrota/empate. Sin patrones nuevos.
- Fase 69 (Tito jefe final): la entrada en vivo usa `reveal`; cada manga
  que se anuncia, `ad-ready`; cada caída de señal en Fin de transmisión,
  `flip` (solo al ocurrir entre tiros, nunca al recargar). Los golpes del
  lanzador metálico de Tito ya salen como `impact-metal` por su tipo físico.
  El público y la victoria suenan, pero no agregan pulsos. Sin patrones nuevos.
- Fase 70: cada cortinilla de programa emite un solo pulso de menú
  (`ui: true`) al abrirse, con un patrón existente distinto por programa
  (`cortinillas.js`); el corte a la mesa no vibra. Sin patrones nuevos.
- Resultados diferidos conservan la supresión del replay. El ajuste de menús
  controla selección/inspección, no las recompensas físicas o el combate.
  El driver web recibe pulsos cortos (duración aproximada, sin amplitud).

## Validación

Pruebas unitarias con reloj y driver falsos, recorrido móvil con API simulada,
CI y calibración pendiente en hardware. No interpretar Chromium emulado como
prueba de la sensación física.
