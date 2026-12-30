# Volteazo

Chapas de banqueta: lanza, voltea y colecciona. Juego web en vertical, como en la banqueta y el recreo de los noventa.

Antes se llamaba Tazos. El repo, `Tazos.html`, la llave del guardado (`tazos.v1`) y la dirección web conservan ese nombre a propósito; en pantalla la pieza es siempre «chapa» (`test/marca.test.js`).

Con Node 22+: `npm ci`, `npx playwright install chromium` y `npm test`. `npm run build` genera `Tazos.html`, que se abre sin servidor.

## Cómo se juega

- **De a mentís:** nada cambia en tu colección.
- **De a devis:** lo que volteas es tuyo. El rival (Lola, Toño o Memo) iguala cada chapa en riesgo con una del mismo material; contra una protegida pone una de a mentís. Las cinco iniciales y tu lanzador nunca se pierden.
- Un volado decide quién abre. Si volteas, repites. Las chapas se quedan donde caen y solo se reapila si el rival acepta, según su carácter.
- El tiro se guarda antes de soltarlo: recargar la página lo resuelve, no lo deshace.
- **Calentar:** torre de práctica con chapa objetivo y racha.
- **Álbum:** 7 familias de sobre × 8 personajes, con plástico, holográfico, jumbo y metálico. Refrescos Radioactivos también incluye Aqua. Un sobre gratis cada 24 h; si no hay, el inicio y el álbum dicen cuánto falta.

## Control

Abajo, desliza hacia arriba para tirar. La altura donde empiezas fija la inclinación (más arriba, plano; más abajo, de canto) y aparece un medidor junto al pulgar. Desliza de lado antes de subir para cambiar el origen. La rapidez final da la fuerza: si te detienes antes de soltar no es un tiro, y no gasta nada. Regresa al inicio para cancelar. Arriba de la torre, arrastra para girar la vista.

## Pruebas

- `?prueba` en la URL quita la espera de 24 h de los sobres.
- `npm run balance` juega miles de tiros con el motor real y falla si el juego deja de premiar la habilidad: el centro nunca voltea, el borde sí, la fuerza voltea más de la torre, el mismo tiro da lo mismo, y la curva novato → experto se mantiene abierta. Con `-- --parte <parte>` corre solo una.
- El CI corre lo mismo en cada PR y en `main`: reglas, lógica y física, recorridos con Playwright, balance, El Club, máscaras y SonarCloud con quality gate ([ADR 0011](docs/adr/0011-main-siempre-en-verde.md)).

## Arquitectura

Rapier a 240 Hz para la física, Three.js para los discos (Canvas 2D de respaldo), Web Audio, `localStorage` versionado y esbuild (`Tazos.html` autocontenido; el sitio, un HTML liviano con el juego, Rapier y el arte aparte, que el service worker guarda para jugar offline: ADR 0006). `game.js` orquesta; `art.js` y los módulos de `src/` (la partida en `src/match/`, cada modo en `src/modes/`, el render en `src/render/`, sonido y hápticos en `src/fx/`) hacen una cosa cada uno.

## Comparador de acabados

Después de compilar, abre `Tazos.html#acabados` en un navegador con WebGL 2. Ajusta ángulo, giro, diámetro y diseño. Las cuatro muestras superiores aíslan el acabado. Las dos inferiores muestran la misma pieza lenticular con inclinaciones distintas. El porcentaje indica cuánto se ve de la segunda ilustración.

El selector usa los ID del catálogo. Para los diseños 0–47, las dos muestras lenticulares conservan a Súper Pancho como referencia. Las variantes de Canal 99 en metal y holográfico solo sirven para comparar.

## Máscaras de impresión

Para altas y reemplazos, sigue el [ADR 0001 y su lista de verificación](docs/adr/0001-mascaras-de-impresion.md).

El juego incluye el atlas generado en `src/render/masks.js`. Compilar y jugar no requiere Python ni acceso al modelo. Para regenerarlo al cambiar ilustraciones, usa Python 3.12 en la raíz del repositorio.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r tools/requirements-masks.txt
npm run masks -- --preview
npm run build
```

En la primera ejecución el script descarga U²-NetP de los releases de rembg y verifica su SHA-256. Para trabajar sin conexión, coloca el modelo verificado en `~/.cache/tazos/u2netp.onnx`. Lee los recortes de `assets/art.txt` y `assets/atlas.txt` y sigue el orden de `fronts` en `art.js`. Conserva los ID al agregar diseños. Sube el nuevo `src/render/masks.js` con el arte. Para comprobar que `masks.js` está al día usa `npm run masks -- --check`. La comprobación es exacta para los insumos: `source` guarda un SHA-256 del arte, el orden de `fronts`, las correcciones, el generador y sus dependencias. Los píxeles se comparan con tolerancia porque ONNX Runtime redondea distinto según la CPU (AVX2 o AVX-512) y el WebP con pérdida amplifica esas diferencias. Si falla, el mensaje indica si cambiaron los insumos o qué ID difieren.

En la vista de revisión `revision.png`, el azul marca el área que recibe el acabado. La detección combina saliencia, segmentación por color y una estimación de la zona del nombre. Revisa en particular alas, tentáculos y letras que salgan de la franja inferior.

Para corregir una máscara, usa `npm run masks -- --export` sin que exista todavía la carpeta `borradores/`. Retoca solo el PNG de 320 × 320 que lo necesite. Blanco conserva la impresión, negro expone el material y gris mezcla ambos. Guarda la corrección en `assets/masks/<id>.png` y regenera. El generador respeta las correcciones y nunca sobrescribe los originales.
