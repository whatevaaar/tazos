# ADR 0001 · Máscaras de impresión por ID

Estado: aceptada.

Decisión adoptada para los acabados holográfico y metálico.

## Contexto

La ilustración original combina personaje, nombre y fondo. Aplicar el mismo reflejo en toda la cara reduce la legibilidad. Separar las zonas durante la preparación del arte permite reutilizarlas en WebGL, Canvas 2D y el álbum sin ejecutar un modelo en el teléfono.

## Decisión

Cada ID tiene una máscara en escala de grises. El blanco protege la impresión, el negro deja expuesto el material y el gris mezcla ambos. Los acabados comparten la máscara. Las dos tomas lenticulares se mezclan por separado.

El generador combina U²-NetP y GrabCut con una estimación de la posición del nombre. El atlas de 160 × 160 px por diseño se incluye en `masks.js`. Se versionan el atlas y las correcciones manuales junto al arte. El modelo, las vistas de revisión y los borradores quedan fuera del repositorio.

## Al agregar o reemplazar un tazo

1. Conserva los ID existentes. Los ID 0–2 salen de `assets/art.txt`, 3–11 de `assets/atlas.txt` y los siguientes de `fronts` en `art.js`, en ese orden. Para un diseño nuevo, añade la imagen al final y valida el ID en `collection.js`. Revisa también `PACKED` y `exclusive` porque hoy los ID desde 48 se consideran de Canal 99. Si reemplazas arte, revisa si hay una corrección anterior para ese ID.
2. Sigue la [preparación del entorno](../../README.md#máscaras-de-impresión) y ejecuta desde la raíz `npm run masks -- --preview`. En la revisión, azul indica dónde se aplicará el material. Comprueba que el sujeto y el nombre coincidan con el ID. Revisa contornos finos, alas, tentáculos y letras.
3. Si hace falta corregir, ejecuta `npm run masks -- --export` sin que exista todavía la carpeta `borradores/`. Edita el PNG de 320 × 320 px y guarda únicamente el corregido en `assets/masks/<id>.png`. Esa imagen tiene prioridad sobre el modelo. Regenera la vista del paso 2.
4. Ejecuta `npm run masks -- --check` y luego `npm test`. La huella `source` de `masks.js` debe coincidir exactamente con los insumos. Los píxeles pueden variar un poco entre CPUs y se comparan con tolerancia. La prueba del catálogo comprueba la cantidad de entradas. No detecta por sí sola máscaras intercambiadas o un cambio de ilustración que conserve el ID.
5. Abre `Tazos.html#acabados` en WebGL 2. Selecciona el ID, cambia el ángulo y revisa el nombre, el fondo y los bordes a 48 y 132 px. Verifica también la miniatura del álbum. Si el efecto tapa detalles importantes, vuelve al paso 3.
6. Incluye en el PR el arte, los cambios del catálogo, `masks.js` y las correcciones aplicables. Anota los ID revisados y cualquier limitación visual pendiente.

Si cambia el recorte de las hojas o el formato de la lista de ilustraciones, actualiza también `sources()` en `tools/masks.py` antes de regenerar.
