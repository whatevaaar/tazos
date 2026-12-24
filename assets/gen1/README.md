# Expansión de la Generación I — arte

12 frentes nuevos y tres reversos por familia, extraídos de la lámina aprobada.
WebP RGBA de 294 × 294 px, recorte circular centrado. Las rutas de manifest.json son
relativas a este directorio. Los IDs 12–23 son una propuesta de integración append-only:
no reordenar IDs 0–11 porque se guardan en las colecciones existentes.

## Integración pendiente (Claude)

- Conservar el atlas anterior para los IDs 0–11; agregar los frentes nuevos.
- Usar el reverso de la familia para sus ocho miembros, sin revelar identidad,
  material ni rareza mediante el arte del reverso.
- Incluir las texturas en el HTML autocontenido mediante el build/atlas existente.
- Aplicar los acabados del juego encima del arte, no duplicar texturas por material.
- Probar colecciones guardadas, sobres, inspección, render 2D/3D y los 24 IDs.
- Validar alpha y encuadre al aplicar texturas al cilindro.

Este PR no toca el código, las probabilidades, las físicas, el guardado ni el build.
