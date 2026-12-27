# Canal 99 · Rocco Grafiti y Tito Señal prohibida

Preparación sobre main 65026ff4 (PR #150). Alcance aprobado para arte y presentación. La [guía de Canal 99](canal99.md) sigue mostrando las tomas vigentes. Esta propuesta sustituye el requisito de cambiar solo la pose para estos dos anfitriones. Mantener las reglas, probabilidades, IDs, orden de fronts y partidas guardadas.

## PR 1 · Un solo aro en el álbum

Reproducir primero con Nessie metálico #13 y una copia holográfica del mismo diseño. Guardar capturas de la cuadrícula y el inspector de frente, sin inclinación, a igual escala. En game.js, face(d) usa url(d) y printed2d, que ya imprime el aro con finishPrint. En index.html, .face.k2:before pinta otro aro desde el 84–86% del radio. El shader de src/render/finishes.js reserva el 10.5% exterior. El inspector desactiva los pseudo-elementos mediante #inspect .front:has(canvas). En holográficos .face.foil:before empieza en 89–91%. Puede tapar el acabado, pero por sí solo no explica un recorte mayor. Medirlo por separado.

- Registrar junto a la imagen si ya incluye aro. Cubrir url y printAhead, tanto en frío como tras una partida. Aplicar la misma decisión al inspector si se pierde el contexto. Conservar el aro CSS en la ruta printFace de src/render/materials.js cuando haga falta. Separar el brillo animado del borde. Mantener el shader actual.
- En Playwright comparar el radio interior normalizado en cuatro diámetros, excluyendo sombra y contorno negro. Tolerancia de 1% del radio más redondeo de un píxel. Verificar cabeza y letras de Nessie. Incluir cambio de copia, navegación entre fichas, WebGL desactivado, sobres, inicio, pilas y resultados. Probar en Safari iOS para validar las máscaras.

## PR 2 · Registro de Tito A

Conservar el círculo de [Tito A](../../assets/canal99/fronts/tito.webp) como plantilla antes de retocar. Medir el centro del aro y el encuadre en el archivo y en pantalla. Si se desplaza en pantalla, corregir el contenedor primero. Si persiste el desequilibrio, ajustar la silueta completa respecto al título, compensando el peso del guante y el zapato. No centrar mecánicamente la pantalla del televisor. Aprobar a 64, 96 y 320 px antes de producir B.

Si cambia el frente, regenerar el atlas con npm run masks, revisar la máscara de Tito y ejecutar npm run masks -- --check. Un cambio exclusivo de flips no modifica el frente.

## PR 3 · Dos transformaciones

Crear cada B con su propia A como referencia. Máster RGBA de 412 × 412 y WebP final de 320 × 320 con transparencia. Mantener círculo, aro, centro y título del cuarto inferior registrados. Separar A y B sin franjas, efectos de pantalla ni dos poses impresas. Comparar con las Chicas del Apocalipsis a tamaño de miniatura.

### Rocco Grafiti

Partir de [Rocco A](../../assets/canal99/fronts/rocco.webp). El muro donde los rebotes valen doble se convierte en su retrato. Mapache de aerosol con antifaz gris, gorra roja hacia atrás, sonrisa ladeada, ojos blancos y tenis enormes. La cola es un trazo continuo que remata el tag ROCCO. La tabla sale en escorzo del plano del muro mientras el cuerpo queda pintado sobre ladrillo. Contorno negro grueso, salpicaduras turquesa y magenta, goteos selectivos. Debe leerse como mural incluso sin color. Evitar fuego, monstruos y otra variación de salto.

### Tito · Señal prohibida

Usar el frente aprobado en PR 2. La carcasa morada se abre desde dentro. Una boca dentada ocupa la pantalla negra, las antenas se doblan como cuernos y los cables terminan en sus guantes blancos. Conservar zapatos rojos y TITO legible en cian. Barras de color rotas detrás, contraste fuerte con el amarillo de A. Terror cómico noventero. La boca domina incluso en miniatura. Reservar la interferencia móvil para el render.

Sustituir assets/canal99/flips/{rocco,tito}.webp. Actualizar las dos filas de la guía y verificar sus referencias de imagen. Comprobar art.js, carga offline y las tomas en mesa. Revisar antes del merge dónde se muestra B en promociones y encuentros. Si se reserva la sorpresa, usar A en adelantos de Tito hasta la primera obtención, sin alterar las reglas de juego.

## PR 4 · Transición exclusiva de Tito

En game.js reutilizar el progreso --t de inspect y la representación lenti de las recompensas. Identificar al anfitrión por el catálogo y la variante lenticular. Excluir metálico prestado, ediciones, conmemorativo y Eclipse. Mantener lensState y un solo pulso háptico al cruzar el umbral. No modificar el shader común ni la física.

| Inclinación normalizada | Imagen |
| --- | --- |
| 0–35% | Tito A estable |
| 35–45% | Desajuste horizontal en la pantalla |
| 45–55% | Estática y separación RGB máxima |
| 55–65% | Aparece la boca y recupera sincronía |
| 65–100% | Tito B limpio |

Hacer la transición reversible, determinista y recortada al disco. Con movimiento reducido, alternar las dos ilustraciones sin interferencia. En rewardReveal de src/ui/screens.js identificar la primera obtención desde el modelo de premio. Emitir un breve corte de señal local, omisible y sin bloquear controles. Evitar repetirlo al volver al álbum o reabrir el premio. Mantener el cambio manual por toque y comprobar que el reverso sigue accesible.

## Cierre por entrega

Ejecutar npm test en cada PR de implementación. Incluir capturas antes y después, y para Tito muestras al 0, 40, 50, 60 y 100% en ambos sentidos. Verificar que Chicas, Rocco, Eclipse y el resto de anfitriones conservan su comportamiento. Comparar tiempos de cuadro en móvil y comprobar que al cerrar la ficha no queda una animación activa.
