# ADR 0017 · Dos imágenes para cada chapa Aqua

Estado: aceptada

La máscara de una impresión plana puede comerse los dedos, cortar las letras o dejar fondo seco entre extremidades. El contraste entre tinta y líquido hace evidente el error al inclinar la chapa.

## Decisión

Cada Aqua nueva o redibujada se entrega con dos imágenes registradas al mismo centro, escala y orientación, según el ADR 0016.

- El fondo cubre todo el disco, incluso detrás de la figura. No incluye personaje, nombre, flotantes ni reflejos de acrílico.
- El frente RGBA lleva al personaje completo, sus accesorios y el nombre con su contorno. Las zonas entre extremidades y los huecos de las letras que dejan ver el fondo son transparentes. Revisar el alfa sobre blanco y negro.

De atrás hacia delante se dibujan fondo, bebida con flotantes, frente y aro de acrílico. WebGL y Canvas2D consumen las mismas capas. Se reutilizan las imágenes entre cuadros. Las otras ediciones conservan la impresión original.

## Migración

Hielo Loco conserva la tinta existente mediante un trazado manual y un fondo independiente en `src/render/ice.js`. Es una adaptación transitoria del arte de 384 px. Las otras siete impresiones anteriores siguen con su máscara hasta recibir originales por capas. No extender esa excepción a nuevos diseños.

Revisar en miniatura, mesa y vitrina, en reposo y con inclinación hacia ambos lados. La bebida debe atravesar los espacios negativos y los cubos deben quedar detrás de las manos. Comprobar que el aro respeta las letras y que el frente permanece inmóvil.
