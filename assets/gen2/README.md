# Generación II — arte

24 frentes y tres reversos de familia. Texturas WebP RGBA 294 × 294, recorte circular centrado, extraídas de las tres láminas originales de arte con dirección visual de Gen I.

`manifest.json` contiene rutas relativas a este directorio y IDs propuestos 24–47. Conservar los IDs 0–23 de Gen I.

## Integración (pendiente)
- Añadir las tres familias al catálogo; ocho integrantes por familia.
- Sustituir la fórmula modular actual de family()/members() por una tabla de IDs estable: los IDs de Gen I no cambian.
- Incorporar los frentes y reversos al atlas/build autocontenido y aplicar los acabados existentes sobre el arte.
- Usar el mismo reverso para los ocho integrantes de cada familia, sin revelar criatura ni rareza.
- Verificar sobres, álbum, inspección, render 2D/3D y compatibilidad de colecciones persistidas.

Este PR solo añade arte y metadata; no altera gameplay, guardado ni build.
