# Refrescos Radioactivos · Gen III

La referencia es Naranjazo. Usar tinta negra, trama de puntos, colores ácidos, poses exageradas y logotipo de historieta dentro del círculo. El reverso común imita una corcholata. Evitar hornear el acrílico, la bebida o los flotantes en la impresión.

Los frentes WebP de 384 × 384 en assets/gen3 siguen el orden de los IDs 58–65. Conservar la posición de Eclipse en la lista de art.js y regenerar las máscaras con npm run masks tras cambiar un frente.

El atlas float.webp mide 1024 × 512. De izquierda a derecha lleva gajo de naranja, limón, chicle y corcholata arriba, uva, mango, hielo y chile abajo. Cada celda transparente ocupa 256 × 256. El orden corresponde a drinks en src/render/aqua.js. Al incorporar otra familia, definir el mapeo de IDs y las dimensiones del atlas tanto en el shader como en la alternativa estática. Revisar el nombre, la cara y el borde a escala de álbum y en la mesa.

En Aqua, el personaje y la marca se imprimen delante del líquido. Para arte nuevo se requieren dos imágenes, según el ADR 0017. Hielo Loco ya usa capas separadas. En las siete impresiones anteriores el shader y Canvas2D restauran la tinta con las máscaras de 320 × 320 de assets/masks. Blanco protege la ilustración y negro deja ver la bebida y los objetos. Revisar los huecos entre brazos y accesorios antes de regenerar el atlas. Los frentes se recortan desde el centro con aro concéntrico y alfa circular. Cada celda de flotante reserva al menos ocho píxeles transparentes en cada lado. Las posiciones de reposo se ajustan en drinks para que los flotantes asomen detrás del personaje.

## Líquido Aqua

Las ocho bebidas comparten la curva, el contorno de tinta, la franja de reflejos blancos y la sombra con semitono de `src/render/soda.js`. Canvas2D muestra el instante inicial. La mesa omite la trama fina y las burbujas para evitar ruido a escala pequeña. Mantener el acrílico exterior y la ilustración por delante.

Para añadir sabores usa los parámetros de `drinks` en `src/render/aqua.js`. El color, la viscosidad, el gas, la flotabilidad y los huecos de los tres objetos pertenecen a cada bebida. La viscosidad controla la velocidad de la onda y cuánto tarda en apagarse el impulso.
