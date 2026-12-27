# El Club del Último Tazo · Arte e integración para Claude

Documento de preproducción, temporal: se borra cuando el Club esté implementado (excepción en `markdown.temporary` de `tools/repo-rules.json`, ADR 0003). Leer junto con `docs/estetica/club.md`. Revisar en main `HANDOFF.md`, `docs/estetica/canal99.md`, `openPack` y `tear` en `game.js`, `cortinillas.js` y `effects.js`. Seguir las convenciones de empaquetado offline del proyecto. Los nombres y tamaños siguientes fueron la propuesta de entrega; el arte ya está en `assets/club/`, todavía sin referenciar desde el juego (no entra al bundle).

## Contrato de experiencia confirmado

1. La primera de estas condiciones genera una única invitación pendiente. Completar Canal 99, ganar 10 rondas en cualquier modalidad o agregar 10 tazos nuevos. Evaluar con los datos definitivos de la partida o adquisición. La carta se entrega después del resultado, sin tapar premios ni interrumpir un lanzamiento.
2. La invitación debe sentirse al menos tan física como el sobre del juego. Abrirla con un gesto. Después, la navegación ocurre dentro de un expediente.
3. Se empieza con un tazo. En cada prueba se apuesta toda la colección temporal. Se avanza con todo lo que se conserve o gane, incluso una sola pieza. Cero termina el intento. Nunca descontar del álbum personal.
4. Cada examinador tiene su propia mesa, presentación y transición, con la profundidad visual y de interacción de un protagonista de Canal 99.
5. Derrota directa a una hoja de resultados con «REPROBADO». Sin ceremonia ni expulsión. Victoria con iniciación, membresía permanente y un tazo con acabado especial. Mantener ambiguas las identidades.

## Inventario propuesto para producción

Raíz sugerida assets/club/. Sustituir {id} por coleccionista, fortuna, quebranto, cero. El conteo cubre cuatro examinadores, una sala inicial compartida y la opción Eclipse. Todo el arte está pendiente de producción individual.

| Ruta relativa | Cant. | Entrega y uso |
|---|---:|---|
| identidad/cerradura.svg | 1 | Símbolo maestro, fondo transparente. Reutilizar en pin, sello, credencial y menú |
| identidad/club.svg | 1 | Logotipo tipográfico del Club a curvas, legible a 160 px, sin fondo |
| papel/{marfil,carpeta,forro}.webp | 3 | Muestras repetibles 512×512 de papel, cartulina y patrón interior del sobre |
| carta/lacre.webp | 1 | Sello en relieve de 512×512 con alfa, sin sombra proyectada. Dividir en dos con recortes complementarios |
| fichas/{id}.webp | 4 | Retrato sin fondo 1024×1280, busto completo fuera del círculo, para ficha y presentación |
| fronts/{id}.webp | 4 | Cara principal circular RGBA a 320×320 |
| eclipse/{id}.webp | 4 | Segunda lectura RGBA a 320×320, mismo pivote y contorno |
| floors/{id}.webp | 4 | Mesa repetible 1024×1024, centro de bajo contraste, sin objetos fijos |
| bordes/{id}.webp | 4 | Decoración de cuatro esquinas en atlas RGBA 1024×1024. Separar cuadrantes y anclar a zona segura |
| marcas/{id}.svg | 4 | Huella, ala con ocelo, grieta, iris. Grupos editables para transiciones y reacciones |
| floors/admision.webp | 1 | Mesa de recepción repetible 1024×1024, verde apagado y marcas de papel carbón |

Total propuesto de 31 archivos finales. No incluye originales, audio ni variantes de densidad. Conservar ilustraciones maestras por capas de al menos 1536×1536, con aire alrededor del busto, y dos PNG RGBA de 412×412 por pareja antes de convertir, siguiendo el precedente de Canal 99. Reutilizar el mismo dibujo en ficha y tazo. Evitar regenerar al personaje por separado. Los mapas de materiales que exija el render se presupuestan tras validar el prototipo del acabado.

## Elementos construidos en código

- Carta. Apilar dorso, forro, hoja plegada, bolsillo frontal, solapa y lacre. La hoja queda parcialmente oculta por el bolsillo. El dedo arrastra el sello hacia arriba, tensa la solapa y modifica su sombra. Antes del umbral, soltar devuelve el sello. Al cruzarlo, el lacre se parte, la solapa pivota sobre el doblez y la carta sale y se despliega. Un solo gesto continuo basta. Dar sonido y vibración breve en la rotura según ajustes. Alternativa accesible de apertura y versión de movimiento reducido. No exigir precisión fina.
- Texto sugerido de carta. «Tu nombre apareció en el registro. Preséntate con un solo tazo. Todo lo que ganes volverás a ponerlo en juego.» Firma del Club. El tazo inicial lo proporciona el examen.
- Expediente. Portada con folio, pestañas de pruebas, ficha activa, rivales futuros cubiertos, tazos disponibles y espacio para la credencial. Una hoja por prueba con regla y apuesta antes de entrar. La marca de cada examinador conecta expediente y partida. Mantener el folio durante el intento.
- Resultado. Una sola hoja con folio, última prueba, tazos al empezar esa prueba y saldo final. Sello rojo REPROBADO legible aun sin color. Acciones Reintentar y Salir. Sin escena intermedia.
- Iniciación propuesta. La misma hoja recibe APROBADO. Se perfora la credencial, se imprime el número de socio y se inserta en la carpeta. Revelar el tazo especial. En victorias posteriores conservar número y fecha. El jugador puede volver a consultar su credencial desde el expediente.
- Texto, cifras, sellos de resultado, folios, pliegues, sombras, ranuras y campos de credencial se dibujan en ejecución. Ninguna pantalla completa se entrega aplanada. No incrustar datos personales en imágenes.
- Eclipse propuesto. Un barrido de sombra revela la imagen B con un límite definido. Disponible al arrastrar en el álbum, sin depender del giroscopio. En movimiento reducido, alternar por toque. Verificar que se distingue del lenticular antes de encargar las otras tres parejas.

## Persistencia y casos de prueba propuestos

Separar pendiente, entregada sin abrir y abierta. Si se cierra el juego antes de abrir, conservar la carta. Guardar la apertura antes de la transición al expediente. Dos condiciones simultáneas producen una sola entrega. Reintentar nunca repite la invitación. Probar umbrales 9/10, recompensas de varias piezas, repetidos, recarga durante gesto, victoria de Canal 99 con premios pendientes y perfiles anteriores. Proponer contar solo primeras altas de diseños del álbum y reconocer historial verificable. Confirmar qué datos existen antes de migrar. No inferir rondas ganadas de partidas iniciadas.

Probar que la membresía y el premio se conceden una sola vez por victoria incluso tras recarga. Validar que el build abre sin red y las mesas no tienen costuras en una cuadrícula 2×2. Verificar que no quedan regiones opacas fuera de los discos. Revisar a tamaño móvil y con sonido, hápticos y animaciones desactivados.

## Orden de producción y decisiones pendientes

Primero validar una secuencia completa con El Coleccionista, desde el lacre hasta el resultado y la vista Eclipse. Después producir los otros tres con las mismas medidas. Para cada entrega registrar ruta, dimensiones, alfa, revisión visual y peso en el build.

Antes del MD final de gameplay, cerrar definición de ronda y tazo nuevo, historial previo, número de pruebas, reparto inicial, apuestas rivales, poderes, desempates, intermedios, guardado durante combate y recompensas de repetición. Eclipse, los rangos y el escenario desbloqueable siguen siendo propuestas. Los disparadores, la apuesta total y la hoja de derrota ya están decididos.
