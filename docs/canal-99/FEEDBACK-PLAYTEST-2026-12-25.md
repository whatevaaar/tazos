# Feedback de playtesting de Canal 99

Fecha de la evaluación y aprobación del usuario — 25 de diciembre de 2026.

## Propósito para Claude

Emiliano está de acuerdo con las opiniones y prioridades de esta evaluación y pidió conservarlas en una rama para que Claude las lea. Este documento recoge observaciones, propuestas y límites de la prueba. La solicitud de esta entrega fue documental. Para implementar, usar el flujo por fases del HANDOFF.md y comprobar primero el estado actual del código.

Leer HANDOFF.md y assets/canal99/GUIA-ESTETICA.md antes de trabajar. Mantener la dirección artística aprobada.

## Cómo se probó

Se descargó el HTML publicado en https://tazos-sooty.vercel.app/ y se ejecutó localmente en Chromium con pantalla móvil emulada de 390 × 844 y entrada táctil mediante Playwright/CDP. Se jugaron dos programaciones hasta la eliminación y una parcial. Una sesión se interrumpió durante Mugre y Pelusa.

Los gestos fueron automatizados, con variaciones manuales de origen, distancia y dirección. En varios tramos se repitió un patrón de tiro. Esto permite evaluar flujo y estados visibles, pero limita las conclusiones sobre habilidad humana y dificultad. No fue una prueba en un teléfono físico ni una validación del comportamiento de red, instalación o actualización de la PWA. Tampoco se evaluó el audio de forma auditiva.

No se llegó a Tito, Rocco ni Profesor Desastre. La apertura del premio y el cierre de la colección tampoco se probaron. Sus cambios requieren evaluación posterior.

## Resultados observados

Las columnas numeran los dos recorridos terminados y el recorrido interrumpido, aunque este último ocurrió entre ambos.

| Programa | Recorrido terminado 1 | Recorrido terminado 2 | Recorrido parcial |
| --- | --- | --- | --- |
| Súper Pancho | Victoria 2–0 | Victoria 5–1 | Victoria 5–4 |
| Chicas del Apocalipsis | Victoria 6–1 | Derrotas 2–4 y 1–5 | Sin jugar |
| Capitán Mandíbula | Victoria 4–1 | Sin llegar | Sin jugar |
| Ultra Gallo Z | Derrotas 3–4 y 3–4 | Sin llegar | Sin jugar |
| Mugre y Pelusa | Sin jugar | Sin jugar | 3–0 en curso |

La primera programación terminó en Gallo y la segunda en las Chicas, después de agotar sus respectivas revanchas.

## Estética

Valoración subjetiva inicial — 8.5/10.

Canal 99 tiene identidad propia. Los comerciales ficticios y la ficción de una programación de sábado de 1999 son sus elementos más distintivos.

- Mugre y Pelusa tiene el escenario más logrado. La división del suelo corresponde a las dos torres y ayuda a comunicar la mecánica.
- El piso de las Chicas logra un buen equilibrio entre decoración y legibilidad.
- Mandíbula funciona temáticamente, pero los tazos con escudo parecen deslavados. Conviene representar el blindaje y su ruptura con más claridad.
- El piso de Pancho tiene demasiado contraste. El rojo y amarillo compiten con los personajes.
- Gallo funciona, aunque la repetición vertical de los rayos resulta evidente.
- El marco CRT, las líneas de barrido, EN VIVO y el logo 99 refuerzan la ficción.

La presentación entre programas resulta uniforme. Se propone dar a cada uno cortinilla, transición y tratamiento tipográfico propios, manteniendo la identidad general del canal.

El logo de Canal 99 observado era el diseño de barras de color. El HANDOFF describe el uso de la foto del elenco. Verificar la rama y el despliegue antes de concluir que falta integrar un asset.

## Dificultad

Valoración subjetiva inicial — 6.5/10.

Pancho funciona como introducción, pero en el primer encuentro los ocho tiros iniciales transcurrieron sin volteos. Un arranque así puede transmitir poca respuesta a alguien que acaba de aprender a jugar.

Gallo fue el encuentro más emocionante. Ambas derrotas fueron por un punto y hubo remontadas desde un 0–4. Cargar consume un tiro y genera una decisión interesante, aunque el beneficio necesita comunicarse mejor.

Preocupa la dificultad acumulada de cinco programas y la obtención de ocho diseños con posibles duplicados. Este cálculo es ilustrativo, no una medición del juego. Si cada intento tiene probabilidad independiente p de victoria y hay dos intentos por programa, completar cinco programas tendría probabilidad [1 − (1 − p)²]⁵.

| Victoria por intento | Completar cinco programas |
| --- | --- |
| 40% | 10.7% |
| 50% | 23.7% |
| 60% | 41.8% |
| 70% | 62.4% |

Las reglas, diferencias de habilidad y resultados correlacionados de las revanchas reducen la validez predictiva de esta simplificación. La propuesta inicial es apuntar a aproximadamente 40–50% de campañas completadas para un jugador intermedio y medirlo con jugadores. No rebalancear a partir de estos pocos recorridos solamente.

Simular campañas completas con reglas, poderes, revanchas y duplicados antes de estimar cuánto cuesta completar la colección. El harness de estilos de tiro descrito en el HANDOFF no cubre todo esto.

## Comerciales y poderes

Valoración subjetiva inicial — 7/10. Se probaron los cinco comerciales.

| Comercial | Observación |
| --- | --- |
| Pegatodo | Negó una captura rival. El efecto tiene consecuencias claras y útiles. |
| Rebobín | Permitió restaurar un tiro fallido y repetirlo. Favorece experimentar y corregir errores. |
| Relámpago | Mantuvo el turno después de un fallo. Útil, pero su experiencia se parece demasiado a Rebobín. |
| Dinamita | El tiro activado consiguió dos volteos. La prueba no permite atribuir ese resultado al poder. Su contribución se percibe poco. |
| Rayos X | Se combinó con carga de Gallo y no hubo volteos. Esto no demuestra que el poder falle, pero su precisión resulta poco visible y satisfactoria. |

Pegatodo, Rebobín y Relámpago permanecen activos hasta que se cumple su condición. Dentro de un programa suele haber poco incentivo para retrasar su activación. Revisar qué decisión se busca al guardarlos, considerando también que se pueden conservar entre programas.

Propuestas visuales y de sonido para explorar y validar con el juego en movimiento.

- Dinamita con una estela y una señal inequívoca del impulso extra.
- Pegatodo con chicle estirándose o una representación clara del tazo anulado.
- Rebobín con un rebobinado de VHS que permita entender la restauración.
- Rayos X con una indicación precisa del primer contacto previsto, verificando que aporte información frente al aro existente.
- Comerciales breves y saltables con animación, eslogan y locución exagerada. La duración sugerida fue de unos tres segundos. El audio es una propuesta, no una carencia auditiva comprobada.

No aumentar la duración obligatoria entre partidas sin comprobar el efecto sobre el ritmo.

## Reglas de los anfitriones

- Gallo necesita una descarga de carga más visible y un resultado fácil de interpretar. El tiro probado con carga y Rayos X no volteó tazos. No basta para concluir que cargar sea una mala estrategia.
- En la primera victoria contra las Chicas, la partida terminó sin salir de Lola. En otro intento Nina apareció al final, sin oportunidad de jugar bajo su efecto. Revisar la cadencia para que las tres tengan participación efectiva. La duración basada en cambios de turno puede interactuar con las rachas.
- Con Vicky se probó la opción Repetir y restauró el tiro. Así se queda dejó continuar.
- Mandíbula necesita distinguir escudos intactos, escudos rotos y tazos normales.
- Mugre y Pelusa ofrece decisiones espaciales interesantes desde el inicio gracias a sus dos torres.

## Problemas de interfaz observados

Valoración subjetiva inicial — 6/10.

| Hallazgo | Prioridad sugerida | Resultado esperado |
| --- | --- | --- |
| La guía antes de sintonizar muestra solo Pancho y Tito, pero después de jugar aparece una programación de cinco episodios. Se observó de nuevo al reiniciar. | Alta | Presentar los cinco episodios o comunicar claramente qué espacios aún se van a sortear. |
| Los mensajes de poderes reemplazan el texto del turno. Tras Pegatodo hubo que lanzar para comprobar que ya se podía jugar. | Alta | Mantener siempre visible quién actúa y separar las notificaciones de efectos. |
| El tutorial seguía ocupando una zona amplia de la cancha en varios programas posteriores. | Alta | Retirar consejos aprendidos y permitir consultar ayuda sin cubrir la partida. |
| En las Chicas, el HUD mostró a Vicky o Nina mientras la derrota nombró a Lola. Se reprodujo la atribución a Lola en dos derrotas. | Media | Usar una identidad consistente del equipo en resultados y reservar el nombre individual para la anfitriona activa. |
| El comercial cambia de posición al aparecer Cargar en Gallo. | Media | Mantener posiciones estables para las acciones comunes. |
| La elección de comerciales usa botones separados de sus ilustraciones. | Media | Hacer seleccionable la tarjeta correspondiente y mantener clara la confirmación. |
| El marcador y la regla activa se sienten pequeños en 390 × 844. | Media | Reforzar su jerarquía y verificar el ancho con textos largos. |

Se propone retirar el logo TAZOS de la esquina superior durante la campaña para dar espacio al rival, marcador y poder activo. Es una propuesta de composición a revisar visualmente.

En las Chicas se observó un cambio a Nina al concluir un intento, aunque el último tiro había sido de Vicky. Revisar la secuencia de actualización del HUD al terminar.

## Orden de trabajo acordado como recomendación

1. Rediseñar el HUD para comunicar turno, marcador, poderes y tiros restantes. Corregir primero los mensajes que ocultan el turno y el tutorial persistente.
2. Dar efectos visuales y de sonido propios a los comerciales y clarificar los estados disponible, activo y consumido.
3. Corregir la presentación inicial de la programación y revisar la cadencia de las Chicas y su identidad en resultados.
4. Crear cortinillas y transiciones individuales por programa.
5. Evaluar campañas completas con sus reglas y economía de premios. Combinar simulación con playtesting humano en teléfonos.

Antes de ajustar probabilidades, contrastar las hipótesis con más recorridos. Completar la evaluación de Rocco, Profesor y Tito, así como la entrega del premio.

## Verificación de futuras implementaciones

- Probar en móvil que el turno se entiende durante y después de cada poder.
- Comprobar que la programación mostrada corresponde a los episodios que se juegan.
- Verificar que las tres Chicas disponen de tiempo útil y que los resultados identifican consistentemente al equipo.
- Comparar capturas y juego en movimiento con las referencias artísticas existentes.
- Agregar regresiones para cambios de lógica y persistencia. Aplicar las verificaciones móviles y CI del proyecto.
- Actualizar HANDOFF.md con decisiones, estado y pendientes.
