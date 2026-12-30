# ADR 0016 · Resolución de las caras de chapa

Estado: aceptada

La trama y la tinta fina pierden detalle al ampliar imágenes de 320 px. Guardamos fuera del paquete del juego un PNG circular de 1024 × 1024 por cara, con esquinas transparentes. Partimos de arte de al menos esa resolución. Cada estado tiene su propio original.

Para exportar con ImageMagick ejecuta `bash tools/export-faces.sh assets/mazmorra-infinita originales/*.png`. El WebP de producción mide 512 × 512 y usa calidad 95. Revisa las dos caras juntas y el encuadre bajo el aro. Las nuevas familias usan carpetas fronts y flips.

CI comprueba dimensiones y alfa. Al renovar una cara elimina su entrada de `tools/legacy-faces.json`. La excepción sólo cubre los bytes originales. La calidad se fija al exportar porque el contenedor no registra ese parámetro.

La inspección y la fractura conservan siempre la resolución de impresión, también en movimiento. Hasta el 29-dic-2026 la mesa pintaba en vuelo un boceto reducido, porque repintar el canvas y volver a subirlo costaba más que toda la mesa. Ahora mezcla las dos caras el sombreador de la chapa (`src/render/curse-shader.js`) y un cuadro solo cambia sus uniformes.
