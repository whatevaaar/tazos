# HANDOFF — VOLTEAZO (antes TAZOS)

> **Para cualquier asistente (Claude, ChatGPT u otro) que lea esto:** es la referencia viva del proyecto. Lee primero §1 (estado), §6 (Canal 99) y, si vas a generar o pedir imágenes, §4.1 y la guía estética de la campaña en [`docs/estetica/`](docs/estetica/) ([Canal 99](docs/estetica/canal99.md), [Club del Último Tazo](docs/estetica/club.md)). Las secciones 7, 8 y 10 son el brief histórico de la primera auditoría: sirven como contexto, pero ya no son el plan actual.

> **El nombre (28 dic 2026).** El juego se llama **Volteazo** y la pieza, **chapa**; TeleTazos es TeleChapas y el Club, El Club de la Última Chapa. Lo escrito antes de esa fecha dice «tazo» y se queda así: es la misma pieza. Por dentro tampoco cambia nada (`tazos.v1`, `tazo:added`, `Tazos.html`, el repo, la dirección web). Ver «Volteazo» en §6.

## 1. Proyecto

**Gen III · 28 dic 2026.** Refrescos Radioactivos ocupa 58–65. Consultar [ADR 0008](docs/adr/0008-aqua.md) y [guía visual](docs/estetica/refrescos.md). El límite PACKED sigue en 48 para campañas y tomas alternativas. Los sorteos generales usan el catálogo elegible.

**Club v2 · 27 dic 2026.** Esta actualización sustituye las condiciones de avance históricas de C1. Se exige al menos un volteo y saldo positivo en cada prueba. En la final se exige también victoria. Cero usa la apuesta de entrada para fijar su puntería durante esa mesa. Ver la enmienda del ADR 0005 y la guía de estética. La primera ceremonia queda registrada en `progress.club.once`. Al volver a aprobar se elige directamente una pieza después del sello.

Verificar con `npm run club`, `npm test` y la apertura en iPhone. En Chromium se reprodujo el recorte al restablecer la transformación 2D con DPR 2 y 3. Sigue pendiente confirmar el desencadenante en Safari físico.

- Repositorio: https://github.com/whatevaaar/tazos
- Producción: https://tazos-sooty.vercel.app/
- Últimos PR integrados:
  - #104 (vuelve la espera de 24 h del sobre gratis), #100 (dos Lolas: la chica de la gravedad se llama Itzel), #101 (diálogo del Profesor), #99 (maestrías, logros y ediciones), #98 (prettier sobre game.js) y #97 (la tarjeta de Canal 99 del inicio dice una vez qué programa retomas).
  - https://github.com/whatevaaar/tazos/pull/96 (fase 68: UI limpia en campaña, un dato, un lugar; menú ☰ en el encabezado y diálogos en tercio inferior). Ver «UI limpia (fase 68)» en §6.
  - #95 (álbum/colección): el álbum abre en «Mis tazos», agrupa copias por personaje, filtra por familia y acabado (`albumSlots` / `albumFinish` en `collection.js`), ordena, distingue tazos en relieve de huecos de cartón numerados, recuerda filtros y posición y señala las copias nuevas. Los exclusivos de Canal 99 tienen su propio filtro de acabado.
  - #94 (inicio animado): el inicio destaca tu lanzador (nombre, acabado, «Cambiar lanzador»), anima metal y sobre (con movimiento opcional), lleva una tarjeta de acceso directo a Canal 99 que retoma la programación o el programa a medias, y un dock con Álbum (barra de colección) y Sobre.
  - Antes: #93 (fase 67), #92 (fase 66), #82 (fases 62–65) y #91 (fix de Rapier).
- Integrada (#103): `fase-69-tito-jefe`, base `main`: Tito se siente jefe final (el repaso de tu sábado, lanzador metálico y la mejor puntería, show en vivo y Fin de transmisión que apaga la tele). Ver «Tito jefe final (fase 69)» en §6.
- Integrada (#107): `fase-71-revancha-tito`, base `main`: la revancha de Tito sortea mangas 1 y 2 nuevas (ver «Revancha de Tito con repaso nuevo (fase 71)» en §6).
- Integrada (#105): `feat/cortinillas-programa`, base `main`: cada programa de Canal 99 (menos Tito) tiene su cortinilla, su sting, su háptico y su corte a la mesa (ver «Cortinillas por programa (fase 70)» en §6).
- Integrada (#110): `fase-73-revancha-tito-azar`, base `main`: la revancha (la de Tito y la de cada programa) trae pila y azar del anfitrión nuevos, de una semilla propia. Ver «Revancha con pila y azar nuevos (fase 73)» en §6.
- Integrada (#108): `fase-72-rendimiento-materiales`, base `main`: el show de Tito (y todo Canal 99) vuelve a 60 fps en un tiro con la CPU a 4x, y tu tazo ya no se ve metálico un momento al cerrar una manga. Ver «Rendimiento y materiales (fase 72)» en §6.
- Integrada (#114): `refactor/f0-tooling`, base `main`: fase F0 del plan de refactor de la auditoría de calidad (26-dic): Prettier y ESLint en CI, devtools a `devDependencies`, CI sin doble disparo y con caché, capturas a `artifacts/` y `npm run balance:quick`. Sin cambios de comportamiento (`Tazos.html` idéntico byte a byte). Ver «Herramientas y CI (refactor F0)» en §5.
- Integrada (#115): `refactor/f1-caracterizacion`, base `refactor/f0-tooling` (apilado sobre F0): fase F1, tests de caracterización (guardados históricos, golden de campaña, recarga a mitad de tiro, límite de llaves de arte) y el arreglo del flake de `mobile.js` («reading 'translation'»). Ver «Tests de caracterización (refactor F1)» en §5.
- Integrada (#116): `refactor/f2-orden`, base `refactor/f1-caracterizacion` (apilado sobre F1): fase F2, orden del repo (herramientas a `tools/`, pruebas a `test/`, `art.txt`/`atlas.txt` a `assets/`), imports de `game.js` arriba, `rng.js` único, fuera `read.js` y `probe.js`, el gancho `__discs` fuera de producción, `balance:quick` en PRs y Vercel solo despliega `main`. Sin cambios de juego. Ver «Orden del repo, rng único y CI (refactor F2)» en §5.
- Integrada (#117): `repo/adr-reglas`, base `main`: reglas del repo con ADR y checker en CI. ADR 0003 (solo cuatro clases de `.md`, raíz con allowlist, tamaño de archivo con ratchet y tope del build) y ADR 0004 (cómo se escriben y hacen cumplir los ADR); `tools/check-repo.js` + `tools/repo-rules.json` (`npm run check:repo`, primer paso del CI). Se fusionaron y borraron `PLAN-MAESTRIAS.md` y los `.md` de `assets/`. Sin cambios de juego. Ver «Reglas del repo y ADRs» en §5.
- Integrada (#119): `arq/modos-progresion`, base `main`: [ADR 0005](docs/adr/0005-modos-de-progresion.md) (aceptada), la arquitectura de modos de progresión (Canal 99 y El Club del Último Tazo): contratos, qué no se abstrae, plan por fases M1–M12 y C1–C5, y las decisiones de gameplay del Club que faltan del PO. Sin cambios de código. Ver «Modos de progresión (ADR 0005)» en §5.
- Integrada (#128): `arq/m2-checker-modos`, base `main`: M2 del ADR 0005, que pasa a **aceptada**. Regla `modes` en `tools/repo-rules.json` y `tools/check-modes.js` (ids de modo solo en su `src/modes/<id>/`, imports de un modo solo por el registro `src/modes/index.js`, línea base de tokens con ratchet). Sin cambios de juego. Ver «Reglas del repo y ADRs» en §5.
- Integrada (#130): `arq/m5-game-sobre-motor`, base `main`: M5 del ADR 0005, `game.js` juega sobre el motor headless (`src/match/engine.js`). Sin cambio visual; la simulación de campaña se alinea a lo que hacía `game.js` (reconstruir antes de cada tiro, el giro de cámara siempre aplicado), así que el golden y `npm run campaign` se mueven a propósito. Ver «Motor de partida headless (M4 y M5, ADR 0005)» en §5.
- Integrada (#122): `ux/1-carga`, base `main`: UX-1, carga inicial rápida con avance real (hallazgo crítico de la auditoría UI). El HTML deja de llevar el arte y el wasm: `dist/a/` con archivos con hash (juego, Rapier y tres paquetes de arte), barra de carga real, Canal 99 y los frentes de Gen I/II diferidos tras el primer cuadro y precacheados para offline, escenarios PNG optimizados. Primer tiro en 4G (CPU 4x) de ~8.9 s a ~4.5 s. ADR 0006. Ver «Carga inicial (UX-1)» en §5.
- Integrada (#125): `arq/m3-llaves-arte`, base `main`: M3 (F5) del ADR 0005, llaves de arte sin choques (`src/artkeys.js`). Sin cambio visual ni de juego. Ver «Llaves de arte (M3)» en §5.
- Branch principal: main
- Integrada (#121): `ux/3-quick-wins`, base `main`: UX-3, arreglos rápidos de la auditoría UI (CTA fijas abajo en cortinillas, show de Tito y pausa; tutorial que no tapa la torre; contraste del chile en texto chico; «Tú pones»; copy de rendirse; copias numeradas; sobre en espera que responde; botones muertos que pasan a etiqueta; primer arranque con Calentar al frente). Ver «Arreglos rápidos de UI (UX-3)» en §6.
- Integrada (#129): `arq/m12-assets-por-modo`, base `main`: M12 del ADR 0005, assets por modo. Cada modo declara sus paquetes en `mode.assets` (`src/modes/<id>/index.js`), `tools/build.js` y el cargador los leen del registro, la puerta de cada modo (`con.calle`, `con.canal99`, `ready`/`ensure`) espera con avance, y el Club queda registrado con su paquete pendiente para C4. Se descarga lo mismo y en el mismo momento. Ver «Assets por modo (M12)» en §5.
- Integrada (#132): `arq/m7-encounter-format`, base `main`: M7 del ADR 0005, encuentros y formatos. `src/match/format.js` (`street`, `budget`, `mangas`, con `hud(m)`), `src/match/encounter.js` (`createMatch`), `src/match/opponent.js` (un solo `Opponent` y `speak`), los encuentros de Canal 99 y de la calle, y el registro sin Rapier. Sin cambio de juego ni de guardado (golden idéntico, con el hash). Ver «Encuentros y formatos (M7)» en §5.
- Integrada (#135): `arq/m10-pantallas`, base `main`: M10 del ADR 0005, pantallas parametrizables. `src/ui/screens.js` (`matchEndScreen`, `runSheet`, `rewardReveal`) con las vistas puras de cada modo (`src/modes/<id>/view.js`): `results()` y `aired()` son una sola pantalla de fin, y la hoja del Club (REPROBADO, APROBADO, reglas de la primera hoja, elegir un tazo) queda lista como contrato. Sin cambio visual (HTML idéntico). Ver «Pantallas parametrizables (M10)» en §5.
- Estado: CI verde, desplegado en Vercel. Instalable como PWA y jugable offline.
- Integrada (#164): `feat/logros-avisos-v2`, base `main`, reemplaza al PR #102 (cerrado sin mergear). Logros por modo (Calle, Canal 99 y Maestrías, con cuentas, récords y lo que falta para el siguiente sobre; las maestrías se abren por acabado y la edición conseguida se abre en el álbum) y el aviso de desbloqueo en los resultados de la calle y de Canal 99. Rehecho sobre el bus de progreso: sin cambios de balance, premios ni guardado. Ver «Logros por modo y aviso de desbloqueo» en §6.
- Integrada (#131): `arq/m6-bus-progreso`, base `main`: M6 del ADR 0005, bus de progreso (`src/progress/bus.js`): las maestrías y los logros se suscriben a lo que avisa cada modo (sin `if (m.canal)`), todo tazo entra al álbum por `grant` (idempotente con llave) y el guardado sube a v4 con los contadores de la invitación del Club (`matches.won`, `designs.new`, `runs.canal99`) y el buzón vacío. Sin cambios de juego. Ver «Bus de progreso (M6, ADR 0005)» en §5.
- Integrada (#133): `arq/m8a-modificadores`, base `main`: M8a del ADR 0005, el registro de modificadores (`src/match/modifiers.js`). Los escudos de Mandíbula y Pegatodo pasan a modificadores de Canal 99 (`src/modes/canal99/mods/`), y `createMatch` acepta `stake` y `extraMods`. Sin cambios de juego ni de guardado: el golden da idéntico, con el hash. Ver «Modificadores (M8a)» en §5.
- Integrada (#134): `arq/m9-presentacion`, base `main`: M9 del ADR 0005, presentación por temas. `cortinillas.js` pasa a `src/modes/canal99/themes.js` con la forma `Theme`, y `src/present/stage.js` aplica el tema (cortinilla, corte, piso, paleta) y conecta el motivo y su firma con los eventos del motor (solo `turn`, `round-end`, `early` y `end`). El Club podrá declarar sus temas y su CSS solo con datos. Sin cambio visible: las capturas de antes y después son idénticas. Ver «Presentación por temas (M9, ADR 0005)» en §5.
- Integrada (#137): `feat/c1-club-sin-pantalla`, base `main`: C1 del ADR 0005, El Club del Último Tazo sin pantalla. `src/modes/club/` (config, los cuatro examinadores con su regla, el intento con la apuesta total y el slot del guardado), `npm run club` con su gate de balance y `test/club.test.js` con los invariantes y el golden del Club. Nada lo abre desde el juego. Ver «El Club sin pantalla (C1)» en §5.
- Integrada (#138): `arq/m8b-modificadores`, base `main`: M8b del ADR 0005. El rebote de Rocco (`bank`), la gravedad de Itzel (`gravity`), el imán de Nina (`magnet`) y Vicky (`vicky`) pasan a modificadores de Canal 99, y los delegados de `canal.js` cuentan con la pila entera. Sin cambios de juego ni de guardado: el golden da idéntico, con el hash. Ver «Modificadores (M8b)» en §5.
- Integrada (#139): `arq/m8c-modificadores`, base `main`: M8c del ADR 0005. Las torres de Mugre (`towers`), las copias del Profesor (`copies`), la carga de Gallo (`charge`) y el tiro del anfitrión (`host`) pasan a modificadores, y `setup` marca la pila. Sin cambios de juego ni de guardado: el golden da idéntico, con el hash. Ver «Modificadores (M8c)» en §5.
- Integrada (#140): `arq/m8d-modificadores`, base `main`: M8d del ADR 0005. Dinamita, Rayos X, Relámpago y Rebobín pasan a modificadores y entran como `extraMods`, igual que Pegatodo. Sin cambios de juego ni de guardado: el golden da idéntico, con el hash. Ver «Modificadores (M8d)» en §5.
- Integrada (#141): `arq/m8e-modificadores`, base `main`: M8e del ADR 0005. Tito (sus mangas con el plan del sábado y sus comentarios) pasa a modificador, y `lines` queda conectado: `say()` pregunta primero a los mods (Tito, cada chica). Sin cambios de juego ni de guardado: el golden da idéntico, con el hash. Ver «Modificadores (M8e)» en §5.
- Integrada (#142): `feat/c3-club-expediente`, base `main`: C3 del ADR 0005, el expediente y las pruebas en vivo del Club del Último Tazo, detrás de `?club` hasta la invitación (C2). Expediente, hojas, ficha de cada prueba, REPROBADO/APROBADO con la credencial, elegir un tazo y la mesa del Club en `game.js`; el examinador pone a lo más 5 tazos (`rivalMax`). Ver «El expediente y la mesa del Club (C3)» en §5.
- Integrada (#145): `feat/c5-club-iniciacion`, base `main`: C5 del ADR 0005. El tazo del socio (id 57, «El Número Cero», familia «El Club») entra al catálogo con el acabado Eclipse (toma `@b`, render propio en `finishes.js`, #acabados con su fila); al aprobar entra al álbum por `grant(…, "club:eclipse")` una sola vez, y los socios con la deuda de C1 la cobran al entrar al Club. La iniciación (APROBADO, perforación, número, carpeta, revelado del tazo) y la credencial consultable desde el expediente. Ver «La iniciación y el Eclipse (C5)» en §5.
- Integrada (#143): `arq/m8f-estado`, base `main`: M8f del ADR 0005. La partida de Canal 99 deja `m.canal`: dice su modo (`m.mode`, `m.enc`), los contadores van a `m.fmt` y el estado de cada modificador a `m.mods[id]`. El guardado sube a v5, con el paso para la partida en la mesa y la que espera. Resultados idénticos; el hash de estado del golden cambia a propósito. Ver «Estado de la partida (M8f)» en §5.
- Integrada (#148): `arq/m11-progresion`, base `main`: M11 del ADR 0005. La cuenta de Canal 99 pasa de `state.canal` a su slot, `state.progress.canal99` (con `flags.told`), con `mode.save` y `upgradeTito` en `src/modes/canal99/save.js`; la programación es un `RunDefinition` (`run.js`). El guardado sube a v6. Resultados idénticos. Ver «Progresión de Canal 99 (M11)» en §5.
- Integrada (#166): `repo/adr-numeros-magicos`, base `main`: [ADR 0007](docs/adr/0007-sin-numeros-magicos.md) (aceptada), sin números mágicos. Regla de ESLint `tazos/no-magic-numbers` (`tools/eslint-numeros.js`) en `npm run lint`, con la línea base por archivo en `eslint-suppressions.json` (1593 literales en 59 archivos; solo baja con `npm run lint:prune`) y la regla `numeros` de `check:repo` (`tools/check-numeros.js`). Ejemplos extraídos sin cambio de juego: `LAUNCH` (lanzamiento, `src/match/physics.js`) y `ODDS` (probabilidades de sobre, `src/collection.js`). Ver «Reglas del repo y ADRs» en §5.
- Actualizado: 2026-12-28 (el dibujo sale de `game.js`, ver «El dibujo fuera de game.js» en §6; antes, Canal 99 sale de `game.js`, ver «Canal 99 fuera de game.js» en §6; antes, las pantallas salen de `game.js`, ver «Pantallas fuera de game.js» en §6; antes, tres arreglos de la pausa y las preguntas, ver «La pausa y las preguntas» en §6; antes, M11: la progresión de Canal 99; antes, C5, M8f, C4, C3, C1 y M8b–e, ADR 0005).

## 2. Visión de producto

Juego web de tazos inspirado en cómo se jugaba en las calles y los recreos de México durante los noventa y dosmiles.

Mobile-first vertical. Single-player inicialmente.

Queremos pocas mecánicas, extremadamente pulidas. El juego debe sostenerse sobre cuatro pilares:

1. **Habilidad.** Fácil de aprender, difícil de dominar. Que después de cien partidas seas genuinamente mejor lanzando.
2. **Físicas satisfactorias.** Sentir el peso, la inercia, el canto, la fricción y especialmente el impacto.
3. **Coleccionismo.** Desear conseguir todos los personajes y sus variantes.
4. **Riesgo.** Sentir nervios al apostar un tazo querido y satisfacción al ganar uno ajeno.

La fantasía es recordar lo que significaba llevar tus mejores tazos a la escuela.

## 2.1 Roadmap

Lo que queremos hacer, en orden. Al terminar algo, se borra de aquí y queda en §6. «Propuesta» marca lo que el dueño aún no decide. Actualizado el 28-dic-2026.

### Ahora, hacia el release

1. **App de iOS**: el proyecto, el guardado nativo y la compilación en Codemagic ya están (ADR 0010). Falta compilarla por primera vez y probarla en un iPhone con TestFlight.
2. **Release en la App Store**: privacidad, clasificación por edad y capturas.

### Después: pulir el Club

- **Cambista**: menos tratos y más fuertes. Pagar siempre duele, pero con una posible gran ventaja. Cada trato se explica en una frase y su efecto se nota en la mesa. La presentación ya está aprobada: dos tratos con miniatura, lo que recibes y las chapas que pierdes a la vista, y «No, gracias» con el mismo peso; faltan tratos y precios. Se simulan en `tools/club.js`: ninguno conviene siempre ni nunca.
- **Logros del Club**, visibles tras abrir la carta. Cambia el total de logros y sus sobres.
- Propuesta: filtro propio para el Eclipse en el álbum y bajar el paquete del Club al abrir la carta.

### Más adelante

- **Campaña de Mazmorra Infinita.** Empieza después del release y de terminar de pulir el Club. La Cofradía de la Última Luz desciende por la mazmorra hasta el corazón de Malgrath. El canon está en `docs/Lore/mazmorra-infinita.md` y las 32 piezas con sus dos caras ya existen. Falta diseñarla: qué la distingue de Canal 99 y del Club, reglas, premio y cómo se descubre.
- **Ícono a elegir**: usar una chapa de tu colección como ícono de la app.
- **App de Android.** El ícono ya está (`assets/marca/android/`); falta el proyecto. Al crearlo con `npx cap add android`, copiar `res/` sobre `android/app/src/main/res/`: usa los nombres de la plantilla y agrega el monocromo de los íconos temáticos. No pasar por `@capacitor/assets`: le mete 16.7 % de margen a cada capa y no hace monocromo. `play-512.png` es el de la ficha de Google Play. Se rehacen con `npm run icons`; medidas y fuentes, en `tools/icono-android.js`.

### Ideas por decidir

- **Mesa de ocho** como modo especial: cuatro por lado y máximo dos tiros por turno. Es la variante más pareja que se midió, pero alarga las partidas de 5.5 a 9 tiros.
- **Apertura**: con la regla actual, entre expertos quien abre gana cerca del 3%. Retomarla si se nota al jugar.
- Propuesta: **Rayos X, «Te marca dónde pegarle»**. Al ponértelo brilla el mejor borde de una chapa de arriba; si tu tiro cae cerca, se corrige hasta ahí, y si cae lejos no ayuda. Hoy quita un temblor que casi no pesa (−4 puntos al novato, −2 al aprendiz, 0 al experto; los otros suman hasta 11), así que no se regala. Se ajusta solo qué tan cerca cuenta como cerca. Meta: de +5 a +10 puntos para novato y aprendiz y casi nada para el experto, medida con `npm run campaign` antes de quitarlo de `RETIRED` (`src/modes/canal99/comerciales.js`).
- Propuesta: **Relámpago, dos turnos gratis** en vez de uno. Hoy es el regalo más flojo: +3 puntos al novato y nada a los demás.
- Al pausar con la pregunta de Vicky abierta, que vuelva a salir al continuar.

## 3. Reglas y decisiones de diseño

### Partida

- Se juega con una torre de tazos.
- Actualmente cada jugador aporta tres.
- Los tazos que volteas son tuyos.
- Si volteas alguno, vuelves a tirar, menos en el primer tiro de la partida: quien abre tira una vez y pasa el turno ([ADR 0009](docs/adr/0009-un-pulso-y-primer-tiro.md)).
- Si fallas, cambia el turno.
- Los tazos permanecen donde terminaron físicamente.
- Solo se vuelve a apilar por acuerdo mutuo.
- El lanzador siempre está protegido y queda separado de la apuesta.

### Modos

**De a mentís**
Partidas sin consecuencias sobre el inventario.

**De a devis**
Los tazos ganados y perdidos afectan permanentemente la colección.
Los primeros cinco ejemplares genéricos están protegidos para evitar que el jugador se quede sin poder jugar.

### Materiales

- Plástico regular.
- Plástico holográfico.
- Jumbo.
- Metálico.

Todos pueden utilizarse como lanzadores. El holográfico es una variante visual del plástico.

### Control

Un solo gesto táctil que permite controlar origen, inclinación, dirección y fuerza.

La zona superior permite girar la cámara. La inferior permite preparar y ejecutar el lanzamiento.

Buscamos un skill ceiling alto sin llenar la pantalla de sliders, botones y controles artificiales.

## 4. Identidad visual y colección

La dirección artística de los personajes ya está aprobada. Preservarla.

Ilustraciones retro, colores intensos, contornos gruesos, personalidad noventera, tipografía integrada en cada tazo. Deben sentirse como objetos físicos coleccionables.

### Generación I

**Críptidos**
- Yeti
- Chupacabra
- Hombre Polilla
- Pie Grande

**Invasores extraterrestres**
- El Gris
- Marciano
- Reptiliano
- Parásito

**Mitología griega**
- Minotauro
- Medusa
- Cíclope
- Cerbero

Las rarezas existen internamente. Preferimos que se descubran orgánicamente, sin etiquetas explícitas de rareza.

El Yeti holográfico debe ser excepcionalmente raro.

Hay sobres gratuitos de tres tazos cada 24 horas. `?prueba` en la URL se salta la espera para pruebas y playtesting.

Por ahora no queremos niveles, experiencia, monedas ni progresión artificial.

### 4.1 Arte generado y cómo pedir imágenes nuevas

Las imágenes nuevas se generan con ChatGPT y se integran aquí. Las guías estéticas viven en `docs/estetica/`, una por campaña (ADR 0003, enmienda del 26-dic). **La fuente de verdad estética de Canal 99 es [`docs/estetica/canal99.md`](docs/estetica/canal99.md)**: tabla de poses A/B por programa, construcción del frente, reglas de la segunda toma lenticular y checklist de entrega. Consérvala y actualízala cuando se apruebe un estilo nuevo; no la reemplaces. Qué archivo va con qué programa y qué revisar al integrarlo está abajo, en «Integrar arte» (antes `assets/canal99/INTEGRACION-ASSETS.md`).

**El Club del Último Tazo (implementado: C1–C5 y C2).** Dirección de arte en [`docs/estetica/club.md`](docs/estetica/club.md). La guía temporal de preproducción (`docs/preproduccion/club-integracion.md`) se borró en C2, con su excepción de `markdown.temporary`: el contrato de experiencia, las piezas construidas en código y los casos de prueba ya están implementados y documentados (secciones C1, C3, C4, C5 y C2 de §5 y sus enmiendas en el ADR 0005). Lo que seguía vigente pasó aquí:

- **El arte entregado** (`assets/club/`, 30 archivos, todos bajo 600 KB; el mayor, `fichas/fortuna.webp`, 301 KB). Medidas de la spec, que `test/club-themes.test.js` comprueba: `floors/{id}` y `floors/admision` 1024×1024 sin alfa, repetibles y con el centro de bajo contraste; `bordes/{id}` atlas RGBA 1024×1024 de cuatro esquinas; `fichas/{id}` 1024×1280 con alfa (busto fuera del círculo); `fronts/{id}` y `eclipse/{id}` 320×320 RGBA, mismo pivote y contorno; `papel/{marfil,carpeta,forro}` muestras repetibles 512×512; `carta/lacre` 512×512 con alfa, sin sombra proyectada (C2 lo parte en dos con recortes complementarios); `marcas/{id}.svg` y `identidad/cerradura.svg` como grupos editables (copiados a `arte.js`). **Sin usar todavía:** `fronts/`/`eclipse/` de Coleccionista, Fortuna y Quebranto (solo Cero tiene tazo, C5).
- **Cómo pedir arte nuevo del Club:** ilustraciones maestras por capas de al menos 1536×1536, con aire alrededor del busto, y dos PNG RGBA de 412×412 por pareja A/B antes de convertir (como Canal 99). El mismo dibujo en ficha y tazo; no regenerar al personaje por separado. Texto, cifras, sellos, folios, pliegues, sombras y campos de credencial se dibujan en ejecución: ninguna pantalla completa se entrega aplanada ni lleva datos personales. Para cada entrega, registrar ruta, medidas, alfa, revisión visual y peso en el paquete del Club.
- **Propuestas que siguen abiertas** (decide el PO): el Eclipse de los otros tres examinadores (validado solo con Cero), los rangos más allá de los cuatro de `REWARD.ranks`, el escenario desbloqueable, las recompensas de repetir el Club siendo socio (§6 B8) y dos pruebas de aspirantes en la sala de admisión antes de los examinadores (si se hacen, en la misma sala, con fichas anónimas de distinto folio).
- **Revisión pendiente de la spec:** las mesas sin costuras en una cuadrícula 2×2, ninguna región opaca fuera de los discos de `fronts/` y `eclipse/`, y una pasada a tamaño móvil con sonido, hápticos y animaciones desactivados de punta a punta (carta → expediente → cuatro pruebas → iniciación).

Reglas que valen para cualquier pedido:

- Siempre adjuntar un tazo existente como referencia de estilo: caricatura retro de finales de los 90, contornos negros gruesos, colores saturados, sombreado plano con semitono.
- **Tazos y lenticulares:** PNG RGBA de 412 × 412, círculo centrado y exterior transparente. La toma B se pide en el mismo chat, adjuntando la A: mismo círculo, aro, título y centro; solo cambian la pose y el entorno. Nunca hornear franjas ni las dos poses juntas, porque el juego alterna las tomas. En el juego se convierten a WebP de 320 px (`fronts/` = A, `flips/` = B, mismo nombre).
- **Pisos o escenarios:** PNG de 1024 × 1024, vista cenital estricta, repetible sin costuras, centro tranquilo y de bajo contraste (ahí van los tazos), detalle hacia los bordes, nada con volumen, sin personajes, texto ni logos. Son solo imagen: nunca geometría ni colisiones.
- **Marcas o logos:** PNG RGBA de 512 × 512, fondo transparente y la tipografía integrada al dibujo.
- **Repo:** `.gitignore` ignora `*.png`, pero `assets/**` tiene excepción, así que el arte nuevo se sube normal.

Inventario de Canal 99 (rama de la fase 61):

| Carpeta | Contenido | Estado |
|---|---|---|
| `assets/canal99/fronts`, `flips`, `backs` | Lenticulares A/B de los ocho exclusivos y reverso compartido (WebP) | En el juego |
| `assets/canal99/escenarios/` | Originales PNG de 1024 px de los ocho pisos (pancho, mugre, chicas, mandibula, rocco, profesor, gallo, tito) | Conservar como fuente |
| `assets/canal99/floors/` | Los mismos pisos en WebP de 768 px (~100–190 KB c/u), importados en `art.js` como `floors` | En el juego (fase 61): `stage()` en `game.js` los dibuja como mosaico en el mundo, de 10 unidades con el centro en la pila, girando con la cámara y oscurecidos hacia los bordes. Si una imagen falta o no cargó, sale la banqueta |
| `assets/canal99/marcas/` → `ads/` | Las cinco marcas: PNG de 512 px como fuente y WebP de 256 px en `ads/`, importadas en `art.js` como `brands` | En el juego (fase 61): corte comercial |
| `assets/canal99/conmemorativo/` | `canal-99-A.png` (foto del elenco, también logo del canal) y `canal-99-B.png` (estalla la señal), PNG de 412 px como fuente | En el juego (fase 61) como ID 56 «Elenco de Canal 99»: WebP de 320 px en `fronts/canal-99.webp` y `flips/canal-99.webp` |

Decisión de arte: la banqueta y el círculo de gis son de las retas de barrio. Cada programa de Canal 99 tiene su propio escenario.

#### Integrar arte

Desde el ADR 0003 no hay `.md` sueltos junto al arte: lo vigente de `assets/canal99/INTEGRACION-ASSETS.md`, `assets/gen1/README.md` y `assets/gen2/README.md` quedó aquí (sus pendientes de integración ya están hechos y se descartaron).

- **Pisos de Canal 99:** el archivo se llama como el `ep` del programa (`m.canal.ep` en `canal.js`): `escenarios/<ep>.png` como fuente y `floors/<ep>.webp` en el juego. Solo imagen, nunca geometría ni colisiones; el área de juego queda legible y las marcas de reglas van encima del piso.
- **Marcas ficticias:** se dibujan con *contain*, conservando proporciones y transparencia. No cambian mecánicas.
- **Logo de Canal 99:** es la toma A del conmemorativo (`conmemorativo/canal-99-A.png`), tal cual; no se duplica ni se redibuja. La toma B es solo para el lenticular.
- **Gen I (IDs 12–23) y Gen II (IDs 24–47):** frentes WebP RGBA de 294 × 294, recorte circular centrado, y un reverso por familia (`assets/gen1/backs`, `assets/gen2/backs`) que comparten sus ocho integrantes y no revela criatura, material ni rareza. Los acabados se aplican encima del arte: nunca una textura por material. `assets/gen*/manifest.json` (rutas relativas a su carpeta) es la metadata de la entrega; el juego no lo lee, importa los WebP en `art.js`.
- **IDs:** solo se agregan al final. La familia de cada ID sale de la tabla fija `roster` de `collection.js`, nunca de una fórmula, para que una generación nueva no mueva un tazo guardado de página.
- **QA al integrar:** carga y sin costuras con repetición 2 × 2 (pisos); contraste de tazos y controles en móvil (Pancho y Chicas tienen marcas centrales fuertes); halos de recorte de las marcas sobre fondo claro y oscuro; alpha y encuadre sobre el cilindro; el fallback de un asset ausente sigue funcionando; sobres, álbum, inspección, render 2D/3D y colecciones guardadas; `npm test` y el recorrido móvil.
- **Paquete de carga (UX-1, ADR 0006; desde M12 lo declara cada modo):** la carpeta decide cuándo baja cada WebP (`assets.grupos` en `src/modes/<id>/index.js`): `assets/canal99/` y `editions.webp` van a `canal` (Canal 99); los frentes de cualquier `assets/genN/` y los reversos de Gen II en adelante, a `calle` (la calle); `assets/club/`, a `club` (pendiente hasta C4); lo demás (banqueta, atlas, reversos de Gen I), a `inicio`, lo único que espera un jugador nuevo. Una pantalla nueva que muestre tazos que el jugador no tiene o arte de Canal 99 se envuelve en la puerta de su modo, `con.calle`/`con.canal99` (`src/activos.js`).
- **Tamaño:** ninguna imagen versionada pasa de 600 KB (ADR 0003). Los PNG fuente de 1024 px se guardan optimizados (paleta o `oxipng`/`pngquant`); desde UX-1 los ocho escenarios son PNG de paleta optimizados con oxipng (mandíbula, profesor, mugre y rocco sin un píxel distinto; `gallo.png`, que era el único en color verdadero, pasó a paleta de 256 colores como los otros siete: de 2.2 MB a 851 KB, sin diferencia visible). `gallo.png` sigue en la línea base (850 635 bytes) y solo puede bajar.

## 5. Arquitectura técnica

- JavaScript ES Modules.
- Three.js para renderizado 3D.
- Canvas 2D como fallback.
- Rapier 3D para simulación física.
- Web Audio para efectos.
- localStorage para persistencia versionada.
- esbuild: `Tazos.html` autocontenido (pruebas, se abre sin servidor) y `dist/`, un HTML liviano con el juego, Rapier y el arte en archivos con hash (UX-1, ADR 0006).
- PWA: manifest, íconos y service worker con caché offline.
- Playwright para pruebas móviles.
- GitHub Actions y Vercel.

### Estructura del repo (desde F2; reglas desde el ADR 0003)

```
/                 solo lo que tiene que estar ahí (root.allowed en
                  tools/repo-rules.json): index.html, sw.js (su scope),
                  manifest.webmanifest, package.json/lock, configs (eslint,
                  prettier, vercel, sonar, git), README.md y HANDOFF.md. Más
                  root.exceptions (lista que solo se achica; desde M1 solo
                  game.js, art.js, editions.webp e install.js)
src/              módulos del juego (los importa game.js; esbuild los
                  empaqueta). collection.js, mastery.js, rng.js, save.js,
                  artkeys.js, hud.js y ui.js; desde UX-1: cargador.js (va en
                  línea en <head>), activos.js y carga.css (el loader)
src/match/        la partida: engine.js (motor headless), rules.js,
                  physics.js, flight.js, gesture.js y camera.js
src/modes/        el registro (index.js) y un directorio por modo, cada uno
                  con su index.js (por ahora, sus assets): canal99/ (canal.js,
                  themes.js, match.js), calle/ (rivals.js) y club/
src/present/      stage.js: aplica el Theme de un encuentro (M9)
src/render/       discs.js, finishes.js, materials.js, masks.js (generado por
                  tools/masks.py), pack.js y compare.js (#acabados)
src/fx/           effects.js, clips.json, haptics.js, haptic-drivers.js y
                  haptic-patterns.js
assets/           arte: .webp por generación, art.txt y atlas.txt (blobs base64
                  que build.js decodifica a WebP en el paquete inicio);
                  assets/club/, arte del Club en preproducción (aún fuera del
                  bundle)
test/             *.test.js (node --test) y test/fixtures/ (guardados, golden)
test/e2e/         Playwright sobre Tazos.html: mobile.js y caracterizacion.js;
                  carga.js sirve dist/ por HTTP (carga, offline, service worker)
tools/            herramientas de desarrollo, nunca van al bundle: build.js,
                  balance*.js, sabados.js, duels.js, campaign.js, e2e.js,
                  ci-partes.json, check-*.js, icons.js, perf.mjs, cuadros.mjs,
                  medir-carga.mjs, masks.py
docs/adr/         decisiones de arquitectura
docs/estetica/    guías estéticas, una por campaña (canal99.md, club.md)
```

Regla (desde el ADR 0003): un módulo nuevo que importa el juego va en `src/`, no en la raíz (desde M1 solo quedan en `root.exceptions` `game.js`, `art.js`, `editions.webp` e `install.js`); si solo lo corre un desarrollador o el CI, va a `tools/`; si es prueba, a `test/`. `npm run check:repo` lo hace cumplir.

### Archivos principales

| Archivo | Responsabilidad |
|---|---|
| game.js | La mesa: orden del dibujo (`render`), tiro, turnos, el dedo y qué pantalla sigue |
| src/match/physics.js | Simulación física, colisiones e impulsos |
| src/match/gesture.js | Interpretación del gesto táctil |
| src/match/camera.js | Rotación y seguimiento |
| src/render/discs.js | Renderizado Three.js |
| src/render/view.js | La cámara sobre la mesa: tamaño, escala, centro y giro; `project`, `floorX`/`floorZ`, `fit` y `follow`. Un solo objeto que cambia en su lugar |
| src/render/table.js / src/render/flat.js | Bajo los tazos: banqueta, pisos, círculo, muros, luz y sombras; y el tazo en Canvas 2D cuando no hay WebGL |
| src/cuadro.js | El trabajo de cada cuadro: `adelanta` (el mundo del próximo tiro, por partes), `firma` (no redibujar lo que no cambió) `reparte` (pausa y cámara lenta del golpe) y `compas` (lo que avanza por cuadros). Ver «Rendimiento en iPhone» |
| src/render/hand.js | Dónde espera la chapa que se va a tirar, la tuya y la del rival |
| src/medidor.js / src/ui/medidor.js | El medidor oculto: las cuentas y el informe, y su cuadro en pantalla |
| src/render/aim.js / src/render/sparks.js | Encima: la guía, los medidores, el rebote, el pin y el blanco; y el polvo, los «+1» y las marcas, con su bucle |
| src/render/faces.js | La cara de cada tazo por llave de arte, con las marcas de Canal 99, y su reverso |
| src/render/finishes.js / src/render/materials.js / src/render/masks.js | Acabados, impresión de caras y atlas de máscaras (`masks.js` lo genera `tools/masks.py`) |
| src/render/pack.js | Sobres: caída y apertura |
| src/match/flight.js | Detección de reposo |
| src/match/rules.js | Turnos, capturas y comportamiento de la CPU |
| src/modes/calle/rivals.js | Rivales de la calle |
| src/collection.js | Inventario, sobres y rarezas |
| src/mastery.js | Maestrías, logros y ediciones |
| src/match/engine.js | Motor de partida headless (M4, ADR 0005): mundo, `throw`/`fire`/`step`/`settle`, `cpu`, `uncovered`, eventos; sin DOM, three.js ni reloj. Lo usan `game.js` (M5) y `tools/campaign.js` |
| tools/pulse.js | Cuánto de un tiro es la mano y cuánto el temblor, con el gesto real (ADR 0009); lo usan `balance` y `balance:quick` |
| src/match/format.js | Formatos de partida (M7): `street`, `budget` y `mangas`; cuentan los tiros, cierran la partida (`after`), `result` y la vista del HUD (`hud`). Puro |
| src/match/encounter.js / src/match/opponent.js | `createMatch(encounter)` y la forma de un encuentro (M7); el `Opponent` único de la calle y Canal 99 y `speak`. Puros |
| src/match/modifiers.js | Registro de modificadores (M8a): `HOOKS`, `problems`, `use`, `stack` y `emitted`. Puro |
| src/modes/canal99/match.js | Las reglas de Canal 99 que todavía no son modificadores, como hooks del motor (un solo adaptador sobre `canal.js` hasta M8d–e): Relámpago, Rebobín, Rayos X, Dinamita, el comercial y el reloj del programa; el registro lo expone como `modes.canal99.rules` |
| src/modes/canal99/mods/ | Los modificadores de Canal 99 por id (M8a: `shields` y `pegatodo`; M8b: `bank`, `gravity`, `magnet` y `vicky`; M8c: `towers`, `copies`, `charge` y `host`; M8d: `dinamita`, `rayos`, `refresco` y `rebobin`; M8e: `tito`); el registro los expone como `modes.canal99.modifiers` |
| src/modes/canal99/encounters.js / src/modes/calle/encounters.js | Un encuentro por programa (con `episode(t)`) y uno por rival de la calle (M7) |
| src/save.js | Guardado: carga, migraciones v1→v3, reparación, respaldos y modo seguro (lógica pura, F4) |
| src/hud.js / src/hud-css.js | El encabezado de la mesa (UX-2), uno solo para la calle y Canal 99: `street` y `onAir` arman la vista (turno, marcador, cuenta, poder) y `paint` la pinta sin saber el modo; la pausa pendiente al caer el tazo (`pause`/`take`); el globo del poder en pantallas bajas (`globo`, UX-4), y su CSS (`main.mesa`) |
| src/artkeys.js | Llaves de arte (M3): `artKey`/`parseArtKey`/`variant` (texto con un campo por parte, con aserción de rango), `tazoArt(d)`, `badge(d)` y `maskId`. Solo en memoria: el guardado no guarda llaves |
| src/ui/logros.js / src/ui/logros-css.js | La pantalla de Logros (`logrosPage`, `wireLogros`) y el aviso de desbloqueo de los resultados (`unlockNotice`); su CSS se inserta al final del body |
| src/ui.js / src/ui-css.js | Piezas de pantalla de UX-3: `novato` (primer arranque), asiento de la tarjeta de ayuda, acciones/etiquetas, sacudida del sobre, textos; la tarjeta de la pausa de todos los modos (`pausa`, UX-4); y el CSS de esas pantallas (se inserta al final del body al cargar, porque el build no empaqueta CSS suelto) |
| src/ui/home.js / src/ui/home-css.js / src/ui/settings.js | El inicio con «A jugar» (cada modo aporta su entrada: tarjeta y renglones; ver «El inicio con dos campañas»), la forma común de las tarjetas, y Ajustes |
| src/modes/club/portada.js / src/modes/canal99/css.js | La entrada del Club (qué dice en cada estado) con su papelería, y la identidad de Canal 99 en el inicio |
| src/ayuda.js / src/ui/ayuda.js / src/ui/ayuda-css.js | La mano que enseña a lanzar: qué falta aprender (puro), cuándo sale y se quita, y la figura en CSS. Ver «Primeros tiros» en §6 |
| src/modes/canal99/cuenta.js | Canal 99 contado para quien juega: `ultimo`, `falta` (qué pide tu último tiro) y `porque` (la primera línea del resultado). Puro |
| src/ui/album.js / src/ui/pack.js | El álbum con la vitrina, y el sobre con su reloj |
| src/modes/calle/hub.js | Las pantallas de la calle (`shell(host)`): la apuesta y su ritual, la reta, el resultado y la salida de la pausa |
| src/modes/canal99/hub.js | Las pantallas de Canal 99 (`shell(host)`): guía, corte, cortinillas, resultado, premio, despedida y pausa; la secuencia del sábado es la de `run.js` |
| src/modes/canal99/live.js / fin.js | El programa al aire (`live(host)`): qué sigue a cada tiro, patrocinadores, Vicky, la carga, las mangas; y la estática de Fin de transmisión |
| src/modes/canal99/canal.js | Canal 99: programación, reglas por episodio, Tito y premio (lógica pura) |
| src/rng.js | Azar con semilla (mulberry32) y cursor serializable (`draw`, `stream`, `seeded`): la única copia; la usan `canal.js`, `tools/campaign.js` y las pruebas |
| src/modes/canal99/themes.js | Canal 99: el `Theme` de cada programa (M9; era `cortinillas.js`): piso, cortinilla, corte, sting y háptico, más los sonidos de los comerciales; el CSS vive en index.html (dato puro) |
| src/present/stage.js | El escenario (M9, ADR 0005 §3.7): la forma `Theme` (`problems`), `createStage` (`intro`, `cut`, `cover`, `clear`, `play`, `on`), `look`, `styles` y los techos `ENTRADA`/`CORTE`. Sin DOM al importarse |
| src/fx/effects.js | Sonido: el AudioContext, que `listen()` despierta en cada gesto y al volver a la página |
| src/fx/clips.json | Muestras de audio |
| src/fx/haptics.js / src/fx/haptic-patterns.js / src/fx/haptic-drivers.js | Hápticos: servicio, catálogo y driver web/no-op |
| art.js / editions.webp / install.js | Siguen en la raíz (los toca UX-1 o fijan el scope): imports del arte, hoja de ediciones y aviso de instalación |
| assets/art.txt / assets/atlas.txt | Banqueta y tazos 0–11 (WebP en base64; van al paquete `inicio`) |
| src/cargador.js | Cargador (UX-1): en `<head>`, baja wasm, juego y paquetes con avance real y mueve la barra del loader |
| src/activos.js | Activos (UX-1): da a cada imagen su URL cuando llega su paquete, arranque por etapas, los paquetes de los modos tras el primer cuadro, la puerta de cada modo (`ready`, `ensure`, `puerta` y `con.<id>`, M12) y registro del service worker |
| src/carga.css | Estilo del loader (`#boot`) y de la puerta de un modo («Juntando los tazos…», `#sintoniza`) |
| index.html | Estructura y estilos |
| tools/build.js | Compilación de `Tazos.html` (autocontenido, con ganchos de prueba) y del sitio `dist/` (producción, sin ellos: HTML liviano y `a/` con hash) |
| manifest.webmanifest | Manifest de la PWA |
| sw.js | Service worker: precache de `./` y de todo `a/` (Canal 99 incluido), juego offline |
| tools/check-repo.js / tools/repo-rules.json | Reglas del repo (ADR 0003/0004/0005): `.md` permitidos, raíz, tamaños con línea base, tope del build, forma de los ADR e ids de modo (`npm run check:repo`) |
| tools/check-modes.js | Regla `modes` (ADR 0005, M2): ids de modo y de encuentro solo en su `src/modes/<id>/`, imports de un modo solo por el registro, línea base de tokens |
| src/modes/index.js | Registro de modos (ADR 0005 §3.1): el único módulo fuera de `src/modes/<id>/` que importa de un modo. `modes` (desde M12) lleva lo que cada modo declara; se importa también en Node (`tools/build.js`, pruebas) |
| src/modes/<id>/index.js | La declaración del modo: sus assets (M12: `grupos`, `usa`, `espera` y `llaves`), encuentros y reglas (M7), `themes` y, si quiere, `css` (M9) |
| tools/icons.js / icons/ | Generador y PNGs de íconos (180, 192, 512, adaptable) y la imagen al compartir; también el de la App Store y los de Android (`assets/marca/android/`, fuera del sitio) |
| tools/balance.js, tools/campaign.js | Arnés de balance y simulación de campañas (`npm run balance`, `npm run campaign`) |
| tools/balance-bloques.js, tools/balance-partes.js, tools/sabados.js | Los controles de balance por bloques, con su límite y su margen; quien los corre, enteros o por `--parte`; los sábados de Canal 99 que miden |
| tools/ci-partes.json, tools/check-ci.js, tools/e2e.js | Qué corre en cada parte del CI (ADR 0011), la regla que lo cuida y `npm run test:e2e` |
| src/render/compare.js | Página de revisión de acabados (`Tazos.html#acabados`, ver README) |
| test/*.test.js | Regresiones de lógica y físicas, acabados, sonido (`effects.test.js`), hápticos, maestrías, sobres, temas y escenario (`themes.test.js`, `stage.test.js`), rng |
| test/e2e/mobile.js | Pruebas de interacción móvil |
| test/e2e/audio.js | Regresión del audio que se apagaba (#162) con el AudioContext de Chromium espiado: menú, suspendido/«interrupted», ocultar y volver, cerrado, nada acumulado dormido, recarga a mitad de tiro, Sonido no/sí |
| test/e2e/pausa.js | UX-4: la pausa de la calle espera al caer el tazo y es la de Canal 99; el globo del poder a 390×660 |
| test/e2e/pausa-turno.js | Nada sigue corriendo detrás de una pantalla: el rival no tira en pausa, el resultado sale una vez y cada pregunta trae su texto |
| test/e2e/devis.js | De a devis de principio a fin: preparar, sellar, jugar entera y liquidar una vez |
| test/e2e/canal99.js / canal-mesas.js | Los momentos de Canal 99 (Vicky, Rebobín, copia, manga, desempate, premio, patrocinador), desde mesas a un tiro |
| test/e2e/dibujo.js | Lo que se pinta sobre la mesa, llamada por llamada al contexto 2D, y los parámetros de tiro de gestos fijos; contra `fixtures/golden/dibujo.json` (`--update` si cambia a propósito) |
| test/e2e/cuadros.js | Cuánto trabajo hace cada cuadro, contado y no cronometrado: reposo, apuntar, soltar, tiro y «+1»; y el medidor de Ajustes |
| test/e2e/sitio.js | `Tazos.html` por HTTP para las pruebas que recargan: por `file://` y con carga, Chromium pierde el `localStorage` al recargar en los contextos de prueba (18 de 83; por HTTP, ninguna). `test/e2e-paginas.test.js` no deja volver atrás |
| test/dom.js | DOM mínimo para probar en Node las pantallas que arman su HTML (`album-screen`, `pack-screen`, `home-screen`, `calle-hub`, `canal-hub`, `canal-live`) y un contexto 2D que anota (`faces`, `table`, `aim`, `sparks`) |
| test/e2e/carga.js | Carga del sitio (UX-1): primera descarga y diferidos, offline con Canal 99, actualización desde el service worker viejo (`test/fixtures/sw-viejo/`); desde M12, las puertas de los modos sin red y la espera de Canal 99 |
| test/e2e/inicio.js | El inicio y «A jugar» en 320×568 y 390×844: tarjetas, orden, tamaño, que quepan, el Club callado antes de la invitación y el teclado |
| test/welcome.test.js / test/e2e/bienvenida.js | Los sobres de bienvenida: quién, garantía, recarga y efectos; la pantalla desde una cuenta nueva |
| test/calle-repes.test.js / test/e2e/repetidos.js | Qué copias sobran para apostar, y el filtro de De a devis en pantalla |
| test/modes-assets.test.js | Assets por modo (M12): forma de la declaración, un paquete por WebP, la calle y Canal 99 como con UX-1, el Club fuera de `inicio` |
| test/saves.test.js, test/golden.test.js, test/artkeys.test.js, test/e2e/caracterizacion.js | Caracterización (F1): guardados, golden de campaña, llaves de arte, recarga a mitad de tiro |

### Desarrollo local

```bash
npm ci
npx playwright install chromium
npm test            # check:repo + test:unit + build + test:e2e
npm run check:repo  # reglas del repo (ADR 0003/0005): .md, raíz, tamaños e ids de modo, <1 s
npm run build
npm run lint        # ESLint
npm run format:check  # Prettier (npm run format para aplicarlo)
npm run test:e2e -- --parte a # una parte del CI (tools/ci-partes.json); sin --parte, todo
npm run balance:quick # ~1 min, solo local; npm run balance es la corrida completa, la del CI
```

`npm run build` (`tools/build.js`) genera `Tazos.html` (lo usan las pruebas; todo en línea, se abre sin servidor) y `dist/`, el sitio que publica Vercel: `index.html` (cascarón de ~230 KB, sin los ganchos de prueba, ver F2), `a/` (`juego`, `rapier`, `inicio`, `calle` y `canal`, con hash en el nombre), `sw.js`, `manifest.webmanifest` e `icons/`. `npm run icons` regenera los íconos a partir del tazo de Nessie.

### Consideraciones técnicas

- La simulación utiliza un timestep de 1/240.
- Existen impulsos adicionales calibrados sobre los contactos de Rapier para favorecer el volteo.
- La física todavía requiere evaluación crítica.
- El comportamiento de Lola es básico y utiliza el mismo motor físico.
- Existe guardado local de partidas e inventario.
- No existe backend ni sincronización cloud.
- PWA: `fullscreen`, vertical, `#0d1818`. El service worker solo se registra en https o localhost; con `file://` las pruebas no lo cargan.
- La caché del service worker se llama `tazos-<hash>`, con el hash del HTML compilado que pone `build.js` (el HTML nombra cada archivo de `a/` con su hash, así que cualquier cambio lo mueve). Cada deploy instala una caché nueva y borra la vieja; un archivo de `a/` que no cambió se copia de la caché vieja sin bajarlo. Quien ya instaló la app ve la versión nueva en la segunda apertura después del deploy.
- La primera visita de un jugador nuevo baja ~2.1 MB (brotli) antes del primer tiro y ~4 MB más en segundo plano (ver «Carga inicial (UX-1)»). Después carga al instante desde la caché.
- `vercel.json` sirve `sw.js` con `Cache-Control: no-cache` (no quitarlo: sin eso las actualizaciones se atrasan) y `a/*` con `public, max-age=31536000, immutable` (llevan hash; el service worker copia de la caché HTTP lo que la página ya bajó).
- `.gitignore` ignora `*.png` con excepción de `icons/*.png` y `assets/**/*.png` (arte), y `artifacts/`, donde `mobile.js` deja sus capturas (antes las dejaba en la raíz).
- SonarCloud exige 80% de cobertura en código nuevo y mide `test/*.test.js` (lcov de `node --test`), sin `game.js`. El código que corre solo en el navegador o solo es herramienta (incluidos `sw.js`, `src/cargador.js`, `src/activos.js`, `tools/icons.js` y `tools/build.js`) va en `sonar.coverage.exclusions`; `tools/balance.js`, `tools/campaign.js`, `tools/balance-quick.js`, `tools/perf.mjs` y `tools/medir-carga.mjs` quedan fuera del análisis.
### Herramientas y CI (refactor F0)

- **Formato:** Prettier con `.prettierrc.json` explícito (los valores por defecto de Prettier 3, que es lo que ya seguía el repo, y `endOfLine: auto` por `autocrlf` en Windows). `.prettierignore` deja fuera `index.html` (su CSS y texto van tal cual a `Tazos.html`), los `.md`, `assets/` y los datos. El commit que formateó los archivos que no pasaban (6, más `masks.js`, que se restauró después porque es generado y quedó en `.prettierignore`) está en `.git-blame-ignore-revs` (localmente: `git config blame.ignoreRevsFile .git-blame-ignore-revs`). Integrar con merge commit, no squash, para que el hash siga valiendo.
- **Lint:** ESLint 10, flat config (`eslint.config.js`): recomendadas, `no-unused-vars` y `no-undef` con globals de navegador para el juego, de Node + navegador para herramientas y pruebas (por `page.evaluate`) y de service worker para `sw.js`. Los hallazgos que tocan lógica no se arreglaron: llevan `// eslint-disable-next-line` con «Deuda F0» (`lastX`/`lastY` y `airTimer` en `game.js`, `show` en `canal.js`, el `null` inicial de `shot` en `campaign.js`).
- **Scripts:** `test` (= `test:unit` + build + `test:e2e`), `test:unit`, `test:e2e` (`mobile.js`, `caracterizacion.js`, `pausa.js` desde UX-4, `pausa-turno.js`, `primer-tiro.js`, `devis.js`, `canal99.js`, `ayuda.js`, `dibujo.js`, `carga.js`, `club.js`, `invitacion.js`, `inicio.js`, `bienvenida.js`, `repetidos.js`, `logros.js` y `audio.js`), `lint`, `format`, `format:check`, `balance:quick`.
- **`npm run balance:quick`** (`tools/balance-quick.js`): el mismo arnés de `balance.js` y `campaign.js`, mismas semillas, menos partidas (~1 min en local contra 20+ de la completa). La salida es determinista: compararla antes y después de un refactor dice si cambió algún número. Falla con los seis invariantes físicos y con chequeos de margen amplio (golpe limpio, lanzador, experto > novato, novato < aprendiz < experto en campaña, premio dentro de la programación); los umbrales afinados siguen en `npm run balance`.
- **Memoria de `npm run balance`:** no se acumula nada en la simulación de un hilo (`skill`/`duel` repetidos se quedan en ~120 MB de RSS). El pico (~0.8–1.1 GB) es el pool de workers de `campaign.js` (`availableParallelism() - 1`: 15 en una máquina de 16 hilos, cada uno con su Rapier WASM y su isolate de V8, ~45–50 MB cada uno). En CI (4 núcleos) son 3. Si molesta, limitar el pool (no cambia los números: cada job lleva su semilla y los resultados van en orden).
- **CI ([ADR 0011](docs/adr/0011-main-siempre-en-verde.md)):** PR y `main` corren lo mismo, en trabajos paralelos: `estatico` (reglas, lint y formato), `unit` (con cobertura), `build`, `e2e` y `balance` en partes (`tools/ci-partes.json`), `club`, `mascaras` y `sonar`. `regression` los junta y es el check que exige la protección de `main`. Un script nuevo de `test/e2e/` o un bloque nuevo de balance se asigna a una parte, o el CI falla. Artefactos: `Tazos.html`, las capturas de cada parte de e2e y las máscaras.
- **Vercel:** `esbuild`, `playwright`, `prettier` y `eslint` están en `devDependencies`. Vercel instala `devDependencies` por defecto (solo las omite si el proyecto define `NODE_ENV=production`), así que `npm run build` sigue teniendo esbuild.

### Un solo pulso y el primer tiro (ADR 0009)

Rama `feel/pulso-y-saque`. Decisión del dueño (28-dic): un pulso para todo el juego y sin doble turno en el primer tiro de la partida. El porqué y los casos (Vicky, Rebobín, cargas, Tito, Club, guardados), en el [ADR 0009](docs/adr/0009-un-pulso-y-primer-tiro.md).

- **Pulso:** `PULSE` en `src/match/rules.js`, σ = 0.03 + 0.30 · fuerza⁵ (antes 0.09 + 0.42 · fuerza³). Lo comparten el jugador y los rivales. No se toca para ajustar un modo: se mueve la puntería, la fuerza o la apuesta de sus rivales.
- **Regla:** `opened()` en `src/match/format.js` y la marca `m.opening`. El motor lo dice en `res.opening` y con el evento `opening`. Los textos compartidos (`REPEAT`, `NO_REPEAT`) viven ahí mismo.
- **Dificultad reajustada:** Calle: Lola cierra el rango de inclinación a 0.46–1 (antes 0.4–1.05) y Chuy apunta a 0.12 (0.15); Memo y Toño siguen igual. Canal 99: Tito apunta a 0.42 (0.55) y Rocco a 1.35 (1.15). Club: la mira del Coleccionista se mece menos (0.7, antes 0.93) y Cero apunta a 0.995 de la distancia a tu tazo (0.92), con un vaivén de 0.4 (0.36) a un compás propio de cada partida; sus perillas están en `MIRA` y `EMPUJE` de `src/modes/club/config.js`.
- **Los dos controles de Lola** («no arrasa al novato con rachas» y «deslizar recto sin mirar pierde») corren en hilos, en `tools/duels.js`: 4000 partidas cada uno, y si alguno sale sobre su límite sigue hasta 12 000 o 21 000 antes de decidir. Con la Lola de hoy eso da menos de 1 % de falsos rojos. Límites: 31 % y 43 %, lo que daba main antes de este cambio (27.7 % y 39.4 %, 1200 partidas) más el error de una muestra de 600. Lola quedó con inclinación de 0.43 a 1.025, a medio camino entre la de main y la primera de esta rama:

  | Lola | Rachas contra el novato | Deslizar recto le gana | Novato le gana | Aprendiz | Experto |
  |---|---|---|---|---|---|
  | Main, con el pulso y la regla de antes | 27.7 % | 39.4 % | 26.6 % | — | — |
  | La de main (0.4–1.05) con el pulso nuevo | 28.0 % | 45.7 % | 28.2 % | 57.3 % | — |
  | **La elegida (0.43–1.025)**, 13 700 partidas | 30.0 % | 42.2 % | 25.8 % | 54.8 % | 96.3 % |
  | La primera de esta rama (0.46–1) | 34.1 % | 36.8 % | 21.9 % | 48.9 % | — |

  Los dos se oponen: una Lola con menos rachas pierde más contra quien desliza sin mirar. Mover además su fuerza no abrió más margen.
- **Semillas independientes:** al repartir partidas en procesos, no basta con adelantar un poco la secuencia de `balance.js`: los procesos terminan jugando casi lo mismo y el margen de error sale falso. Así se midió mal a Lola la primera vez (se llegó a leer 35 % y 42 % para main). `duels.js` separa cada trabajo cien mil sorteos, mucho más de lo que gasta, y `test/duels.test.js` lo cuida. Los otros controles que viven cerca de su límite (novato por tiro, tiros de novato–Memo, aprendiz–Lola y experto–Chuy) van por ahí también, con los límites de siempre: con 40 o 200 partidas salían en rojo por azar. Los demás hilos (`campaign.js`, `club.js`, `pulse.js`) usan semillas de `rng.js` que no se traslapan
- **Medición:** `tools/pulse.js` tira con el gesto de verdad (del dedo a `engine.js`) y tres manos supuestas. `npm run balance` y `balance:quick` revisan cuánto pesa el temblor, que el experto quede por encima del bueno y que el segundo siempre tire.
- **Conocido:** entre manos buenas gana casi siempre quien va segundo. Es el precio de una regla sin excepciones; el volado reparte quién abre.

### Tests de caracterización (refactor F1)

Red de seguridad para F3 (motor de partida compartido), F4 (carga de guardados) y F5 (llaves de arte). **Desde F4** la parte de guardados ya no fija el comportamiento malo: ver «Guardado robusto (refactor F4)»; lo de abajo queda como registro de lo que había. Fijan el comportamiento de hoy, incluso el malo: los tests cuyo nombre dice «comportamiento actual (F4 lo arregla)» son los que F4 tiene que reescribir a propósito.

Desde F2 viven en `test/` (`test/fixtures/`, `test/e2e/`).

- **`saves.test.js` + `fixtures/saves/`:** once guardados por el arranque de `game.js` (un espejo de esas líneas; el primer test falla si el código del juego cambia y el espejo no). Formas históricas sacadas del git log: v1 (fase 6, partida a medias), v2 de la fase 7 (`rival` singular), v2 de la fase 12 (tres rivales, sin `timer` ni `albumSeen`), antes del álbum, Tito sin plan (antes de la fase 69) y la actual; más corrupto, sin `bag`, campos de más, campos de menos (sin `rivals`, `next`, `launcher`) y `version: 3`.
- **Comportamiento malo documentado para F4:** (1) sin `bag` el juego no arranca: revienta en `state.bag.map`, fuera del `try`, y la pantalla de carga se queda. (2) Un v2 con `rival` (fase 7) o sin `rivals` hace fallar `migrate` (`data.rivals[who]` sobre undefined): se juega con una cuenta nueva en memoria, «Sin guardado local», y la colección del jugador no aparece. (3) Corrupto o `version: 3`: en memoria y sin pisar el guardado, pero sin respaldo del blob y sin persistir nada de la sesión. (4) Un v1 o un v2 sin `timer` dejan el sobre gratis listo (`last = null`). Los campos desconocidos se conservan.
- **`golden.test.js` + `fixtures/golden/campaign.json`:** diez programas de `campaign.js` (los ocho shows, las tres manos y los cinco comerciales al aire) y un sábado completo, con semilla fija: ganador, tiros, volteos, tazos ganados, comerciales, mangas de Tito y un hash del estado final (mesa, posiciones, canal). F3 tiene que dar idéntico. `UPDATE_GOLDEN=1 node --test test/golden.test.js` lo regenera cuando un cambio de reglas o física es intencional (el diff del JSON va en el PR). La ruta de `game.js` no tiene golden headless (no se puede importar en Node); su equivalente es la recarga de abajo, que compara el tiro en vivo con su `replay()`.
- **`artkeys.test.js`** (hasta M3; desde M3 fija el contrato nuevo, ver «Llaves de arte (M3)»): evaluaba `mark`/`printId`/`art` tal como estaban en `game.js` y verificaba que el decodificado (`% 100`, `/ 1000`, `>= 10000`, `finishes.finish`, `edge`) seguía escrito igual. Todo el catálogo ida y vuelta sin choques; rango válido entonces: ids < 80, ediciones ≤ 4 (la hoja `editions.webp` es 2×2), marcas 0–5. Falla con margen: cuando ya no cabe otra familia de 8 debajo de 80 (hoy 57 + 8 = 65), hay que hacer F5 antes de agregar personajes.
- **`e2e/caracterizacion.js`** (corre en `test:e2e`, ~30 s): el arranque real de `Tazos.html` con los once fixtures; recargar en pleno vuelo (el tiro pendiente ya está guardado) da la misma mesa, capturas, turno y posiciones que no recargar; y la regresión del flake. Espera condiciones (escrituras al storage, el cartel de turno), sin `waitForTimeout`. Siembra el guardado solo si el storage está vacío: con una marca en `sessionStorage`, alguna recarga sobre `file://` volvía a sembrar el inicial.
- **Flake de `mobile.js` («Cannot read properties of undefined (reading 'translation')», intermitente desde #113):** `target_()` dibuja el blanco de Calentar con `!match`, pero al salir de una partida al menú `match` queda en null y el mundo sigue siendo el de la partida, con menos piezas, hasta el próximo `reset()`. El blanco sorteado al arrancar (índice 0–4) podía quedar fuera de rango y cualquier `render()` (un resize, el bucle de lentes) lanzaba. Arreglo: dibujar solo si la pieza existe. En el bundle cambia solo esa condición.
- Los tests unitarios nuevos tardan ~4.5 s en total.

### Orden del repo, rng único y CI (refactor F2)

Sin cambios de juego: el golden de campaña, los guardados, las llaves de arte y la recarga a mitad de tiro siguen verdes sin tocar sus expectativas, y `npm run balance:quick` da los mismos números que F1.

- **Estructura:** ver «Estructura del repo» arriba. Movidos con `git mv` (la historia sigue con `git log --follow`): `balance.js`, `campaign.js`, `icons.js` y `build.js` a `tools/`; los `*.test.js` y `fixtures/` a `test/`; `mobile.js` y `e2e/caracterizacion.js` a `test/e2e/`; `art.txt` y `atlas.txt` a `assets/`. `compare.js` se queda en la raíz porque `game.js` lo importa (`#acabados`). `tools/build.js` y `tools/icons.js` hacen `chdir` a la raíz, así que corren desde cualquier carpeta.
- **`masks.js`:** la huella `source` incluye la ruta de cada insumo, así que mover `art.txt`/`atlas.txt` (y cambiar esas rutas en `tools/masks.py`) la cambia. Se actualizó solo la línea `source`, con el mismo algoritmo de `fingerprint()`; los píxeles no cambian porque los insumos son los mismos bytes. `source` no va en el bundle (esbuild lo descarta).
- **Imports de `game.js`:** los 22 `import` (antes en 12 puntos del archivo, hasta la línea ~2300) están al inicio, en el mismo orden relativo: el orden de evaluación de los módulos es el mismo y el bundle sin minificar salió idéntico byte a byte.
- **`rng.js`:** mulberry32 tenía copias en `canal.js` (`draw`/`stream`), `campaign.js`, `golden.test.js`, `saves.test.js`, `mobile.js` y `e2e/caracterizacion.js`. Ahora hay una: `draw(box)`, `stream(box)` y `seeded(seed)`. `canal.js` reexporta `draw` y `stream` (`tv.draw` sigue igual). Playwright no puede importar dentro de la página, así que `mobile.js` y `caracterizacion.js` le pasan `draw.toString()` y la página lo reconstruye con `new Function`. `test/rng.test.js` compara la secuencia con la copia vieja en ocho semillas.
- **Borrados:** `read.js` (la lectura del tiro: zona, inclinación, fuerza y consejo). `game.js` lo dejó de importar en 12b9d5e, «Muestra una sola pista entre tiros y elimina la narración de fuerza e inclinación», una decisión de producto: reconectarlo cambiaría el juego. Se fue con sus cuatro pruebas de `physics.test.js`. `probe.js` (14 líneas de laboratorio sin referencias). Ambos siguen en la historia.
- **Ganchos de prueba fuera de producción:** `globalThis.__discs` (`discs.js`, lo lee `test/e2e/mobile.js`) lo quita `tools/build.js` del sitio con `define: { "globalThis.__discs": "undefined" }`: el minificador borra la línea completa. `Tazos.html` (lo que abren las pruebas) lo conserva; `dist/index.html` (producción) no. Para agregar otro gancho solo de pruebas: escribirlo como `globalThis.__algo?.…` y sumarlo a `TEST_HOOKS` en `tools/build.js`. **Se quedan en producción a propósito:** `?prueba` (saltar la espera del sobre: lo usa el playtesting sobre el sitio publicado, §4) y `#acabados` (la página de revisión de acabados del README). Quitarlos cambiaría lo que el dueño puede hacer en producción.
- **CI:** los unit tests son `test/*.test.js` (cualquier `*.test.js` nuevo en `test/` entra solo, en `npm test` y en la cobertura).
- **Vercel** usa `git.deploymentEnabled` en `vercel.json`. `**` desactiva todas las ramas, incluidas las que llevan diagonales, y `main` habilita producción. Los builds cancelados con `ignoreCommand` también consumen cuota.
- La marca `[preview]` ya no activa despliegues. Para probar localmente, ejecuta `npm run build` y sirve `dist/` por HTTP.
- **Bundle:** `Tazos.html` contra F1, sin minificar, cambia solo en dónde queda `draw`/`stream` (ahora en el módulo `rng.js`, antes dentro de `canal.js`; son declaraciones, así que da igual). `dist/index.html` además pierde la línea de `__discs`.

### Reglas del repo y ADRs (ADR 0003, 0004, 0005 y 0007)

Reglas verificables, declaradas en `tools/repo-rules.json` y revisadas por `tools/check-repo.js` (`npm run check:repo`, también dentro de `npm test` y como primer paso del CI, antes de lint y de los tests largos). Solo mira archivos versionados (`git ls-files`): `node_modules/`, `dist/`, `artifacts/` y lo que no está agregado no cuentan. Cada error dice la regla, el ADR y cómo arreglarlo. El porqué y cómo pedir una excepción: [ADR 0003](docs/adr/0003-reglas-del-repo.md) (y el [ADR 0005](docs/adr/0005-modos-de-progresion.md) para `modes`).

- **Markdown:** solo `README.md`, `HANDOFF.md`, `docs/adr/NNNN-titulo.md` y las guías estéticas `docs/estetica/*.md` (una por campaña; `assets/canal99/GUIA-ESTETICA.md` pasó a `docs/estetica/canal99.md` en la enmienda del 26-dic al ADR 0003). Lo demás va a este HANDOFF (estado, guías, pendientes) o a un ADR (decisiones). **Excepciones temporales:** un `.md` que solo hace falta mientras dura algo va en `markdown.temporary` con `path`, `motivo` y `retirar_cuando` obligatorios; el checker las imprime como recordatorio en cada corrida, falla si falta el motivo o la condición, o si el archivo ya no existe, y `--update-baseline` retira las de archivos borrados. Hoy no hay ninguna: la única que hubo, `docs/preproduccion/club-integracion.md`, se retiró en C2 con el Club implementado (lo vigente pasó a §4.1). En el PR del ADR 0003 se fusionaron y borraron `PLAN-MAESTRIAS.md` (→ §6, «Maestrías, logros y ediciones»), `assets/canal99/INTEGRACION-ASSETS.md`, `assets/gen1/README.md` y `assets/gen2/README.md` (→ §4.1, «Integrar arte»).
- **Raíz:** `root.allowed` (lo que debe vivir ahí), `root.dirs` (carpetas de primer nivel: `.github`, `assets`, `docs`, `icons`, `src`, `test`, `tools`) y `root.exceptions` (eran 26 módulos y datos del juego; desde M1 quedan 4: `game.js`, `art.js`, `editions.webp` e `install.js`). Un archivo nuevo en la raíz pone el CI en rojo. Un módulo del juego nuevo va en `src/`.
- **Tamaño con ratchet:** código JS/CSS/HTML/Python ≤ 600 líneas; pruebas en `test/` ≤ 800; cualquier archivo versionado ≤ 600 KB (614 400 bytes, texto contado con LF). Los que hoy no cumplen están en `size.baseline` con su tamaño actual: si crecen, CI rojo; si bajan, también, hasta fijar la marca nueva con `npm run check:repo -- --update-baseline` (reescribe el JSON, solo baja: quita lo que ya cumple o ya no existe y lo que salió de la raíz). Nada sube sin editar el JSON a mano en el PR. Al mover un archivo de la línea base (p. ej. a `src/`), se renombra su clave a mano con el mismo valor.
- **Bundle (desde UX-1, ADR 0006):** `npm run check:repo -- --bundle` (en CI, después del build): `dist/index.html` ≤ 400 KB (hoy ~230 KB), primera descarga (`index.html` + `a/juego` + `a/rapier` + `a/inicio`, sin comprimir) ≤ 6 MiB (hoy ~4.95 MB) y sitio completo (`dist/`, lo que precachea el service worker) ≤ 20 MiB (hoy ~14 MiB). El del sitio era 14 hasta el 29-dic: ya no cabía arte nuevo (quedaban unos 23 KB). El de la primera descarga no se movió, porque es lo que siente quien entra; en la app todo viene incluido. No es ratchet: el arte nuevo es contenido legítimo, pero al tope hay que decidir.
- **ADRs ([ADR 0004](docs/adr/0004-como-escribimos-adrs.md)):** `docs/adr/NNNN-titulo.md`, primera línea `# ADR NNNN · Título`, una línea `Estado:` (propuesta, aceptada, reemplazada por NNNN, obsoleta), números sin repetir. Cada regla de `repo-rules.json` cita su ADR, y ese ADR nombra a `tools/check-repo.js` en su sección «Verificación»; el checker lo comprueba.
- **Modos ([ADR 0005](docs/adr/0005-modos-de-progresion.md), desde M2; código en `tools/check-modes.js`):** un literal de cadena que es, **completo**, un id de modo o de encuentro (`modes.tokens`: `calle` con `lola`, `tono`, `memo`, `chuy`; `canal99` con `pancho`, `mugre`, `chicas`, `mandibula`, `rocco`, `profesor`, `gallo`, `tito`; `club` con `coleccionista`, `fortuna`, `quebranto`, `cero`) solo puede estar en `src/modes/<su modo>/`, `test/` o `tools/` (`modes.allow`). También cuenta la clase `c-<id>` en HTML, CSS o dentro de un literal. No cuentan los comentarios ni la prosa: «Te quedaste en cero», `"en la calle"` o `"assets/canal99/…"` no son el id. Además, un `import` de `src/modes/<id>/…` desde fuera de esa carpeta solo puede venir del registro `src/modes/index.js`, de `test/` o de `tools/` (por eso `game.js`, `src/hud.js`, `src/save.js` y `src/render/finishes.js` importan de `src/modes/index.js`). Lo que ya nombraba modos fuera de su carpeta está en `modes.baseline`, por archivo y por token, con el mismo ratchet que `size.baseline` (27-dic: `game.js` 17, `index.html` 73 —72 clases `c-<ep>` y `class="lola"`—, `src/collection.js` 8, `src/hud.js` 3, desde M12 `src/activos.js` y `src/cargador.js` ya no nombran el paquete `"calle"` y salieron). Si una fase quita un id de `game.js`, corre `--update-baseline`; si dos PRs bajan el mismo archivo, el segundo rebasea y lo vuelve a correr.
- **Números mágicos ([ADR 0007](docs/adr/0007-sin-numeros-magicos.md)):** un literal numérico en una expresión (fuera de `-1, 0, 1, 2, 100`, índices, valores por defecto, declaraciones, propiedades y tablas con nombre, y enteros en ángulos con `Math.PI`) es un error de `npm run lint` (`tazos/no-magic-numbers`, `tools/eslint-numeros.js`). `test/` y `src/render/masks.js` están exentos. Lo que ya había está congelado por archivo en `eslint-suppressions.json` (27-dic: 1593 en 59 archivos; `game.js` 612, `tools/balance.js` 160, `src/match/physics.js` 135): si un archivo suma uno, lint rojo; si baja, también, hasta `npm run lint:prune` en el mismo PR. Un archivo nuevo, cero. El tuning va en una constante o tabla con nombre en el módulo dueño (`LAUNCH`, `ODDS`). `check:repo` (regla `numeros`, `tools/check-numeros.js`) comprueba que el archivo solo congele esa regla y que cada clave exista: al mover un archivo, renombra su clave a mano.
- Línea base inicial (26-dic): `game.js` 5090, `index.html` 5220, `canal.js` 1257, `tools/campaign.js` 896, `tools/balance.js` 693 líneas; `test/physics.test.js` 2774 y `test/e2e/mobile.js` 1524 líneas; `assets/canal99/escenarios/` `gallo.png` 2 241 699, `mandibula.png` 639 152, `profesor.png` 632 879, `mugre.png` 624 561 y `rocco.png` 617 231 bytes.
- **Para las fases del refactor:** una fase que adelgaza `game.js` (F3, F4, F7…) tiene que correr `--update-baseline` y subir el JSON en su PR. Una que agrega un módulo lo pone en `src/` (o, con justificación, lo agrega a mano a `root.exceptions`).

### Mudanza a src/ (M1, ADR 0005)

- **Qué se movió** (`git mv` en un commit propio, sin tocar contenido; `git log --follow` sigue la historia): `rules`, `physics`, `flight`, `gesture` y `camera` a `src/match/`; `canal.js` y `cortinillas.js` a `src/modes/canal99/`; `rivals.js` a `src/modes/calle/`; `collection`, `mastery` y `rng` a `src/`; `discs`, `finishes`, `materials`, `masks`, `pack` y `compare` a `src/render/`; `effects`, `haptics`, `haptic-drivers`, `haptic-patterns` y `clips.json` a `src/fx/`. En la raíz quedan `game.js`, `index.html`, `art.js`, `editions.webp`, `install.js` y `sw.js`.
- **Solo rutas.** Imports del juego, `tools/`, `test/` y `test/e2e/`; `tools/masks.py` escribe y verifica `src/render/masks.js`; `.prettierignore` y `sonar-project.properties` con las rutas nuevas. `build.js` y `sw.js` no nombran módulos y no cambiaron.
- **`masks.js`:** la huella `source` incluye los bytes de `tools/masks.py`, así que cambiar su ruta de salida la mueve. Como en F2, se actualizó solo la línea `source` con el mismo algoritmo; los píxeles son los mismos bytes.
- **Línea base:** la clave `canal.js` pasa a `src/modes/canal99/canal.js` (mismo valor). Prettier parte en varias líneas los imports que con la ruta larga pasan de 80 columnas, así que tres archivos crecieron solo por eso y se subieron a mano: `game.js` 4937 → 4950 (tras UX-4), `test/e2e/mobile.js` 1524 → 1531 y `test/physics.test.js` 2772 → 2780.
- **Verificación:** `Tazos.html` minificado idéntico byte a byte; sin minificar, solo cambian los 22 comentarios de ruta de esbuild. Golden, unitarias, e2e y `balance:quick` iguales a `main`.

### Llaves de arte (M3)

- **Esquema.** La cara de un tazo se pide con una llave de texto (`src/artkeys.js`): `c<id>` para un personaje o `e<edición>` para una edición de maestría, más `+holo`, `+m<marca>` (1 escudo, 2 blanco, 3–4 torres, 5 escudo roto) y `@<toma>` (la toma A no se escribe). Ejemplo: `c7+holo+m4@b`. Reemplaza al entero empaquetado (80 + edición, +100, +1000 por marca, +10000 toma B), que chocaba sin avisar desde el id 80 (y un id ≥ 100 se leía holo). Una sola forma por cara: `parseArtKey` rechaza `c07`, `+m0` o `@a`, y lo que no sea llave lanza `RangeError` con el campo.
- **Variantes sin aritmética.** `variant(key, { take: "b" })` o `{ holo: false }`. Una toma nueva (la segunda imagen de Eclipse del Club, si no comparte la B) es una entrada más en `TAKES`; una marca nueva, subir `MARKS`. Los ids del Club (≥ 57, ≥ 80, ≥ 100) ya funcionan; la hoja `editions.webp` sigue siendo 2×2 (`artwork` lanza con una edición > 3).
- **Compatibilidad.** Las llaves solo viven en memoria (cachés de imágenes, texturas y URLs de miniaturas por llave): el guardado guarda tazos, no llaves, y el service worker cachea archivos. No hay migración. Con la carga diferida de UX-1 (`src/activos.js`) no se cruzan: las claves de activos nombran archivos; la llave de arte, la cara que `artwork` pinta con esas imágenes. `maskId` da `null` a las ediciones (sin máscara; antes 80 + edición, que también quedaba fuera del atlas).
- **Verificación.** Capturas antes/después del inicio, el álbum, una partida con holo, metal, las cuatro ediciones, las cinco marcas, reversos y un lenticular inclinado (WebGL y fallback 2D) y `#acabados` en ocho diseños y tres ángulos: idénticas píxel a píxel. Golden y `balance:quick` idénticos. `test/artkeys.test.js` fija el catálogo ida y vuelta con todas las tomas, ids ≥ 80, errores claros y que `game.js`, `discs.js` y `finishes.js` ya no tienen la aritmética. El gancho `__discs` de `mobile.js` compara llaves (`"c" + id`).

### Guardado robusto (refactor F4)

Todo lo que lee, migra, repara y respalda el guardado vive en `src/save.js` (lógica pura, sin DOM; se prueba en Node). Es el primer módulo del juego en `src/` (ADR 0003): no está en `root.exceptions`. `game.js` arranca con una línea, `let { state, store, warning } = loadSave(() => localStorage)`, y ya no migra por su cuenta: se fueron `collection.migrate`/`repository`, `tv.upgrade` (ahora `upgradeTito` en `src/save.js`) y el `albumSeen ??=` del arranque. `save()` de `game.js` no cambió.

- **Clave y versión.** La clave sigue siendo `tazos.v1` (el nombre es histórico; mudarla no aportaba nada y agregaba un punto de pérdida). El esquema va en `version`, que pasa a **3** (`VERSION` en `src/save.js`; `fresh()` ya nace en 3). M6 la sube a **4** (ver «Bus de progreso (M6)»).
- **Migraciones, un paso por versión** (`steps[v]` lleva de v a v + 1): **1→2** (fase 7) llegan los rivales y los tazos de Lola en una partida a medias se juegan de a mentís. **2→3** (F4) el `rival` singular de la fase 7 pasa a `rivals.lola`, y `timer` (ver decisión abajo). Después de los pasos, `normalize()` corre **siempre** (cualquier versión): valores por defecto seguros campo por campo en vez de tirar el guardado entero. Completa sin avisar: rivales que llegaron después (Chuy) o faltantes, `next` (> el uid más alto), uids que falten, `launcher` (si no apunta a un tazo tuyo, el primero protegido), `albumSeen` (lo que ya tienes cuenta como visto) y el plan de Tito anterior a la fase 69. Repara avisando («Se reparó tu guardado…»): `bag` ausente o ilegible (vuelve la colección inicial), tazos sin `id` válido (se quitan), un rival ilegible (uno nuevo), una partida en curso o un `canal` sin forma (se descartan). `migrate()` es idempotente.
- **Política de datos (nunca perder un guardado).** Antes de cambiar lo que hay en `tazos.v1` (migrar, reparar o empezar de nuevo), el texto crudo se copia **tal cual** a `tazos.backup.<fecha ISO>`. Un mismo texto se respalda una vez (recargar no los amontona) y se guardan los 5 más nuevos (`KEEP`). Si el respaldo no se puede escribir, `tazos.v1` no se toca y la sesión corre en memoria. Por caso:
  - Sin guardado: cuenta nueva; se escribe en el primer `save()`.
  - Ya en v3 y sin nada que completar: no se escribe nada al cargar.
  - Histórico (v1, v2 de cualquier fase): se respalda, se migra y se escribe ya en v3.
  - JSON corrupto, sin forma de guardado o `version` ilegible: se respalda, se empieza una cuenta nueva y se guarda (aviso «Tu guardado estaba dañado…»).
  - **Versión del futuro** (`version > 3`): se respalda y **no se pisa nunca**; se juega una cuenta nueva en memoria (`store = null`, aviso «…recarga para actualizar»). Así una pestaña o un service worker viejo no destruye un guardado nuevo.
  - Sin acceso al storage o cualquier error inesperado dentro de la carga: modo seguro, cuenta nueva en memoria, «Sin guardado local», y el error a la consola. `loadSave` no lanza nunca: ningún guardado puede dejar la pantalla de carga colgada.
  - Recuperar un respaldo a mano: en la consola, `localStorage.setItem("tazos.v1", localStorage.getItem("tazos.backup.<fecha>"))` y recargar.
- **Decisión de producto (para que la revise el PO): el sobre gratis de los guardados sin `timer`.** Antes de F4 un guardado sin `timer` (v1, o v2 del playtest sin espera, PR #44 → 8d9b15e) llegaba con el sobre **listo** (`last = null`) aunque hubiera abierto uno hacía una hora. Ahora es conservadora: `last` se respeta, así que quien abrió un sobre en las últimas 24 h espera lo que le falta, y solo quien nunca abrió uno (sin `last`) lo tiene listo. Para volver a la anterior basta con `d.last = null` en el paso 2→3.
- **Pruebas.** `test/saves.test.js` ya no tiene espejo del arranque: llama a `loadSave` (y un test verifica que `game.js` arranca así y que no quedan las migraciones viejas). Los cuatro «comportamiento actual (F4 lo arregla)» pasaron a fijar el correcto, más: respaldo creado, versión futura no se pisa (ni sin poder respaldar), idempotencia, ida y vuelta save → load, todos los históricos conservan colección, rivales, progreso de Canal 99 y partida, reparación campo por campo, poda de respaldos, modo seguro. El fixture `version-3.json` pasó a `version-futura.json` (`version: 99`), porque 3 ya es la actual. `e2e/caracterizacion.js` arranca los 11 en el navegador: todos sin errores, con el original respaldado; los históricos escriben su v3 con la misma colección; sin bag y corrupto avisan; el del futuro avisa y no escribe. `mobile.js` (recorrido del sobre) y `packs.test.js` cambiaron con la decisión del timer. Por la regla de tamaño (ADR 0003), `mobile.js` y `physics.test.js` no crecen: el caso de «espera lo que falta» vive en las pruebas unitarias y la ida y vuelta por storage en `saves.test.js`; la línea base bajó (`game.js` 5076, `canal.js` 1240, `physics.test.js` 2772).
- **Sin cambios de juego:** golden de campaña y `npm run balance:quick` idénticos a F2. El bundle (sin minificar) cambia solo en la persistencia: sale `migrate`/`repository`/`upgrade` y el bloque del arranque, entra `src/save.js`, y `fresh()` dice `version: 3` (más un renombre interno de esbuild, `steps2` → `steps3`, por el `steps` de `src/save.js`).
- **Riesgos.** (1) Revertir F4 deja a todos con guardados en v3, que el código viejo no lee: arrancaría en memoria con cuenta nueva **sin pisar** el guardado (no se pierde, pero se ve vacío). Un rollback tiene que conservar el lector de v3. (2) Quien tenga la versión anterior en caché del service worker y abra el juego después de que otra pestaña migró a v3 ve lo mismo hasta la segunda apertura. (3) Cada jugador existente gana un `tazos.backup.*` (unos KB) en su primera carga con F4.

### Modos de progresión (ADR 0005, aceptada)

[ADR 0005](docs/adr/0005-modos-de-progresion.md): cómo entra un modo nuevo (El Club del Último Tazo) como datos más sus módulos en `src/modes/<id>/`, con Canal 99 como primer consumidor migrado sin cambiar su comportamiento. Los contratos son `Encounter`, `Format`, `Modifier` con hooks, el motor headless, `RunDefinition`, `Theme`, las pantallas parametrizables, el bus de progreso con buzón y `state.progress[modeId]` con versión propia. El plan por fases y lo que choca con UX-1, UX-2 y UX-3 está en su §5; las decisiones de gameplay del Club que el PO tiene que cerrar, en su §6 (las del bloque A bloquean el inicio del Club). Hallazgo de peso: el arte del Club (~2.5 MB, ~3.3 MB en base64) embebido rompe el tope del build, así que el Club depende de la carga diferida de UX-1.

### Motor de partida headless (M4 y M5, ADR 0005)

La partida de `tools/campaign.js` (`play`: armar el mundo, turnos, tiro, pasos, volteos, reglas de cada show, Rebobín, Vicky, copias del Profesor, mangas de Tito, cierre) ya no es una copia: vive en `src/match/engine.js`, y las reglas de Canal 99 son hooks en `src/modes/canal99/match.js`. `campaign.js` quedó como el jugador modelado (manos, comerciales, banda de Rocco, marcas del Profesor, Vicky al fallar) más el reporte, y bajó de 896 a 747 líneas (línea base actualizada).

- **API** (detalle en las enmiendas M4 y M7 del ADR 0005): `open(m, { encounter, mods, on })`; por turno, `ready()`, luego `block`/`act` (`ad`, `charge`, `vicky`), luego `cpu()` o la intención del jugador, luego `throw(intent, rand) → params` (JSON, el `m.pending` de `game.js`), luego `fire(params)`, `step()` hasta `true` y `settle() → { who, ids, n, next, offers }`, más `refill()` cuando `next` es `"refill"`. Sin render, `run(params)` hace `fire`, los pasos y `settle`. Los eventos van por `on(type, data)`.
- **Estado:** `m` es JSON entre turnos. Reabrir un `m` guardado juega igual que reconstruir el mundo en ese punto. El motor no agrega campos a `m`: el golden calcula un hash de `m` entero.
- **Red de seguridad:** golden idéntico, `npm run campaign` (muestra completa) y `npm run balance:quick` iguales a `main` byte por byte, salvo la línea del tiempo. `test/engine.test.js` cubre eventos, determinismo, serialización, acciones y `fire` con mano y `yaw`. Con el golden, el motor tiene 100% de líneas cubiertas.
- **M5: `game.js` sobre el motor.** `game.js` ya no tiene `arena`, `rebuild`, `fire` propio, `step`, la física de `settle` ni `uncovered`: abre un motor por mesa en `reset()` (calle y Canal 99; Calentar es una torre de cinco en el mismo motor, sin foto de turno) y escucha sus eventos (`heard`): contacto, carga y Dinamita, rebote, chicle, `capture`/`miss` (`scored`: celebrar, volar, el anfitrión habla y se anota lo que `onAir` muestra) y lo que hizo el show (Rebobín, copia del Profesor). El render, la cámara, el hitstop, los efectos y la UI no cambiaron. Las acciones (`ad`, `charge`, `vicky`) van por `eng.act`. Las reglas de Canal 99 llegan por el registro (`rules99`; desde M7, `play(m)`). `game.js` bajó de 4950 a 4797 líneas.
- **Las cuatro diferencias de M4** se resolvieron hacia `game.js` (detalle en la enmienda M5 del ADR 0005): `fire` reconstruye desde `m.positions` antes de cada tiro; Rebobín graba al tirar (ya pasaba así en el juego, porque usar el comercial volvía a llamar a `turnReady`); el giro de `yaw` y la pieza en la mano se aplican siempre (reescribir la pose en Rapier no es gratis: cambia la simulación); la gravedad al tirar (equivalente). El golden y `npm run campaign` se movieron a propósito: los números quedan en el ruido de la muestra (tabla en el PR de M5).

- game.js empieza a concentrar demasiadas responsabilidades. Conviene modularizarlo conforme se implementen nuevas funcionalidades.

### Bus de progreso (M6, ADR 0005)

Contrato completo en la enmienda M6 del [ADR 0005](docs/adr/0005-modos-de-progresion.md). Lo que hay que saber para tocarlo:

- **`src/progress/bus.js`** (sin DOM, síncrono): `on(type, fn)`, `emit(s, event)`, `stat(s, key)`, `inbox(s)` y `grant(s, pieces, key?)`. Eventos de hoy: `match:end`, `run:complete` y `tazo:added`. El bus escribe sus contadores en `s.stats` antes de llamar a los suscriptores.
- **Cada modo avisa y anota lo suyo** en `src/modes/<id>/progress.js`: `ended(m, outcome)` arma los eventos y `logros` dice qué logros son del modo (`quests`) y cómo anota una partida (`match`) o una programación completa (`run`). `game.js` llama a `settleProgress(state, m, modos.<id>, outcome)` (`src/mastery.js`) al terminar una partida de calle o un programa (también al rendirse: las mangas de Tito ganadas cuentan) y guarda enseguida, antes de mostrar nada. Las maestrías son suscriptores del bus y anotan en el evento lo que se desbloqueó (`e.unlocks`, `{ text, edition }`); `settleProgress` lo junta en `m.unlocks`, que es el aviso de los resultados. La pantalla de Logros sale de `questsOf(id)` y de `logros.label`/`logros.records` de cada modo (ver «Logros por modo y aviso de desbloqueo» en §6).
- **Al álbum solo por `grant`**: sobres, sobres de logro, la reta, ediciones, premio y despedida de Canal 99. Con llave (`mastery:edition:<i>`, `canal99:tour:<id>`, `canal99:memento`, en `s.granted`) entrega una vez, aunque se pida otra vez tras recargar.
- **Guardado v4** (`VERSION` 4 en `src/save.js`; `fresh()` nace en 4): `stats`, `designs` (diseños que alguna vez entraron al álbum), `inbox` y `granted`. El paso 3→4 no escribe: `normalize()` los completa desde el historial. Decisión del PO: `matches.won` (rondas ganadas: calle contra la CPU, programas de Canal 99 y mangas de Tito) empieza en **0** para todos; `designs.new` cuenta los diseños del álbum, sin variantes ni acabados, **menos los de la colección inicial** (`STARTER` en `src/collection.js`: 0, 1, 2, 4 y 9), también en perfiles viejos: una cuenta nueva empieza en 0 y un perfil viejo cuenta lo que ganó. A un perfil que perdió un inicial no se le resta de más, y recuperarlo no cuenta (los iniciales cuentan como vistos en toda cuenta). `runs.canal99` sale de `canal.wins` (o de la maestría `tours`, la mayor). Respaldo antes de migrar y el guardado del futuro sin pisar, como en F4. Fixture nuevo: `v3-m5-maestrias.json`.
- **C2 (hecho):** `src/progress/conditions.js` (condiciones y buzón) y `src/modes/club/unlock.js` encolan la carta una vez; el Club la entrega en el inicio. Ver «La invitación al Club (C2)».

### Encuentros y formatos (M7, ADR 0005)

Lo que era `shows.<ep>` más `episode()` y el presupuesto de tiros de `canal.js` ahora es dato más un formato. Golden idéntico (con el hash de estado), `npm run campaign` y `balance:quick` iguales a `main` salvo el tiempo, guardados sin cambio de forma.

- **Format** (`src/match/format.js`): `makeFormat(encounter.format, { mods, pile })`. `street` (hasta vaciar la mesa; `stranded` cierra), `budget` (`side`, `run`, `tiebreak`, `early`, `leftover`; era `spent`/`turnOf`/`pass`/`settled`/`tie`/`decide` de `canal.js`) y `mangas` (Tito). Cada uno: `init`, `after(m, who, n, ctx) → "go" | "refill" | "end"` (era `canal.js resolve`), `throws`, `reach`, `points`, `settled`, `tally`, `result` y `hud(m) → { count, score, over, duel }`. Lo que solo sabe Canal 99 entra por hooks (`tv.hooks`: `shot`, `house`, `counted`, `points`, `reach`, `holdsOpen`), en el orden de siempre. `canal.js` conserva `resolve`, `reach`, `settled`, `tally`, `throws`, `spent`, `left` y `turnOf` como delegados (los usa `test/physics.test.js`). Hasta M8f los contadores viven en `m.canal`; una partida sin `m.canal` los lleva en `m.fmt`.
- **Eventos nuevos:** `round-end` (budget: un turno de cada lado o un par del desempate; mangas: `{ manga, winner }`, que reemplaza al viejo `manga` en `campaign.js`) y `early` (`{ lead }`).
- **Encounter** (`src/match/encounter.js`): `{ id, opponent, table: { pile: { from, n }, layout }, stake, format, first, modifiers, theme }`. `createMatch(encounter, { seed, first, table, real, mods, ...ctx })` saca el volado de la caja del partido (una extracción, siempre) y deja que los mods armen lo suyo (`init`: la pila y `m.canal` de Canal 99). `episode(t)` está en `src/modes/canal99/encounters.js` (ya no en `canal.js`).
- **Opponent** (`src/match/opponent.js`): `{ name, team?, hosts?, tag?, quote?, launcher: { id, k }, style: { aim, power, tilt, spread? }, lines, restack? }`. Los rivales de la calle llevan su puntería en `style` (antes plana); `tv.host(m)` devuelve la misma forma. `speak(lines, event, rand, real)` es la única voz (`line` de la calle y `tv.say`).
- **Registro** (`src/modes/index.js`): `modes.<id>` lleva `encounters`, `rules` (Canal 99; la calle, `null`), `of(m)` y, en Canal 99, `episode` y `themes`. `play(m) → { encounter, mods, format }` es lo que `game.js` le pasa al motor y lo que lee el HUD. Ya no reexporta `rules99`: el registro no arrastra Rapier (`match.js` dejó de importar `physics.js`; el radio y el anillo de la copia del Profesor llegan en el `ctx` del motor).
- **El tiro del rival bajó al motor.** `engine.cpu({ yaw, rand })` lee la mesa como la ve la cámara, deja tirar a los mods (el anfitrión, o la carga de Gallo: entonces `null`) y, si no, tira con el `style` del `Opponent` y el azar de quien llama. `rivalGo` en `game.js` quedó en pedir el tiro, decirlo y lanzarlo. `game.js` bajó a 4796 líneas.
- **HUD:** `hud.street` y `hud.onAir` toman la cuenta y el marcador de `format.hud(m)`; los nombres, las Chicas y la carga siguen siendo de Canal 99 (M8: el hook `hud` de cada modificador).
- **El Club como configuración:** `budget` con `side: 6`, `first: "player"`, `tiebreak: "sudden"` (un tiro cada quien sobre la mesa como esté, hasta que alguien saque más; mesa vacía y empate: empate) y `leftover: "owner"` (`result().hands` con `kept`, `gained` y `lost`, si las piezas traen `owner`) se juega sin código del Club (`test/modes.test.js`). `tiebreak: "duel"` (pila nueva idéntica) necesita el `refill` de un modificador.
- **Contrato:** `test/modes.test.js` (punto 2 de «Verificación»): forma de cada encuentro, `format.kind` conocido, `Opponent` completo, `play(m)` reconoce cada partida, cada encuentro se juega sin render con tres semillas hasta `"end"`, la calle por `createMatch` es `round()`, y el caso del Club.

### Pantallas parametrizables (M10, ADR 0005)

El fin de partida es una sola pantalla para la calle y Canal 99, y cada modo arma su vista con datos. Sin cambio visual: el HTML del panel es idéntico byte a byte al de `main` en las pantallas de fin de la calle (de a mentís, abandono de a devis) y de Canal 99 (ganaste, te rendiste, señal cortada, el sábado, la bolsa y el premio), a 320×568 y 390×844.

- **`src/ui/screens.js`** (puro): `matchEndScreen(view, kit)`, `runSheet(view, kit)` y `rewardReveal(view, kit)` devuelven una página `{ title, body, actions, tone, cue, pick, once }`; `guide(nodos)` y `score(s, tiebreak)` son sus piezas; `bind(actions, on)` ata las acciones (`[texto, id, clase]`) a funciones. Lo de DOM: `wire(root, page, on)` (elegir un tazo con `pick`) y `tear(root, open, torn)` (la tira de la bolsa). El `kit` (`url`, `token`, `lenti`, `icon`, `art`, `face`) lo da `game.js`: las vistas nunca importan arte.
- **`game.js`** pinta con `paint(page, on)` sobre el `screen()` de siempre. `results()`, `aired()`, `prize()`, `unwrap()` y `keepsake()` quedaron en armar la vista, pintarla y sonar (`cue`, la ovación con `cheer`). `closing()` y la guía (`schedule`) pasaron a la vista de Canal 99. `game.js` bajó a 4505 líneas (de 4796).
- **Vistas por modo** (`modes.<id>.view` en el registro): `src/modes/calle/view.js` (`matchEnd`) y `src/modes/canal99/view.js` (`matchEnd`, `closing`, `guide`, `prizeBag`, `prizeOpen`, `keepsake`).
- **Para el Club (C3):** `runSheet` es la hoja de expediente (folio, filas como saldo y última prueba, el próximo examinador con su retrato por llave, la credencial con número y rango, y el sello REPROBADO o APROBADO). La primera hoja trae `rules` y `once` (la llave que se guarda antes de mostrarla, para no repetirla). Al aprobar, `rewardReveal` con `pick` deja elegir un tazo del saldo final; el rango lo calcula el modo. Todavía no hay CSS para estas piezas: lo trae C3 con el tema del Club.
- **Contrato:** `test/screens.test.js` (orden de `matchEndScreen`, las dos vistas con partidas reales y de ejemplo, la bolsa y el premio, y la hoja del Club con datos de ejemplo). Enmienda del 27-dic en el ADR 0005.

### Modificadores (M8a, ADR 0005)

El contrato completo está en la enmienda M8a del [ADR 0005](docs/adr/0005-modos-de-progresion.md). Lo que hay que saber para M8b–f y para el Club (C1):

- **Registro** (`src/match/modifiers.js`): un modificador es `{ id, emits?, ...hooks }`, y solo puede tener los hooks de `HOOKS` (§3.4 con las enmiendas M4 y M7). `test/modes.test.js` rechaza cualquier otra llave. Cada modo los registra por id en `mode.modifiers`. Una entrada es el objeto o, si lleva opciones, una fábrica `(opts) → modificador`. Los encuentros los nombran en `modifiers: ["id" | { id, ...opts }]`.
- **Orden de la pila** (`stack`): primero `mode.rules` (lo de Canal 99 que todavía no es modificador), luego `encounter.modifiers` y al final `extraMods`. `createMatch` corre los `init` en ese orden. `play(m)` arma la misma pila para el motor y pide los `extraMods` al modo con `mode.extras(m)`, porque `createMatch` no los guarda en `m`.
- **Hooks del formato con varios mods:** `shot` se encadena, `house` corre en todos y basta un `true`, `reach` suma y multiplica, y `counted` corre en todos. El orden es siempre `shot` → `house` → `counted`. Por eso sacar una regla de `match.js` a su propio modificador no deja mudo a nadie.
- **`createMatch(encounter, { stake, registry, extraMods, … })`:** `stake = { player, rival }` arma la mesa intercalada con `owner` en cada pieza cuando la pila es `from: "stake"`. Ni la apuesta ni los `extraMods` se guardan en `m`.
- **Canal 99:** `shields` va en los ocho programas hasta M8f, porque escribe `canal.hit` y `canal.broke` en todos y el hash del golden los cuenta. Pegatodo es un `extraMod`: la programación inyecta cada comercial que cabe en el programa (`commercials(ep)`), y cada uno espera a que `m.canal.ad` sea el suyo. Los dos escriben en `m.canal`, en los mismos campos de siempre.
- **Receta para M8b–e:** se crea `src/modes/canal99/mods/<id>.js` con los hooks que salen de `match.js` (y de `tv.hooks`, si son del formato). Se registra en `mods/index.js` y se nombra en los encuentros que lo usan (o en `COMMERCIALS`, si es un comercial). Luego se borra de `match.js`. Si el campo se escribe en programas que no usan la regla, el modificador va en todos hasta M8f, como `shields`. El golden con el hash tiene que dar idéntico. Antes de abrir el PR, conviene comprobar que falla si se quita el modificador. `setup`, `lines` y `hud` están permitidos, pero todavía nadie los llama: hay que conectarlos en el PR que los use.

### Modificadores (M8b, ADR 0005)

M8b sigue la receta de M8a con cuatro reglas más. Golden idéntico con el hash (y falla si se quita cualquiera de los cuatro de su programa), `npm run campaign` y `balance:quick` iguales a `main`.

- **`bank`** (`mods/bank.js`, Rocco): `world` (las paredes), `onContact` en `hit` (`touched`), `onWall`, `shot` (el doble en su manga de Tito), `counted` (`bonus`), `points` y `reach` (`mult: 2`). Va en Rocco y en Tito. `tv.hooks.shot` se partió: `match.js` gasta la carga de Gallo (`armed = 0`) y después `bank` dobla y reinicia `bank` y `touched`. El orden de las llaves de `m.canal` no cambia porque `armed` ya existe desde el tiro (`arm`).
- **`gravity`** (Itzel, `world.gravity`) y **`magnet`** (Nina, `pull`): no escriben nada. Van en las Chicas y en Tito (su manga).
- **`vicky`**: `onTurn` (`keep`), `offers`, `holdsOpen` y la acción `vicky`. Solo va en las Chicas. `keep`, `canRewind` y `rewind` salieron de `canal.js` a `mods/vicky.js`, y `gravity` y `pull`, a sus mods.
- **Reloj de las Chicas:** `canal.turns` lo sigue contando `counted` en `match.js`, junto con la ronda del Profesor, y `start` sigue creando `turns`, `used`, `undo` y `bonus`. Se mueven con M8c (Profesor) o con M8f.
- **`tv.hooks` ya no existe.** Lo que quedaba del formato (`init`, `shot`, `house`, `counted` y `reach` del Profesor) vive en `match.js`, y `episode()` pasa `mods: [canal99]`.
- **Delegados de `canal.js`** (`resolve`, `throws`, `reach`, `settled` y `tally`): cuentan con la pila entera de la partida (reglas, `encounter.modifiers` y comerciales), la misma de `play(m)`. `encounters.js` la instala con `install(mods)`, porque importarla desde `canal.js` sería un ciclo. Si nadie importó `encounters.js`, lanzan. `spent`, `left`, `turnOf` y `titoTurn` no usan hooks.
- **Sin `setup`, `lines` ni `hud`:** las líneas de cada chica y la etiqueta del HUD siguen en `canal.js` (`girls`, `say`, `hud.js`).

### Presentación por temas (M9, ADR 0005)

Implementa §3.7 sin cambiar lo que se ve: 96 capturas (las ocho cortinillas con y sin movimiento, su corte y la mesa, a 320×568 y 390×844) idénticas byte por byte a `main`. El contrato, como quedó, está en la enmienda «M9» del ADR.

- **`Theme`** (dato, en `src/modes/<id>/themes.js`; lo valida `problems(theme, { feels })` de `src/present/stage.js`): `css` (clase `c-<id>`), `palette` (→ `--tema-<llave>`), `floor`/`portrait`/`border`/`mark` (llaves de arte: la ruta del WebP), `intro` (`look`, `entrada` ≤ `ENTRADA`, `words`, `frame`), `cut` (`ms` ≤ `CORTE`, `kind`), `sting`, `feel`, `motif` (`{ asset, on: { <evento>: cue | { cue, sting, feel } } }`) y `outro` (`{ win, lose }`). Todo es opcional. `motif.on` solo acepta `turn`, `round-end`, `early` y `end` (`MOTIF_EVENTS`).
- **Canal 99** (`src/modes/canal99/themes.js`, antes `cortinillas.js`): siete temas con cortinilla y corte, y el de Tito, que solo trae su piso. Ninguno tiene `motif` ni `outro`. `modes.canal99.themes` es el objeto.
- **El escenario** (`createStage` en `game.js`, `escena`):
  - `intro` viste la cortinilla (`dress`) y `cut` hace el corte (`corte`). `cover` es el regreso del corte comercial, que comparte el reloj con el corte. `clear` lo llama `screen()`.
  - `play(theme)` va en `reset()` y monta el motivo, si el tema tiene uno. `on(type, data)` va en `heard`, con cada evento del motor.
  - El piso de la mesa sale de `theme.floor` (`ground(llave)`: los de `art.js`, o `imagen(llave)` para otro modo). El tema de la partida lo da `play(m).theme` del registro, una vez por partida (`themeOf`).
- **CSS de un modo:** `mode.css` (una cadena). `styles(modes, document)` lo agrega una vez al final del body. Canal 99 sigue con su CSS en `index.html` (F10).
- **Para el Club (C4), sin tocar infraestructura:** `src/modes/club/themes.js` con un tema por examinador, y `themes` y `css` en `src/modes/club/index.js`, con los selectores `section.c-<id>`, `#corte.c-<id>` y `.motivo-mesa.c-<id>[data-cue="…"]`. Cada encuentro nombra su `theme`, y `llaves: /^assets\/club\//` (M12) mete el piso en el paquete. `test/modes.test.js` revisa sus temas solo.
- **Pruebas:** `test/themes.test.js` (era `cortinillas.test.js`), `test/stage.test.js` (forma, motivo sin impactos, `intro`/`cut`/`play`/`on`/`styles` sobre DOM falso, con un examinador de mentira) y `test/modes.test.js` (cada tema de cada modo y `play(m).theme`). `game.js` bajó a 4503 líneas (de 4505, con M10).

### Modificadores (M8c, ADR 0005)

M8c sigue la receta con las tres reglas que faltaban de los programas y con el tiro del anfitrión. El contrato que precisa está en la enmienda M8b–c del ADR. Golden idéntico con el hash (falla si se quita cualquiera de los cuatro de su programa), `npm run campaign` y `balance:quick` iguales.

- **`towers`** (Mugre y Tito): `setup` (las dos torres), `world.spots` y `counted` (`mp`: Mugre y Pelusa se turnan).
- **`copies`** (Profesor): `setup` (la primera diana arriba de la torre), `counted` (la ronda), `reach` (las copias por venir) y `onNext` (la copia busca lugar).
- **`charge`** (Gallo y Tito): `onThrow` (`arm`), `onContact` (la explosión), `shot` y `counted` (se gasta), `cpu` (el anfitrión carga) y la acción `charge`. Todas las escrituras de `armed` están aquí. En Tito va antes de `bank`.
- **`host`** (todos, el último): el tiro del anfitrión (`hostThrow`). Tiene que ir al final porque `cpu` toma la primera respuesta y la carga de Gallo tiene que poder gastar el turno antes.
- **`setup` conectado:** `dress(ep, seed, rule)` hace la pila y la pasa por el `setup(table, { ep, seed, rule })` de cada mod del programa. `shields` marca sus escudos (con la caja de siempre), `towers` las torres y `copies` la diana. La recarga (`refill`) sale idéntica.
- **Las reglas (`match.js`)** quedan en `init` (`start`), `house` (Relámpago), `counted` (el reloj `turns`, que leen las Chicas y el Profesor), `onAim`, `steady`, `onThrow` (Dinamita, Rayos X), `launcher`, `onResolve` (Rebobín), `refill` y la acción `ad`. Las sacan M8d (comerciales) y M8e (Tito).
- **Para M8f:** `start` sigue creando las llaves de `m.canal` de cada regla, en el orden de siempre. `lines` y `hud` siguen sin quién los llame: las voces de las chicas y de Tito están en `canal.js say`.

### Modificadores (M8d, ADR 0005)

Los cinco comerciales ya son modificadores, y la programación los inyecta como `extraMods`: todos los que caben en el programa (`commercials(ep)`, `COMMERCIALS` en `mods/index.js`). Cada uno espera a que `m.canal.ad` sea el suyo. Golden idéntico con el hash (falla si se quita cualquiera de los cuatro), `npm run campaign` y `balance:quick` iguales.

- **`dinamita`:** `onThrow` devuelve `blast` y se gasta. **`rayos`:** `steady` y `onThrow` (se gasta). **`refresco`:** `house`. Escribe `canal.gift` en cada tiro contado de cada programa donde cabe, igual que antes. **`rebobin`:** `onAim` (`tape`) y `onResolve`.
- **Tito oye tu tiro en `onThrow`, no en `onAim`.** Los `extraMods` corren al final, y la cinta de Rebobín tiene que ser la mesa de antes de que Tito anote el tiro (`remember`). Por eso `onThrow` recibe ahora el `intent`: `(m, who, intent)` (enmienda M8d del ADR).
- **Las reglas (`match.js`)** quedan en `init`, el reloj del programa (`counted`), `onThrow` (el comercial al aire en el evento `throw`, y lo que oye Tito), `launcher`, `refill` y la acción `ad`. M8e saca a Tito.
- `boost`, `thrown`, `tape`, `canRewindAd`, `rewindAd` y `glue` siguen en `canal.js`: los usan las pruebas y `game.js`.

### Modificadores (M8e, ADR 0005)

Con M8e, cada regla de Canal 99 es un modificador. Golden idéntico con el hash, `npm run campaign` y `balance:quick` iguales.

- **`tito`** (solo en su programa):
  - `init` crea `canal.tito` (manga, tiros, puntos, mangas y `plan`, la reseña del sábado que llega con `createMatch` en `ctx.review`). Lo hace justo después de `start`, así que `tito` sigue siendo la última llave de `m.canal`.
  - `lines` da sus comentarios: tu lado dos veces seguidas, o un tiro con todo.
  - La regla de cada manga la leen los demás mods con `canal.js rule(m)`, y el formato `mangas` (`BOSS`) cuenta.
- **`lines` conectado:** `canal.js say(m, event, r)` pregunta primero a los mods del programa (`lines(m, event, r) → línea | null`), y si ninguno contesta habla el programa (`speak`). Cada chica habla con su voz desde su mod (`gravity`, `vicky` y `magnet`, con `voice`). El azar es el mismo de antes.
- **Lo que queda en las reglas (`match.js`):** `init` (`start`: `m.canal` y la pila), el reloj del programa, `onThrow` (el comercial al aire y lo que oye Tito: `remember` escribe `sides` y `gesture` en todos los programas), `launcher`, `refill` y la acción `ad`. Su estado pasa a `m.fmt` y `m.mods` en M8f.
- **Para M8f:** `hud` sigue sin quién lo llame (la etiqueta de la regla está en `game.js` y `hud.js`). `start` sigue creando las llaves de cada regla.

### Estado de la partida (M8f, ADR 0005)

La partida de Canal 99 tiene la forma de §3.10. Ganador, tiros, volteos, mangas y tazos ganados dan idéntico en el golden. El hash de estado se regeneró a propósito. `npm run campaign` y `balance:quick` dan iguales a `main`.

- **Forma:** `m.mode = "canal99"`, `m.enc` (el programa), `m.fmt` (los contadores del formato, con `box` y, en Tito, `series`) y `m.mods[id]` (el estado de cada mod, que crea su `init`; el del programa, en `m.mods.canal99`: `tour`, `seed`, `ad` y `turns`). Para preguntar, en `canal.js`: `isOn(m)`, `show(m)` (el programa o null), `boss(m)` (Tito), `own(m)` y `series(m)`. Las copias de Vicky y de Rebobín se sacan con `tape.js` (`snapshot`, `restore`).
- **`shields`** ya no va en todos los programas: solo en Mandíbula y en Tito.
- **Guardado v5** (`src/save.js`, paso 4): cada modo con `reshape(m)` lleva su partida a la forma nueva, la de `active` y la de `canal.parked` (Canal 99: `src/modes/canal99/reshape.js`). Fixtures: `test/fixtures/saves/v4-a-medias-*.json`, uno por programa y Tito por manga. `test/saves.test.js` comprueba que cada uno, migrado, es igual a la misma partida jugada hoy hasta el mismo tiro (`tools/campaign.js play` acepta `stop`). `fixtures/a-medias.json` dice con qué mano y semilla se jugó cada uno.
- **Pendiente para M11:** `state.canal` (la cuenta del canal) sigue en su lugar; pasa a `state.progress.canal99` con M11.

### Progresión de Canal 99 (M11, ADR 0005)

La cuenta del canal vive en su slot y la programación es un `RunDefinition`. Golden idéntico (el hash de la cuenta del sábado cambia a propósito), `npm run campaign` y `balance:quick` iguales.

- **Slot:** `state.progress.canal99` = el `state.canal` de antes con `v` y `flags` (`told`: la tarjeta del primer programa). `canal.js canalOf(s)` lo crea al sintonizar; `slotOf(s)` solo lee. En `game.js`, `tv.slotOf(state)` donde antes era `state.canal?.` y `tv.canalOf(state)` donde era `state.canal.`.
- **`mode.save`** (`src/modes/canal99/save.js`): `version`, `init`, `steps`, `fill(p, s)` (completa `flags` y corre `upgradeTito`) y `adopt(d)` (el paso 5→6). `src/save.js` pasa el guardado entero a `fill` y ya no importa `canal.js`.
- **Guardado v6:** el paso 5 llama al `adopt` de cada modo. Es global porque `state.canal` cambia de lugar y un código de antes no debe pisarlo. Fixtures: `v5-m8f-salir-y-seguir.json` (Rocco en `parked`) y `v5-m8f-tito.json`; los de v3 y v4 siguen y llegan a v6.
- **`RunDefinition`** (`src/modes/canal99/run.js`): delega en `canal.js`. `tools/campaign.js saturday` lo usa; el golden del sábado da idéntico. `game.js` sigue llamando a `canal.js` directo.

### El Club sin pantalla (C1, ADR 0005)

El Club se juega entero en Node (motor, reglas, intento, recompensas y guardado), pero nada lo abre desde el juego: la invitación es C2 y el expediente C3. El contrato, como quedó, está en la enmienda «C1» del [ADR 0005](docs/adr/0005-modos-de-progresion.md).

- **Dónde está:** `src/modes/club/`: `config.js` (todo lo ajustable), `encounters.js` (los cuatro examinadores), `mods/` (sus reglas), `match.js` (reglas de la casa, `of`, `trial`, `outcome`), `run.js` (el intento) y `save.js` (el slot). En el registro: `modes.club` con `encounters`, `rules`, `modifiers`, `of`, `trial`, `run`, `save` y `config`.
- **Los examinadores** (orden fijo; regla en una frase en `rules` de `encounters.js`):

| Examinador | Regla (modificador) | Estilo: aim · power · tilt | Lanzador | Rareza de su apuesta (plástico, holo, jumbo, metálico) |
|---|---|---|---|---|
| El Coleccionista | `fundas`: sus tazos raros vienen en funda; el primer golpe directo solo rompe la funda | 0.6 · 0.45–0.75 · 0.45–1 | plástico | 6 · 3 · 1 · 0 |
| Madame Fortuna | `volado`: cada turno se echa a la suerte; si sale ala, no se gasta (los dos lados) | 0.45 · 0.35–0.95 · 0.35–1.05 | jumbo | 4 · 3 · 2 · 1 |
| Don Quebranto | `quiebre`: cada tiro tuyo en blanco le da tu tazo más alto de la mesa | 0.3 · 0.7–0.95 · 0.4–0.9 | metálico | 2 · 2 · 3 · 3 |
| El Número Cero | `vacio`: si pierdes la prueba, te vas en cero | 0.3 · 0.35–1 · 0.4–1 | metálico | 1 · 3 · 3 · 3 |

- **El intento** (`run.js`): `begin` → [`between` → `match` → el motor juega `m` → `commit`] × 4 → `choose`. El pool empieza con un tazo de plástico del catálogo; cada prueba apuesta todo el pool contra el doble del examinador (mínimo 2); `commit` deja en el pool lo que conservaste más lo que ganaste, y un pool vacío es REPROBADO. `quit` (rendirse) también. `commit` y `choose` no hacen nada la segunda vez.
- **La partida del Club no va en `state.active`:** va en `state.progress.club.run.match` y lleva `m.mode` y `m.enc`. El `of` de la calle descarta las partidas con `mode`. Para C3: el shell guarda el estado con la mesa lista para el turno (después de `ready()`, como `turnReady`), porque `m.positions` es la foto del turno.
- **Recompensas:** al aprobar, la membresía una vez (número = folio, fecha), el rango por el récord del saldo final (`REWARD.ranks`: suplente 1, titular 5, vitalicio 10, de honor 12; recalibrados en C3), `run:complete` al bus y `REWARD.pick` (1) tazo del saldo por `grant` (llave `club:pick:<folio>`). El Eclipse queda como deuda en `member.eclipse` hasta C5, porque el catálogo no tiene diseños del Club (un id fuera de `names` lo borra `normalize()`).
- **Guardado:** `state.progress.club` (v1) nace al entrar al Club, no en la carga; `src/save.js` migra y completa los slots que existen, conserva uno del futuro y quita uno ilegible. La versión global sigue en v4.
- **Gate** (`npm run club`, `tools/club.js`, en el CI de cada PR, 100 intentos por perfil; `--runs 300` para la tabla fina, ~12 min en 16 núcleos). Con 300 por perfil:

| perfil | aprueba el Club | 1. Coleccionista | 2. Fortuna | 3. Quebranto | 4. Cero | saldo final (mediana · máx) |
|---|---|---|---|---|---|---|
| novato (5–15 %) | 8 % | 81 % | 88 % | 54 % | 21 % | 3 · 7 |
| aprendiz (30–50 %) | 38 % | 93 % | 97 % | 87 % | 49 % | 6 · 18 |
| experto (75–90 %) | 79 % | 97 % | 100 % | 100 % | 81 % | 22 · 45 |

- **Riesgos para C2–C5:** ~~la mesa del experto llega a 57 tazos en una sola torre~~ (resuelto en C3 con `STAKE.rivalMax`: ver la sección de C3); el gate es lento en CI; el Eclipse espera los diseños del Club (C5); repetir el Club ya siendo socio solo da el tazo elegido (§6 B8 sigue abierta).

### El expediente y la mesa del Club (C3, ADR 0005)

El Club ya se juega en el navegador: el expediente, las hojas y las cuatro pruebas en la mesa de siempre. **Desde C2 se entra por la invitación** (ver «La invitación al Club (C2)»); `?club` en la URL quedó como flag de desarrollo y de los e2e (`https://…/Tazos.html?club`, o `?prueba&club`). El contrato quedó en la enmienda «C3» del [ADR 0005](docs/adr/0005-modos-de-progresion.md).

- **Dónde está:** `src/modes/club/view.js` (las vistas puras: expediente, hojas, ficha, HUD, pausa y avisos), `hub.js` (el shell: abre el Club, pinta las hojas, lleva la prueba sobre la mesa y la liquida), `css.js` (el papel, la credencial y el sello, con alcance `section.expediente`), `themes.js` (el tema base, solo con el piso `admision.webp`; los temas por examinador son C4) y `arte.js` (la cerradura y las cuatro marcas en SVG, iguales a los de `assets/club/`). `introScreen(v, kit)` en `src/ui/screens.js` es la ficha de la prueba.
- **Pantallas:** el expediente (portada con folio, pestañas de las cuatro pruebas con las futuras cubiertas, la ficha de la prueba en curso, los tazos del saldo y el hueco de la credencial), la primera hoja (las reglas, una sola vez por cuenta: la llave `once` se guarda **antes** de pintarla), la hoja entre pruebas (resultado, tazos al empezar, saldo y el próximo examinador), la ficha de la prueba (su regla en una frase y lo que apuesta cada quien), la mesa con la regla en el HUD, la pausa (la regla, «Salir y seguir después», «Rendirse · REPROBADO»), REPROBADO (folio, última prueba, tazos al empezarla, saldo final; «Reintentar», inmediato con semilla nueva, y «Salir»), APROBADO (rango y credencial), elegir un tazo del saldo y el «Para tu álbum». El sello es una palabra completa con doble borde: se lee sin color. Todo texto del jugador pasa por `esc`.
- **En `game.js`:** el shell se crea con lo que necesita (`state`, `save`, `paint`, `panel`, `kit`, `turnReady`, `say`, `feel`, `home`, `table(m)`, `notice`, `back`) y `game.js` le pregunta en cada punto de la partida: `foe`, `launcher` (el de la casa), `line`, `hud`, `heard` (los avisos de sus reglas), `settle` → `settled`, `pause` y `home` (una prueba a medias retoma tras la puerta del Club). Son +28 líneas (línea base subida a mano a 4531, justificado en el PR).
- **Guardado:** la prueba se guarda en `turnReady`, con la mesa lista (como la calle); entre que un tiro se asienta y el turno siguiente no se guarda nada. Una recarga en pleno vuelo resuelve el mismo tiro (`replay`, probado contra no recargar). `run.live` dice si la prueba estaba en la mesa: al arrancar, `home()` la retoma; «Salir y seguir después» la pone en `false` y la prueba espera en el expediente («Volver a la mesa»). Rendirse es `run.quit` (REPROBADO). Al terminar, `commit` se guarda antes de mostrar nada y la hoja sale cuando caen los tazos.
- **Paquete:** `llaves: /^assets\/club\//` y `arranque: false` en `src/modes/club/index.js`. `tools/build.js` escribe en el manifiesto `arranque` (los diferidos que espera el arranque con guardado: la calle y Canal 99) y el cargador ya no espera el del Club al arrancar; lo sigue bajando en segundo plano (2.66 MB). Su puerta espera solo en el Club, con «Abriendo el expediente…» en papel (texto aprobado en C4).
- **Rendimiento y tope** (`tools/medir-club.mjs [saldo] [tiros] [png]`, Playwright 390×844 con la CPU a 4x; `GPU=1` usa la GPU de la máquina, sin ella Chromium dibuja WebGL por software y ni Canal 99 pasa de 9 fps). Con GPU: Canal 99 (Pancho, 9 tazos) p95 16.8 ms; el Club sin tope, con la mesa de 57 del experto, p50 33.4 · p95 166.7 ms y la torre se sale de la cámara y tapa el HUD. Mesa de 39: p95 50; 27: 50; 21: 33.4; 18: 33.3; **16: 16.8**; 15: 16.8; 9: 16.8. Por eso `STAKE.rivalMax = 5` (`config.js`): con él la mesa más grande del gate es de 16 (11 + 5), a 60 fps y legible. Con 6 la mesa llega a 18 (p95 33.3, en el borde).
- **Gate con el tope** (`npm run club`, 100 por perfil): novato 8 %, aprendiz 31 %, experto 87 %; cada prueba superable. Con el tope, la última mesa del experto es más chica y Cero perdía filo (experto 94–96 %), así que su estilo pasó de `0.3 · 0.35–1 · 0.4–1` a `0.2 · 0.4–1 · 0.5–1`. Con 300 por perfil: 7 % · 31 % · 89 %. **El aprendiz y el experto quedan en el borde de su rango**: el PO decide si se ajusta otra cosa (§6). Saldo final del experto: mediana 10, máximo 13 (antes 22 · 45), así que los rangos se recalibraron (`REWARD.ranks`: suplente 1, titular 5, vitalicio 10, de honor 12). Con 300 por perfil, de los aprobados: experto (268) 0.4 % suplente · 50.4 % titular · 37.7 % vitalicio · 11.6 % de honor; aprendiz (92) 52 % · 46 % · 1 % · 1 %; novato (21) 81 % · 19 % · 0 · 0.
- **Pruebas:** `test/club-view.test.js` (las vistas y el shell con un host falso: las reglas se guardan antes de pintar, el orden de `settled`, rendirse y reintentar), `test/club.test.js` y su golden con el tope, y `test/e2e/club.js` (semilla fija): sin `?club` no hay botón; el expediente, la primera hoja una vez (recargando), la ficha y la mesa guardada; la recarga en pleno vuelo contra no recargar; salir y seguir; rendirse; reintentar; un intento completo aprobado (cada prueba armada a un tiro de cerrarse y cerrada con un tiro real) con la credencial y el premio sin duplicar al recargar; y REPROBADO por perder ante Cero. Capturas de cada pantalla a 320×568 y 390×844 fuera del repo.
- **Riesgos para C2, C4 y C5 (C5 ya pagó la deuda del Eclipse; ver abajo):** C2 reemplaza `visible()` por la invitación (y el botón deja de depender de la URL). El paquete del Club se sigue precargando en segundo plano para todos (2.66 MB) aunque no lo vean: C2 puede posponerlo hasta la invitación. C4: los temas por examinador (mesa, motivo, firma) entran en `themes.js` y cada encuentro cambia `theme: BASE` por el suyo; el texto de la puerta lo aprobó el PO en C4. C5: el Eclipse sigue como deuda (`member.eclipse`). Con el tope, la torre del Club llega a 16 piezas (5 + 11): si C4 sube la apuesta, volver a medir. `game.js` creció 28 líneas por los ganchos del shell; M8f debería absorberlos cuando `play(m)` traiga el modo.

### La invitación al Club (C2, ADR 0005)

La última fase del Club: con ella, el Club queda visible para los jugadores. El contrato quedó en la enmienda «C2» del [ADR 0005](docs/adr/0005-modos-de-progresion.md).

- **Cuándo llega** (decisión del PO): con la **primera** de tres condiciones, umbrales en `INVITE` de `src/modes/club/config.js`: completar Canal 99 (`runs.canal99` ≥ 1, toma el historial de M6), 10 rondas ganadas (`matches.won` ≥ 10, empezó en 0 para todos) o 10 tazos nuevos (`designs.new` ≥ 10, sin la colección inicial ni repetidos). Varias a la vez dan **una** carta, y nunca otra: ni al reintentar el Club ni al volver a cumplir. Un socio no la recibe.
- **Cómo se evalúa:** `src/progress/conditions.js` (genérico, sin DOM): `watch` se suscribe a `match:end`, `run:complete` y `tazo:added` (el registro lo llama con el `unlock` de cada modo), así que lee el dato definitivo de la partida o de la adquisición, después de que el bus contó. Un sobre de tres diseños que cruza el umbral encola una sola entrada. `hub.js mail()` vuelve a evaluar al llegar al inicio: así entra un perfil de antes de C2 que ya cumplía (la carga, `save.js`, no encola nada).
- **El buzón:** `s.inbox` (existe desde v4, **sin cambio de guardado ni de versión**): `{ id: "club:invite", state, at, delivered?, opened? }`. `pending` (se cumplió), `delivered` (se mostró; se guarda **antes** de pintarla), `opened` (se rompió el lacre; se guarda **antes** de la animación y del expediente). Un estado que no se reconoce cuenta como pendiente.
- **Cuándo se ve:** solo en el **inicio** (`home()` → `club.mail()`), el punto seguro: después de los resultados y del sobre, nunca sobre la mesa (una partida a medias se retoma primero) y nunca encima de un premio de Canal 99 sin abrir (`home()` muestra la bolsa antes). Además, solo con el paquete del Club listo (`con.club.ready()`): mientras tanto se pide en segundo plano y, si llega con el jugador en el menú, la carta aparece ahí. Entregada y sin abrir sale sola una vez por sesión y siempre desde «Jugar» → «Una carta para ti». Abierta, «Jugar» → «El Club del Último Tazo» para siempre.
- **La carta** (`src/modes/club/carta.js`, página pura + gesto + CSS, tono `carta-club`): sobre de carpeta con forro, hoja de marfil plegada, bolsillo, solapa y el lacre entregado partido en dos. Gesto: subir el lacre (`UMBRAL` 56 px) tensa la solapa y su sombra; soltar antes lo regresa; al cruzarlo, el lacre se parte, la solapa pivota, la hoja sale y se despliega (1.1 s; solo `transform` y `opacity`), con el sonido del sobre más grave y el háptico `tear`. Alternativa: el lacre es un botón (toque, Enter o Espacio) y «Abrir la carta». Con movimiento reducido el lacre no sigue al dedo y la carta se abre sin animación. Texto: «Tu nombre apareció en el registro. Preséntate con un solo tazo. Todo lo que ganes volverás a ponerlo en juego.», firmado por el Club con la cerradura (`LETTER` en `config.js`). Acciones: «Presentarse» (al expediente, por la puerta del Club) y «Volver».
- **Precarga** (`assets.precarga: false` en el Club): el cargador ya no baja el paquete del Club (2 267 278 bytes) tras el primer cuadro para todos, ni el service worker lo precachea. `tools/build.js` escribe `aPedido` en el manifiesto y `OPCIONALES` en `sw.js`. `con.club.precarga()` (`src/activos.js`) lo agrega al final de la precarga cuando hay una carta pendiente o entregada, o el jugador es socio; la puerta lo pide al entrar. El service worker guarda un opcional cuando el juego lo pide (y lo pasa de una caché vieja a la nueva sin bajarlo), así que el Club sigue jugándose sin red.
- **Acceso:** `visible()` = `?club` o carta abierta. `club.menu()` arma la entrada de «Jugar» (desde feat/inicio-dos-campanas, `club.entry()`: también su tarjeta en el inicio; game.js quedó con las mismas líneas: +`mail`, +`{ con, sound }` en el host, −3 del botón con `?club`).
- **Pruebas:** `test/invitacion.test.js` (umbrales 9/10 de cada contador, mangas de Tito, las tres a la vez, varias piezas que cruzan, repetidos e iniciales, no inferir rondas, sin campos en `campaign.js`, socio, estados, reintentar el Club, perfiles v3/v4/v5 que ya cumplían, `mail` sin y con paquete, el orden de guardado del gesto, «Más tarde», `?club` y la página con el arte); `test/e2e/invitacion.js` (un sobre cruza 9 → 10 y la carta sale después; la carta a 320×568 y 390×844 con gesto, recarga a medio gesto y a media apertura, presentarse y el acceso permanente; «Más tarde», teclado y movimiento reducido; Canal 99 con premio sin abrir; perfiles v3, v4 a medias y v5; `CAPTURAS=dir` guarda cerrada, gesto, abriendo y abierta); `test/e2e/carga.js` (el Club no se pide sin invitación ni se precachea; con una pendiente se pide una vez, el service worker lo guarda y sin red la carta y el expediente abren).
- **Riesgos:** un jugador con la carta pendiente y sin red ni caché del Club no la ve hasta tener señal (decisión del ADR: abrirla sin poder entrar sería peor). Quien recibe la carta en la misma sesión en que el service worker todavía no controla la página (la primera visita) baja el Club fuera del service worker: sin red, la siguiente visita lo pide otra vez. La carta puede aparecer sola en el menú cuando termina de bajar el paquete (solo si el jugador sigue en el inicio). Recargar durante la despedida de Canal 99 (Elenco) deja `memento.shown` en falso como antes, y la carta ya no espera a esa pantalla. La primera descarga sube por el código y el CSS de la carta (ver el PR).

### La iniciación y el Eclipse (C5, ADR 0005)

Aprobar el Club ya entrega su tazo especial, con un acabado propio. El contrato quedó en la enmienda «C5» del [ADR 0005](docs/adr/0005-modos-de-progresion.md).

- **El tazo en el catálogo** (`src/collection.js`): `names[57]` = «El Número Cero» (`MEMBER`), familia 7 «El Club» (`roster[7] = [57]`). Es `exclusive` (≥ `PACKED`): nunca sale en sobres, rivales, la colección inicial ni la apuesta de un examinador (todos sortean con `PACKED`). `normalize()` lo respeta porque está en `names`. El acabado de dos tomas es del diseño: `twoTake(id)` → `"lenticular"` (48–56) | `"eclipse"` (57) | `null`, y `takeNames` lo nombra. **Secreto hasta tenerlo:** `albumSlots` no muestra su hueco, `catalog(bag)` no lo cuenta en «x/N» y `shownFamilies(bag)` no ofrece la familia en el filtro.
- **Arte:** `assets/club/fronts/cero.webp` (toma A), `eclipse/cero.webp` (toma B) y `papel/forro.webp` (el reverso de la familia) los importa `art.js` y van en `inicio`, no en el paquete del Club: el álbum los muestra sin pasar por la puerta. El `PAQUETE` del Club (`src/modes/club/index.js`) los excluye, junto con las caras de los otros tres examinadores, que todavía no tienen tazo y no entran a ningún paquete. La toma B va al final de `flips` (`flips[57 - 48]`); la A, con `fronts.push` después de la lista, porque `tools/masks.py` arma el atlas con la lista tal cual: el tazo del Club no tiene máscara (es de plástico, y `discs.js` no pinta acabado de material con un id fuera del atlas). Por eso `test/physics.test.js` pide `count === names.length - 1`. **Si algún día hay un tazo del Club holo o metálico, hay que regenerar las máscaras.**
- **Eclipse, cómo se ve:** una sombra redonda cruza la cara de izquierda a derecha y deja la toma B detrás, con un borde de tinta y una corona amarilla de la insignia; afuera del borde, la toma A se oscurece (penumbra). Nunca franjas. En la mesa y en #acabados es el shader de `finishes.js` (uniforme `eclipse`, lo pone `discs.js` con `twoTake`), movido por la inclinación como el lenticular (`updateLens`). En la vitrina del álbum es CSS (`src/ui-css.js`, `.lent.eclipse`): se mueve **al arrastrar**, sin giroscopio. En las pantallas del Club (`.lenti.eclipse`), se **toca** o se arrastra (`socio.wire`); con movimiento reducido, el toque cambia de toma sin barrido. Su reverso es el forro de la cerradura, también detrás de la toma B (nada de estática). Validado en #acabados (fila nueva, «Eclipse ↻/↺», junto a la del lenticular) antes de tocar las pantallas; capturas fuera del repo.
- **El premio, una vez** (`src/modes/club/run.js`): `pay(s, p)` entrega `{ id: 57, k: 0, safe: true, got: { how: "socio", number, at } }` con `grant(s, [tazo], "club:eclipse")` y marca `member.eclipse.paid`. Lo llama `approve` (dentro de `commit`, que se guarda antes de pintar la hoja) y `slot(s)` (cada entrada al Club): un socio de antes con `paid: false` lo cobra al entrar, con la fecha de su aprobado. La llave del ledger y `paid` lo hacen idempotente aunque se recargue, se repita la aprobación o otra pestaña haya guardado a medias. La carga no lo paga (`save.js` no llama a `grant`). El slot no cambia de forma: sin paso de guardado y sin tocar la versión global.
- **La escena:** APROBADO (la hoja de C3) perfora la credencial, imprime el número y la mete a la carpeta (CSS en `socio.js`, sin animación con movimiento reducido) → «Recibir el tazo del Club» revela el Eclipse (`socio.tazo`, que ya está en el álbum) → «Elegir tu tazo del saldo» (C3) → «Para tu álbum». Recargar en cualquier paso vuelve a la hoja de APROBADO sin entregar nada otra vez. En el expediente, la credencial del socio es un botón que abre la **credencial** (`socio.credencial`): número, rango, desde, «Membresía: Permanente», quién expide tachado y el tazo. Nadie firma; el tazo lleva el alias.
- **`finishName`** salió de `game.js` a `src/ui.js` (con `takeNames`); `provenance` dice «Credencial del Club · no se arriesga» y, para el tazo elegido del saldo (que trae `folio`), «Saldo de un examen del Club» (antes caía en «Se lo ganaste a un rival»). `game.js` bajó 3 líneas.
- **Pruebas:** `test/club.test.js` (el Eclipse al aprobar y solo una vez; la deuda que se paga al entrar y no al cargar, recargando y aprobando otra vez; la llave sin `paid`; el catálogo, ninguna fuente fuera del Club y el secreto del álbum; golden regenerado: solo `paid`, `"57:0"` en `added` y el hash), `test/club-view.test.js` (la escena con el host falso y la credencial), `test/artkeys.test.js` (`c57@b` sin aritmética, el acabado por diseño), `test/finishes.test.js` (#acabados con la fila del Eclipse), `test/modes-assets.test.js` (el arte del socio en `inicio`) y `test/e2e/club.js` (aprobado completo con el Eclipse en el álbum, revelado, credencial, vitrina con arrastre, recargar sin duplicar, y un socio con deuda que cobra al entrar). `CAPTURAS=dir node test/e2e/club.js` guarda las capturas de la escena.
- **Riesgos:** un rollback a código de antes de C5 borra el tazo 57 al cargar (id fuera de `names`, «tazos ilegibles»; el respaldo de F4 lo conserva). El filtro «Lenticular» del álbum también muestra el Eclipse (`albumFinish` 4). Sin WebGL, el respaldo 2D de la mesa pinta el Eclipse con franjas. `carga.js` falla en Windows también en `main` («calle se pide después del primer cuadro»): es del entorno, no de C5.

### Los examinadores (C4, ADR 0005)

Un PR por examinador, en el orden de la especificación (El Coleccionista primero). Cada uno trae su mesa, la ficha vestida, el corte a la mesa, el motivo que reacciona durante la prueba, el remate al cerrarla y su firma sonora y háptica, con el arte entregado en `assets/club/`. Los cuatro tienen tema; `BASE` (la sala de admisión) queda para un encuentro sin tema propio.

- **Dónde está:** los datos en `src/modes/club/themes.js` (la forma `Theme` de M9; cada encuentro nombra el suyo si existe, si no `BASE`). El CSS de cada examinador en `src/modes/club/temas/<id>.js` (más `temas/comun.js`: el arte vectorial como data URL, la lupa construida en código y lo que comparte la ficha), sumado a `mode.css` en `index.js`. `css.js` (el papel, C3) no cambia.
- **Cómo se pone en pantalla:** `game.js` le da al shell `escena` (el `createStage` de M9; la misma línea del host, sin crecer). `hub.js` llama a `escena.intro(panel, tema)` al pintar la ficha (stage la vuelve `cortinilla c-<id>`; el shell le devuelve `expediente`, así que sigue siendo papel) y a `escena.cut(#corte, tema, panel)` al entrar a la mesa. El motivo y el remate ya los conectaba M9 (`play(m).theme` en `reset()` y `on` en `heard`). El borde (atlas de cuatro esquinas) lo pinta `border-image` con `--club-borde-<id>`, que `hub.js paper()` pone al entrar (el WebP llega con el paquete del Club). Las reglas de `section.cortinilla` de `index.html` (la tele) que chocan con el papel se anulan en `temas/comun.js`.
- **Reglas que cumple cada tema** (`test/club-themes.test.js`): `problems` vacío; arte entregado en disco, en el paquete y con la medida de la especificación (piso 1024² sin alfa, bordes 1024² con alfa, ficha 1024×1280 con alfa); entrada ≤ `intro.entrada` ≤ 800 ms y corte ≤ `cut.ms` ≤ 450 ms; el motivo solo oye `turn`, `round-end`, `early` y `end`, sus animaciones duran menos de un segundo y no se repiten; con movimiento reducido no se mueve nada y el corte es el fundido corto de siempre; solo se animan `transform` y `opacity`; look, corte, háptico, sting y remates distintos entre examinadores y de Canal 99. `test/e2e/club.js` comprueba la ficha vestida, el motivo sin toques y el remate de cada prueba ganada (y el de Cero al perder) cuando el examinador tiene tema.

| Examinador | Ficha (entrada) | Corte | Motivo (cue) | Remate gana · pierde | Firma |
|---|---|---|---|---|---|
| El Coleccionista | `lupa` 750 ms: su huella en lima junto al título y una lupa que la recorre y se asienta; retrato sobre fieltro petróleo | `lupa` 450 ms: fieltro con el aro de la lupa sobre la pila, que crece hasta salir | Fundas numeradas en las cuatro esquinas (`bordes/coleccionista.webp`). `turn`: la lupa barre el borde de arriba (`barrido`). `round-end`: las fundas respiran (`pulso`) con un clic | `encuadre` (la lupa enmarca la pila) · `decomiso` (un círculo vacío en el polvo y las fundas se apagan) | Clic de lupa, barrido y otro clic; háptico `lens` |
| Madame Fortuna | `ala` 700 ms: su ala con el ocelo cubre el retrato y se abre pivotando en su esquina; tres fases de luna turquesa junto al título | `ala` 420 ms: dos alas magenta con ocelo cubren la pantalla y se abren hacia los lados | Alas y lunas en las esquinas (`bordes/fortuna.webp`). `turn`: las alas se pliegan y se abren (`pliegue`). `round-end`: una luna cambia de fase arriba (`luna`) con un roce | `vuelo` (las alas se abren y se van) · `ocelo` (el ocelo se abre sobre la pila y te mira) | Dos roces de seda y una nota que se cierra; háptico `magnet` |
| Don Quebranto | `fisura` 650 ms: su grieta cobalto se abre junto al título y una junta dorada cruza el retrato | `fisura` 420 ms: la hoja de esmalte se parte en zigzag y las mitades se separan | Azulejos reparados en las esquinas (`bordes/quebranto.webp`). `turn`: tintinean (`tintineo`). `round-end`: una junta dorada brilla arriba (`junta`) con un tintineo | `reparado` (aro de juntas doradas alrededor de la pila) · `quiebre` (la grieta cobalto parte la pila) | Dos golpes de porcelana y el crujido; háptico `shield` |
| El Número Cero | `iris` 700 ms: un iris negro se cierra sobre el retrato y se vuelve a abrir; su disco con el óvalo rojo junto al título, con los ecos | `iris` 450 ms: el iris se cierra sobre la pila hasta un hueco con aro rojo y se abre sobre la mesa | Círculos descentrados y la única marca roja en las esquinas (`bordes/cero.webp`). `turn`: un eco rojo se abre arriba (`eco`). `round-end`: la sala se apaga un momento (`silencio`) con un golpe sordo | `abierto` (un aro rojo alrededor de la pila) · `cerrado` (todo a oscuras salvo un hueco sobre la pila) | Golpe sordo y obturador; háptico `floor` |

- **Arte usado por examinador:** `floors/<id>.webp` (la mesa, por `ground(llave)`), `fichas/<id>.webp` (la ficha, ya desde C3), `bordes/<id>.webp` (el motivo) y la marca de `marcas/<id>.svg` (en línea, desde `arte.js`, recoloreada). `fronts/` y `eclipse/` son de C5. Lo que no es arte entregado está construido en código (la lupa, los aros, el polvo), como pide la guía.
- **Peso:** el paquete del Club no cambia (`club.<hash>.bin`, 2 267 278 bytes desde que C5 sacó las caras; el mismo hash que en `main`: `llaves` ya metía el piso, el borde y la ficha de cada uno desde C3), y sigue fuera del HTML y de la primera descarga. El CSS y los datos de los temas van en `juego` (Coleccionista: +6.8 KB sin comprimir, +2.0 KB con brotli 5; Fortuna: +5.6 KB, +1.0 KB; Quebranto: +3.6 KB, +0.2 KB; Cero: +4.4 KB, +0.9 KB).
- **Rendimiento** (`EXAMINADOR=<id> GPU=1 node tools/medir-club.mjs 11 4`, la mesa más grande del gate, 16 tazos, 390×844, CPU 4x; desde C4 cada tiro se mide hasta 900 ms después del reposo, para incluir el cambio de turno y el cierre de ronda). Con 4 tiros, p95 16.8 ms. Con 6 (la prueba termina: entran el cierre, el remate y la hoja), p95 33.4 ms, **igual que `main` con la mesa de admisión** (33.3–33.4): el salto es el cierre de la prueba, no el tema.

| Examinador | 4 tiros: p50 · p95 | 6 tiros, hasta el cierre: p50 · p95 | `main` (admisión), 6 tiros |
|---|---|---|---|
| El Coleccionista | 16.7 · 16.8 | 16.7 · 33.4 (3 corridas) | 16.7 · 33.3–33.4 |
| Madame Fortuna | 16.7 · 16.8 | 16.7 · 16.8 (2 corridas) | — |
| Don Quebranto | 16.7 · 16.8 | 16.7 · 16.8 / 33.3 (3 corridas) | — |
| El Número Cero | 16.7 · 16.8 (con la máquina cargada, 33.2–33.3; el Coleccionista, con la misma carga, 33.4) | 16.7 · 16.8 (1 corrida; otras cuatro vencieron el tiempo con la CPU al 100 %) | — |
- **Texto de la puerta:** «Abriendo el expediente…», aprobado por el PO el 27-dic (ya no es provisional).
- **Riesgos:** el barrido del Coleccionista pasa por debajo de la pila del rival. Las reglas de papel de la ficha (`ficha()` en `temas/comun.js`) pisan las de `section.cortinilla` de `index.html`: si F10 cambia la cortinilla de la TV, revisar que la ficha siga en papel. El p95 33.4 al cerrar la prueba ya estaba en `main`. **Bug fuera de C4 (también en `main`):** si el último tiro de la prueba de Quebranto sale en blanco, `mods/quiebre.js` saca el tazo de `m.table` sin reconstruir la mesa (la prueba ya cerró) y el dibujo, que lee `m.table[i]` por cada `world.pieces[i]`, lanza «reading 'id'» en `artKey`. El remate y la hoja llegan igual.

### Carga inicial (UX-1, ADR 0006)

Hallazgo crítico de la auditoría UI (26-dic): todo iba en base64 dentro de un HTML de 11.6 MB (6.4–6.5 MB con brotli, como lo sirve Vercel) y el loader no mostraba avance. El HTML autocontenido venía del primer build (`Tazos.html` se abre sin servidor y las pruebas lo usan con `file://`); la PWA solo lo envolvió. Ningún ADR lo había decidido.

- **Build:** `tools/build.js` saca el arte y el wasm de Rapier del JS. Un plugin de esbuild cambia cada `import "….webp"` por su clave y junta los WebP, tal cual, en tres paquetes: `inicio` (banqueta, atlas de los tazos 0–11, reversos de Gen I), `calle` (frentes de Gen I/II, reversos de Gen II) y `canal` (Canal 99 y `editions.webp`). Otro saca el wasm del base64 de `rapier.mjs` (el build falla si no lo encuentra exactamente una vez, por ejemplo al actualizar Rapier). En Node (pruebas, balance) Rapier no cambia.
- **Dos salidas:** `dist/index.html` (~230 KB: CSS, marcado, fuentes y el cargador) más `dist/a/` con `juego`, `rapier`, `inicio`, `calle` y `canal`, con hash en el nombre e inmutables (`vercel.json`). `Tazos.html` lleva el mismo manifiesto con `data:` URL y el JS en línea: sigue autocontenido y sigue pesando lo mismo (no es lo que baja un jugador).
- **Cargador (`src/cargador.js`):** va en línea en `<head>`, antes del CSS grande. Pide de inmediato wasm, juego e `inicio` (y todo si hay guardado), lee cada respuesta como stream y mueve la barra: 90 % bytes recibidos, 10 % etapas reales del arranque (física, imágenes decodificadas, fuentes). Debajo dice «Solo la primera vez» (sin cifra de MB, por decisión del PO: los bytes sin comprimir engañaban); al terminar de bajar, «Preparando la mesa…». Si falla el JS: «Sin señal · toca para reintentar».
- **Qué espera el arranque:** un jugador nuevo, solo wasm + juego + `inicio`: hasta abrir un sobre, jugar contra un rival o entrar a Canal 99 no ve otro arte. `calle` y luego `canal` se bajan tras el primer cuadro, y después se registra el service worker (así su precarga sale de la caché HTTP y no se baja dos veces). Esas pantallas están envueltas en `conResto` (sobres, De a mentís, De a devis, Reta) y `conCanal` (Canal 99, Logros): si lo suyo no llegó, muestran «Juntando los tazos…» o «Sintonizando Canal 99…» con avance. **Con un guardado en `localStorage` (`tazos.v1` o un respaldo `tazos.backup.*`) el arranque espera todo**, como antes (puede haber tazos de Canal 99, ediciones o un programa a medias desde el primer cuadro); a quien ya jugó le llega de la caché del service worker.
- **Service worker:** precachea `./`, manifiesto, íconos y todo `a/` (Canal 99 incluido: offline completo tras la primera visita). Un archivo de `a/` que ya está en una caché anterior se copia sin bajarlo: un deploy que solo cambia código ya no baja 6 MB de arte. Se actualiza bien desde el service worker de antes de UX-1 (probado con el `dist/` de `main` y en `test/e2e/carga.js` con `test/fixtures/sw-viejo/`).
- **Medición** (Playwright, 390×844, CPU 4x, `dist/` servido con brotli q5 como Vercel; 4G = 9 Mbps/60 ms, 3G rápido = 1.6 Mbps/150 ms; mediana de 5). La auditoría midió 14 s / 59 s sin compresión; con brotli, `main` daba:

| | Antes (`main`) | Después (UX-1) |
|---|---|---|
| Transferido hasta el primer tiro | 6.42 MB | 2.13 MB |
| Transferido en la primera visita (todo) | 6.42 MB | 6.18 MB (4.05 MB tras el primer cuadro) |
| Inicio interactivo, 4G | 8.6 s | 4.1 s |
| Primer tiro (Calentar), 4G | 8.9 s | 4.5 s |
| Inicio interactivo, 3G rápido | 34.1 s | 12.3 s |
| Primer tiro, 3G rápido | 34.4 s | 12.7 s |

Por categoría (brotli): Rapier 1.38 MB en base64 → 1.02 MB binario; HTML + JS 0.37 → 0.09 + 0.28 MB; `inicio` 0.67 MB; `calle` 1.81 → 1.87 MB y `canal` 2.13 → 2.18 MB (WebP: el base64 con brotli ya casi no pesaba de más, la ganancia es diferirlos). Para repetirla: `npm run build && node tools/medir-carga.mjs` (para otra versión, compílala y pasa su `dist/` como argumento).

- **Escenarios PNG:** fuentes de 1024 px optimizadas con oxipng. Mandíbula, profesor, mugre y rocco bajan de 600 KB sin cambiar un píxel y salen de la línea base. `gallo.png` era el único en color verdadero: pasó a paleta de 256 colores (como los otros siete, PSNR 39 dB, sin diferencia visible) y bajó de 2.2 MB a 851 KB; sigue en la línea base.
- **Riesgos aceptados:** sin señal antes de que lleguen `calle`/`canal`, esas pantallas dicen «Sin señal · toca para reintentar» (el resto del juego sigue). Una página vieja abierta durante un deploy que todavía no bajó `calle`/`canal` encuentra los archivos viejos borrados: el aviso recarga a la versión nueva. En 3G, un jugador nuevo que abre el sobre en cuanto entra espera unos segundos a `calle` (con avance).
- **Al agregar arte o pantallas:** ver §4.1 «Integrar arte» (la carpeta decide el paquete). Una pantalla que muestre tazos que el jugador no tiene, o arte de Canal 99, va envuelta en la puerta de su modo (`con.calle`/`con.canal99`, desde M12).

### Rendimiento en iPhone (perf/iphone)

Reporte del dueño en TestFlight: «se siente como 20 fps» en una partida normal. El teléfono estaba en ahorro de batería; en modo normal va muy bien.

- **Documentado: iOS pone un tope de 30.** Con el ahorro de batería, WebKit reduce `requestAnimationFrame` a la mitad: `halfSpeedThrottlingReasons` incluye `LowPowerMode` en [`AnimationFrameRate.cpp`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp), y lo reafirma el [bug 215745](https://bugs.webkit.org/show_bug.cgi?id=215745). También lo hace el calor extremo, si WebKit responde de forma agresiva. Los `setTimeout` se agrupan más. No encontramos cómo quitarlo desde la página ni desde la app. En pantallas de 120 Hz, WebKit prefiere 60.
- **Medido: qué perdía cuadros aun con el tope.** `tools/cuadros.mjs`, Chromium, 393×852 a 3x, CPU a 6x, tope de 30, antes y después intercalados, mediana de 5 rondas:

| Momento | Antes | Ahora |
|---|---|---|
| Soltar: el hilo se detiene | 114 ms | 17 ms |
| De soltar al primer golpe | ~420 ms | ~230 ms |
| Peor cuadro en el vuelo | 167 ms | 33 ms |
| Apuntando: trabajo por cuadro | 19.5 ms | 9.5 ms |
| Apuntando: dibujos por cuadro | 2.2 | 1 |
| Al asentarse: peor cuadro | 117 ms | 67 ms |

- **Causas y arreglos.**
  1. Soltar rehacía el mundo del tiro con sus 160 pasos de asentamiento. `engine.prepare` lo hace por partes desde que te toca; `fire` usa ese mundo si la mesa es la misma. El tiro es idéntico bit por bit (`test/engine.test.js`).
  2. El tirón se cobraba dos veces: el primer cuadro del tiro traía una marca de tiempo anterior a soltar, el tiempo salía negativo y la chapa esperaba otro tanto. `reparte` no acepta tiempo negativo.
  3. Cada movimiento del dedo dibujaba la mesa. Ahora pide un dibujo (`redraw`) y hay uno por cuadro, con la última posición: se ve en el mismo cuadro que antes.
  4. La mesa y las chapas se rehacían aunque nada cambiara. `firma` compara lo que entra al dibujo; si es igual, esa capa se queda. Con Aqua, imágenes por cargar o sin WebGL se dibuja siempre.
  5. De cada chapa se mandaban las dos caras a la GPU; va solo la que mira a la cámara.
  6. La pausa y la cámara lenta del golpe se redondeaban al cuadro: a 30 duraban más. Ahora duran lo que a 60, y un cuadro perdido se recupera hasta 0.1 s (0.05 si apuras al rival, que ya lleva el triple de pasos).
  7. El sobre avanzaba cuatro pasos por cuadro: a 30 caía en cámara lenta, el doble de tiempo. Ahora cae a su velocidad (`compas`), con los mismos pasos en el mismo orden.
  8. La transformación de los Malditos (sobre y vitrina) se pintaba en un lienzo por software y perdía cuadros con la CPU a 6x; ahora va acelerado. Se pinta unas 30 veces por segundo también con el tope; antes, unas 15.
- **Nada cambia a la vista.** Sin bajar resolución ni efectos. De 113 capturas de siete mesas con WebGL y reloj fijo, 106 son iguales al píxel; las otras difieren en 1 a 3 niveles de 255, salvo el aro punteado de Calentar, que se dibuja un cuadro después. El golden de dibujo bajó porque hay menos dibujos, no otros: el del tiro es el mismo sin el dibujo que soltar hacía de más.
- **WebKit de Playwright en Windows** dibuja sin GPU y no representa a un iPhone. Sirve para comparar: apuntando pasó de 336 a 136 ms por cuadro.
- **El medidor.** Ajustes, cinco toques al título. Deja la mesa quieta dos segundos (así sabe el tope), juega unos tiros y toca «Copiar informe». «Tope 30» es el ahorro de batería o el calor. «El juego tarda de más» señala código, y el reparto dice qué etapa; «no es el código del juego» señala la GPU o el sistema. No se guarda ni sale del teléfono; apagado, cada marca es una comparación.
- **Para no regresar:** `test/e2e/cuadros.js` cuenta dibujos y llamadas a WebGL por cuadro. Código nuevo que dibuje pide `redraw()`, no `render()`, desde un evento.
- **Supuesto, sin medir:** que CPU a 4x–6x se parezca a un iPhone 8 o X (los más viejos con iOS 16) en ahorro de batería. **Queda:** al caer la mesa se puede perder un cuadro (la frase del rival y el HUD obligan a recalcular el layout), con todo ya quieto.

### Assets por modo (M12, ADR 0005)

Implementa §3.11 del ADR 0005 sobre el mecanismo de UX-1. Se descarga lo mismo y en el mismo momento: `calle` y `canal` salen con el mismo hash. El contrato, como quedó, está en la enmienda «M12» del ADR.

- **Declaración:** cada modo tiene `src/modes/<id>/index.js` con `assets`: `grupos` (paquete → expresión sobre la ruta del WebP), `usa` (lo que espera su puerta), `espera` (el texto) y, opcional, `llaves` (WebP de `assets/` que el modo nombra por su ruta sin importarlos). Hoy: la calle, `grupos: { calle }`, `usa: ["calle"]`, «Juntando los tazos…»; Canal 99, `grupos: { canal }` (más `editions.webp`), `usa: ["calle", "canal"]` (la calle la suma el registro con `tambien`, porque un modo no nombra a otro), «Sintonizando Canal 99…»; el Club, `grupos: { club: /^assets\/club\// }` con `llaves: null`: registrado y vacío.
- **Build y cargador:** `tools/build.js` importa el registro (`src/modes/index.js`) en Node y arma `GRUPOS` con lo que declaran los modos (el primero que cumple, en el orden del registro; si ninguno, `inicio`). Un paquete vacío no se escribe. El manifiesto lleva `diferidos`, el orden de la precarga, que `src/cargador.js` usa en vez de su lista fija. **Por eso el código de un modo no importa arte**: lo nombra por su llave (§3.8), o el build y las pruebas en Node se rompen.
- **Puertas:** `src/activos.js` expone `ready(modo)`, `ensure(modo)`, `puerta(modo, abre)` y `con.<id>`, una puerta por modo del registro. `con.calle` y `con.canal99` reemplazan a `conResto`/`conCanal` en `game.js` (solo cambian esas llamadas y el import). El aviso es el `#sintoniza` de UX-1 con `data-modo`, para que un modo vista su espera (el papel en blanco del Club, C3).
- **Precarga y offline:** igual que en UX-1: tras el primer cuadro, los `diferidos` de a uno; después se registra el service worker, que precachea todo `a/`. Sin red después de la primera visita, cada puerta abre desde la caché (`test/e2e/carga.js`).
- **Para C4:** cambiar `llaves: null` por `llaves: /^assets\/club\//` en `src/modes/club/index.js`, sin tocar la infraestructura. Probado: sale un `club.<hash>.bin` de 2.66 MB, tercero en la precarga, fuera del HTML y de la primera descarga; el sitio completo queda en ~11.5 MB (tope 14 MiB) y `carga.js` pasa. Las imágenes salen de `imagen(llave)`/`url(llave)`, y la carta se entrega solo con `ready(modes.club)`.
- **Medición** (`node tools/medir-carga.mjs`, mediana de 5, igual que UX-1):

| | Antes (`main`) | Después (M12) |
|---|---|---|
| Transferido hasta el primer tiro | 2.14 MB | 2.14 MB |
| Transferido en la primera visita (todo) | 6.19 MB | 6.19 MB |
| Primer tiro, 4G | 5.8 s | 5.7 s |
| Primer tiro, 3G rápido | 14.3 s | 14.2 s |

  Byte a byte, la primera descarga (`index.html` + `juego` + `rapier` + `inicio`) pasa de 4 972 964 a 4 973 730 bytes sin comprimir (+766) y de 2 070 826 a 2 071 179 con brotli 5 (+353, 0.02 %): son las declaraciones de los modos y las puertas en `juego` y `diferidos` en el manifiesto. Los paquetes de arte no cambian.
- **Riesgos:** con un guardado el arranque espera todos los `diferidos`; cuando el Club tenga paquete, también el suyo (~2.7 MB más la primera vez tras ese deploy): decidir en C4 si el Club se saca de esa espera. La puerta de un modo espera su turno en la cola: si el jugador abre el Club antes de que bajen la calle y Canal 99, espera a los tres (en la práctica la invitación llega mucho después).

## 6. Trabajo realizado

Las fases 1.1–1.14 se dedicaron principalmente al lanzamiento, las colisiones, el peso y la presentación física.

En la última iteración se implementaron:

- Continuidad entre el tazo sostenido y el proyectil físico.
- Control de inclinación y origen.
- Filtrado de velocidad del gesto.
- Guía de contacto.
- Transferencia de impulso.
- Renderizado tridimensional.
- Cámara estabilizada.
- Efectos diferenciados por contacto.
- Pruebas de estabilidad con torres de diferentes tamaños.

Posteriormente se ejecutaron las fases 2–6:

- Partidas completas contra Lola.
- De a mentís y de a devis.
- Colección persistente.
- Sobres.
- Protección del inventario inicial.
- Selección del lanzador.
- Doce ilustraciones de Gen I.
- Inspección de tazos.
- Pantallas de selección, resultados y menú.
- Regresiones móviles.

La última entrega reunió 12 commits mediante PRs apilados y un único merge a main.

La fase 46 (PR #66) convirtió el juego en PWA instalable y jugable offline. Se verificó en Chromium: manifest sin errores, instalable, recarga offline sin errores y archivos servidos en producción. Pendiente: probar la instalación en un iPhone y un Android reales.

Hay 154 pruebas automatizadas (lógica, físicas, acabados, hápticos, maestrías, sobres y cortinillas), además del recorrido de Playwright, el harness de balance (`npm run balance`) y la simulación de campañas (`npm run campaign`).

### Maestrías, logros y ediciones (#99)

Lo vigente del plan que vivía en `PLAN-MAESTRIAS.md` (implementado en #99; el archivo se borró con el ADR 0003):

- **Impacto:** plástico, jumbo, metal y foil suenan distinto (audio sintetizado en capas, con variación por golpe) y se ven distinto. Los volteos se gradúan; el remate se reserva para barrer una torre de tres o más. En el último desempate de calle, la cámara lenta dura un poco más. Respeta silencio y movimiento reducido. Sin voces ni ambiente.
- **Logros y récords:** van en la misma partida local. Tiros propios de calle contra la CPU y programas ganados se cuentan por separado. Práctica, reta local y tiros rebobinables de campaña no cuentan para récords de lanzamiento. Los premios se resuelven antes de guardar el resultado. El álbum histórico se conserva y las variantes protegidas se ven en la ficha del personaje. No cambia la fecha del sobre gratuito.
- **Maestrías:** cuatro rutas por lanzador (precisión, cantidad, victorias) y una edición ilustrada por ruta, sin mejoras de potencia. Los valores iniciales son hipótesis de balance: revisarlos tras probar con jugadores que tengan los cuatro acabados. Sin retos diarios.
- **Qué volver a probar si se tocan:** guardado anterior, recarga, entrega única, abandono, cambio de material, sobres y filtros; la portada en 320 × 568 y 390 × 844; móvil con sonido apagado y movimiento reducido; las ediciones en mesa y en álbum.

### Logros por modo y aviso de desbloqueo (reemplaza #102)

El PR #102 se cerró sin mergear porque era anterior al refactor F2 y al bus de progreso. Se rehízo encima en `feat/logros-avisos-v2`, sin cambiar metas, premios, balance ni el guardado.

- **Logros por modo.** Una pestaña por modo que declara logros en `src/modes/<id>/progress.js` (`logros.label`, `logros.records`: [contador, texto], y sus metas por `questsOf(id)`), en el orden del registro, y al final **Maestrías** (las metas de cada acabado no son de ningún modo). Hoy: Calle (6, récords Victorias, Mejor racha y De un tiro), Canal 99 (3, récords Programas, Programaciones y Sin revancha) y Maestrías (12). El Club no declara logros y no tiene pestaña. Cada pestaña dice su cuenta; el medidor de arriba dice cuántos van y cuántos faltan para el siguiente sobre (holográfico o metálico garantizado). Lo nuevo va primero con la marca «Nuevo», la pestaña con algo nuevo lleva «•» y abre primero; lo que falta va antes que lo cumplido, con barra si la meta cuenta de a varios. Las maestrías son una ruta por acabado que se abre y se cierra; si la edición ya está en el álbum, «Ver edición en el álbum» la abre. El botón del sobre de logros dice «(1/n)» si hay más de uno.
- **Aviso de desbloqueo.** Al cerrar una partida de calle o un programa de Canal 99 (también el sábado completo), los resultados llevan bajo el título un solo aviso con lo que se desbloqueó: «Logro desbloqueado» o «N logros desbloqueados», el primero y «+N», y una línea «Edición · …» por cada maestría completa. Sale de lo que anotaron los suscriptores del bus (`m.unlocks`), no de lógica por modo; `matchEndScreen` lo pinta primero. Vive dentro de la pantalla (se va con ella, sin capa ni temporizador), no recibe toques (no tapa botones) y su sello de entrada no se anima con movimiento reducido. Reemplaza la insignia de logro que tenía la calle.
- **Dónde está:** la vista pura `logrosView(s, recent)` en `src/mastery.js`; la página, las pestañas y el aviso en `src/ui/logros.js`, y su CSS (con respaldo `sans-serif` en cada familia) en `src/ui/logros-css.js`. El CSS viejo de `.masteries` salió de `index.html`.
- **Pruebas:** `test/logros.test.js` (secciones desde `questsOf`, orden, sobre siguiente, lo que anota el bus, la edición, el aviso agrupado) y `test/e2e/logros.js` (pestañas y cuentas, rutas de maestría que se abren, la edición en el álbum, 390×560). `mobile.js` revisa el aviso al cerrar el sábado de Canal 99 y que se va al abrir el premio.

### Canal 99 · TeleTazos (fases 54–69)

Diseño completo en la rama `design/canal-99-teletazos`, carpeta `docs/canal-99`. Es la campaña: una programación de sábado de 1999 en la que cada programa es una partida con una regla propia, y ganarla completa da un tazo lenticular exclusivo.

- Programas (los ocho están implementados): Súper Pancho (tira con todo), Mugre y Pelusa (dos torres, se turnan), Chicas del Apocalipsis (cambian de poder cada ronda desde la fase 65: gravedad, repetir tiro, imán), Capitán Mandíbula (tres tazos con escudo), Rocco (dos paredes; rebotar en la del fondo antes de pegar vale doble), Profesor Desastre (el tazo marcado que sobrevive se copia), Ultra Gallo Z (cargar un tiro a cambio de otro) y El Show de Tito (jefe final por mangas).
- Programación: dos programas sorteados de cada bloque, en orden de hora, y Tito al cierre (5 episodios). La primera programación de la cuenta siempre abre con Pancho.
- Entrada: Jugar → Canal 99. Guía de TV, cortinilla con la regla y partida con tazos prestados (`play: true`): el inventario nunca cambia.
- Pancho: torre de 9, seis tiros por lado, gana quien voltea más. Tira a máxima potencia con ángulo errático. En la física real nunca volteó más de 3 de una torre nueva (promedio 0.56, parecido a Lola).
- Tito: al mejor de tres mangas (fase 62; antes se jugaban siempre las tres), de tres tiros por lado, alternados sin repetir. Con 2–0 se acaba; la tercera solo se juega con 1–1 y la abre un volado. Desde la fase 69 sus mangas son el repaso de tu sábado (la regla de un programa de la mañana, la de uno del segundo bloque y Fin de transmisión) y tira con lanzador metálico; antes eran Repetición (copiaba tu último gesto reflejado), Zapping (tiraba como Pancho) y Fin de transmisión. Comenta solo lo que pasó («¡Otra vez por la izquierda!»).
- Empates: un tiro por lado sobre pilas idénticas hasta que alguien voltee más.
- Formato (fase 62, decisión del dueño): **seis turnos por lado, alternados** (`SIDE`), en lugar de doce tiros compartidos. Cada turno empieza con un tiro que gasta uno de tus seis. Si volteas, el tiro siguiente es **libre**: no gasta un turno tuyo ni se come uno del rival. La racha topa en **tres tiros seguidos** (`RUN`: el del turno y hasta dos libres); al tercero el turno pasa aunque voltees. Un volteo en tu sexto turno también da sus tiros libres. Así cada lado tira sus seis turnos pase lo que pase, y quien abre ya no puede llevarse medio partido con una racha antes de que el otro tire. Antes (fase 58), con los doce compartidos, una racha del rival se comía tus turnos: en playtest Gallo ganó 7–0 con un solo tiro tuyo, y en el harness uno de los lados tiraba 4 o menos de los 12 en el 13% de las partidas. Se eligió tope de tres seguidos (no tres libres) para no alargar el turno del rival: con tres libres, una racha de Pancho era de cuatro tiros sin que tocaras la mesa.
  - Contabilidad: `canal.shots = [tuyos, rival]` son turnos gastados y `canal.free` marca que el tiro en curso es libre. `tv.turnOf(m)` da el «TIRO n/6» del HUD, con «· EXTRA» en los libres. Las partidas guardadas antes de la fase 62 traían `shots` como número; `tv.spent` lo reparte por alternancia al cargarlas.
  - Reglas de programa: Mugre y Pelusa se siguen turnando en cada tiro, libres incluidos. Profesor cierra ronda cada dos cambios de turno. Las Chicas cambiaban cada cuatro; desde la fase 65 cambian cada dos (ver abajo). Gallo: **cargar gasta el tiro en que estás**: en un tiro de turno gasta ese turno; en un tiro libre gasta solo ese tiro libre, sin tocar tus seis. Solo se puede cargar si te queda un turno para soltar la carga. Cargar corta la racha. Refresco Relámpago: el tiro que te devuelve tras fallar también es libre. Rebobín y Vicky restauran el conteo junto con la mesa.
- Cierre anticipado (fase 62): el programa termina en cuanto el resultado ya no puede cambiar (`tv.settled`). El cálculo es conservador (`tv.reach`): lo más que puede sumar el que va abajo es cada tazo en la mesa (con escudo de Mandíbula o pegado por Pegatodo, también), más las copias del Profesor que faltan, y todo al doble en Rocco. Si ya no le queda tiro, es 0. Cierra solo si ni empatando alcanza, porque un empate todavía lleva al desempate. Mientras manda Vicky no cierra nunca: su repetición puede quitar volteos. Tampoco cierra en desempate. Los comerciales no suman tazos: Rebobín y Relámpago solo devuelven un tiro y necesitan que te quede uno, cosa que ya se cuenta, y Pegatodo solo resta. En Tito se aplica por manga: como su pila se rellena, cada tiro que le quede vale una pila entera (7), así que en la práctica cierra la manga cuando a quien va abajo ya no le quedan tiros. El aviso sale en la línea de abajo mientras la mesa se asienta («¡Ya es tuyo! A Pancho ya no le alcanzan los tazos» / «¡Ya no te alcanzan! Pancho ya ganó»). Después viene la pantalla con ese título y el marcador. En el harness, dos de cada tres programas se deciden antes del último tiro.
- Resultados (fase 62): marcador grande (`.marcador`, papel con sombra chile, como `.regla`) con el puntaje del partido, dobles de Rocco incluidos. El desempate va aparte, debajo («Desempate 3–0»), y no se suma (`tv.tally`; `canal.tied` guarda el empate y `canal.tb` lo del desempate). Antes decía «6–3» cuando había sido 3–3 y 3–0 en el desempate. En Tito, el marcador muestra las mangas. El HUD hace lo mismo al terminar el desempate.
- Una revancha por programa (fase 61; antes era una para toda la programación y casi nadie terminaba) con la misma pila; en la revancha abres tú (fase 59: con el mismo volado y el azar sembrado del rival, la revancha repetía la misma partida tiro por tiro). Se marca con `tour.again`; los programas siguientes vuelven a sortear. La segunda derrota en el mismo programa corta la señal. Rendirse cuenta como derrota.
- Premio: los ocho exclusivos son IDs 48–55, familia 6 «Canal 99». Nunca salen en sobres, bolsas de rivales ni inventario inicial (`PACKED = 48`). Desde la fase 66 (decisión del dueño) el diseño sale de los cinco programas de esa programación (`tv.pick(c, r, eps)`), y entre ellos siempre se prefiere uno no descubierto (`canal.found`); con todos los de esa programación descubiertos, cualquiera de ellos. Antes podía salir un programa que no te tocó y solo las tres primeras victorias preferían lo nuevo. Se decide y se guarda en una sola escritura; si la apertura se interrumpe, la bolsa vuelve con la misma pieza.
- Marco de tele (fase 61): durante los programas, `#tv` (en `index.html`, encima de la mesa y debajo de los controles, sin recibir toques) agrega líneas de barrido, una franja brillante que baja lenta, bordes oscuros de tubo, «EN VIVO» con punto rojo y el 99 abajo a la derecha. `board()` lo muestra solo si `match.canal`; `home()` lo quita. Con movimiento reducido no se anima.
- Despedida (fase 61): al descubrir los ocho (`canal.found`), `tv.memento` entrega una sola vez el ID 56 «Elenco de Canal 99», noveno lugar de la familia 6, con `safe: true` (nunca se arriesga) y procedencia «Despedida de Canal 99». `SERIES` son solo los ocho primeros, así que el 56 nunca sale como premio. Se revisa después de cada premio y al abrir Canal 99, para que una partida guardada que ya tenía los ocho también lo reciba. Pantalla «Fin de transmisión» con la despedida de cada anfitrión (`lines.bye`), botón «Apagar la tele» con el apagado de tubo (línea, punto blanco, negro) y la revelación del lenticular. `canal.memento = { uid, shown }` evita repetirla.
- Lenticular: tomas A/B en `assets/canal99` (WebP de 320 px, ~600 KB). Álbum y vitrina muestran la toma B al inclinar. En la mesa (fase 60) la toma sale de la inclinación real del cuerpo (`tv.lens`): plano es A; desde ~5° entra B en 16 franjas verticales y a ~20° es B completa. Aplica a piezas, lanzador en la mano, en vuelo y al reverso (barras → estática). Va codificado en la clave de arte (+10000 × paso), así que sirve igual en Three.js y en el respaldo Canvas.
- Estado: `state.canal = { tours, wins, found, tour, prize }`; la partida en curso vive en `state.active.canal` con semilla y cursor del azar. Fase 63 agrega `next` (semilla que la guía ya sorteó), `last` (los programas de la programación anterior), `aired` (programas ganados en total), `parked` (programa dejado para después) y `prize.eps`.
- HUD y claridad (fase 63):
  - **Turno siempre visible.** Durante los programas el logo TAZOS de la esquina se va (`main.onair`) y en su lugar está `#turno`: «TU TURNO» en amarillo o «TURNO DE PANCHO» en papel; «DESEMPATE · …» en desempate y «FIN DEL PROGRAMA» al terminar. La línea de abajo (`p`) queda para avisos (poderes, comerciales, Tito, cierre anticipado): ya puede decir «Chicles Pegatodo: un tazo se quedó pegado» sin que se pierda de quién es el turno. Fuera de Canal 99 no cambió nada.
  - **Marcador.** Tres renglones con jerarquía: el marcador (19 px), la cuenta («TIRO 3/6 · EXTRA 1/2», la racha visible con su tope; en Tito «MANGA 2/3 · 0–1 · TIRO 1/3»; «FINAL» al terminar) y la regla activa en una etiqueta de papel (Itzel/Vicky/Nina, la carga de Gallo, copias del Profesor, rebote ×2). Desde la fase 67 la etiqueta va en un solo renglón, en su propia fila bajo el encabezado y del ancho de él; se oculta con menos de 750 px de alto (720 en teléfonos de ≤ 340 px de ancho, con la etiqueta a 12 px) porque ya no cabe entre el encabezado y el nav; sigue en el «?».
  - **Ayuda sin tapar la mesa.** Botón «?» junto a Menú: abre `#tip` en la franja bajo el nav con «Cómo se gana» y «La regla». No recibe toques; se cierra con otro toque o al tirar. *(Fase 68: se quitó; la ayuda está en la pausa.)*
  - **Tutorial que se retira.** A partir de la segunda lección, cada consejo se retira solo después de `SHOWN = 3` tiros tuyos con él a la vista, aunque no lo hayas cumplido (la primera, «pon el dedo y desliza», solo se va cumpliéndola). En Canal 99 no sale ninguno si ya entraste a Calentar (`state.warmed`) o ganaste un programa (`canal.aired`, `wins` o `tour.at > 0`). Se interpretó «completó Calentar» como haber entrado: es lo primero que pide el menú a una cuenta nueva.
  - **Guía con los cinco programas.** Al abrir Canal 99 sin programación, `tv.preview` sortea la semilla (`canal.next`) y la guía muestra los cinco; «Sintonizar» usa esa semilla, así que salen exactamente esos. Antes mostraba el placeholder `TOUR` (Pancho / Tito), que se quitó. Programaciones idénticas: solo hay 12 posibles para la primera (Pancho fijo) y 18 después, sin memoria, así que repetir era 1 de 12–18. Ahora `tv.lineup` vuelve a sortear (determinista, con la misma semilla) si sale igual a la anterior (`canal.last`).
  - **Identidad.** `tv.team`: «Las Chicas» y «Mugre y Pelusa» en resultados, cierre anticipado («A Mugre y Pelusa ya no les alcanzan…») y frase final. En juego, el HUD sigue nombrando a quien tira (Vicky, Pelusa). Al terminar, `tv.host` da el equipo: antes el HUD de las Chicas saltaba a la chica siguiente porque el último cambio de turno ya contaba.
  - **Tito.** Contador «TIRO n/3» por manga (`tv.titoTurn`) y, al cerrar cada manga, una tarjeta grande `#flash` («¡Manga para ti!» / «Manga para Tito» con las mangas, o «Manga empatada · desempate»).
  - **Cortinillas** con «Cómo se gana» bajo la regla (`tv.format`): «6 tiros por lado. Si volteas, repites, hasta 3 seguidos. Gana quien voltee más.»; Tito: «Gana dos mangas y se acaba…». La pausa muestra lo mismo. *(Fase 68: solo en la primera cortinilla de la cuenta; siempre en la pausa.)*
  - **Salir y seguir después.** En la pausa, junto a Rendirse. El programa se guarda tal cual en `canal.parked`, aparte de `state.active`, para que jugar De a mentís mientras tanto no lo borre (y no se pueda usar para reiniciar un programa que vas perdiendo). No gasta la revancha. Jugar → Canal 99 lo retoma («De vuelta en …»); el menú dice «A medio programa: …». Antes la partida ya se guardaba, pero solo se podía salir rindiéndose.
  - **Victoria de la programación.** Ganarle a Tito muestra primero «¡Ganaste el sábado!» con el marcador de mangas y la guía toda palomeada (`prize.eps`), y luego «Abrir tu premio». La bolsa, al abrirse, sube y se desvanece en lugar de caer 40vh sobre «Saltar».
- Balance (fase 61): todos los anfitriones menos Pancho tiraban mejor que Lola, y con una sola revancha la programación completa casi nunca se ganaba. Se abrió la puntería de cada uno con curva (mañana más suave, Tito al cierre). `npm run balance` juega cada anfitrión contra el «aprendiz» en partidas de 9 tazos; debe ganarle al menos 33% a cada uno y 45% en promedio. Solo simula el estilo de tiro, no la regla de cada programa.
  - Fase 62: el harness juega el formato nuevo (seis turnos por lado, tiros libres hasta tres seguidos y la mesa vacía termina el programa, como en el juego; antes rellenaba). Agrega el gate «el volado no decide el programa»: quien abre debe ganar 60% o menos. Antes / después, aprendiz contra cada anfitrión: Pancho 55 → 41%, Mugre 57 → 51%, Chicas 46 → 61%, Mandíbula 57 → 48%, Rocco 43 → 44%, Profesor 40 → 42%, Gallo 50 → 48%, Tito 42 → 50%; promedio 49 → 48%. Con 60 partidas por anfitrión, cada tasa se mueve ±6%, así que los cambios por anfitrión están dentro del ruido salvo quizá Pancho y Chicas. Quien abre gana 54% (con el formato viejo y la misma muestra, 55%): en este modelo el volado pesaba poco en promedio, pero sí había partidas en que un lado se quedaba con 4 tiros o menos (13%). Eso ya no puede pasar. No se tocó la puntería de nadie: eso queda para la fase 66, con la simulación de campañas completas.
- Comerciales (fase 61, rediseñados en la 64): tras cada victoria antes de Tito sale «Corte comercial» con dos marcas. Hay un solo lugar por programación (`tour.ad`): elegir otra reemplaza la que traes. La que traes aparece en la barra de arriba; en tu turno la tocas, confirmas y queda activa (`canal.ad`) hasta que surte efecto. No se usan en desempates ni en la última manga de Tito. El corte se marca con `tour.seen`, así que salir y volver no lo repite ni lo salta.
  - **Cereales Dinamita** (64): tu próximo tiro **estalla en el primer tazo que toca** (`BLAST` en `physics.js`, se pasa como `params.blast`, así que la repetición tras recargar da lo mismo). Ese tazo voltea pegues como pegues (calidad mínima 0.62). Hasta la fase 64 el golpe también bajaba más por la columna (0.85) y volteaba el de abajo; la fase 66 lo quitó con los datos de campaña (ver «Balance de campaña»). Ya no toca la fuerza: antes era ×1.2, no servía si ya tirabas fuerte (el factor de fuerza satura en 0.62) y te pasabas de largo. En la física real, torre de 9, 60 tiros iguales con y sin Dinamita: novato 0.10 → 2.02 volteos por tiro, aprendiz 0.47 → 2.42, experto 1.42 → 3.70, quien tira con todo 0.75 → 2.38; solo falla si no toca ningún tazo (2% del novato). Sigue sin juntarse con la carga de Gallo. Se ve: estela de mecha naranja mientras vuela y «¡BOOM!» con dos aros al pegar, con golpe grave.
  - **Chicles Pegatodo:** el próximo tazo que voltee el rival se queda pegado boca arriba y no cuenta. No sale con Mandíbula (sus escudos ya hacen eso). Se ve (64): chicle rosa con hebras y «¡PEGADO!» sobre ese tazo.
  - **Refresco Relámpago** (64): **turno de regalo**: el primer tiro de tu próximo turno no se descuenta de tus 6, aciertes o falles (`canal.gift`). Si lo activas en un tiro libre, espera a tu siguiente turno. Antes repetía el tiro tras un fallo, igual que Rebobín pero sin rebobinar la mesa, y en playtest se sentían iguales: ahora un fallo sí pasa el turno y Relámpago te deja un turno más al final (7 contra 6). No sale con Tito. Se ve: destello de rayo «⚡ TURNO DE REGALO».
  - **Lentes Rayos X:** tu próximo tiro sin temblor de mano. Se ve (64): mientras apuntas, el aro lleva un segundo aro dorado y «EXACTO»; al soltar, un aro dorado marca justo dónde cae.
  - **Videoclub Rebobín:** tu primer fallo con él activo se rebobina (mesa, marcador y tiros, como Vicky) y repites. No sale con las Chicas. Se ve (64): cinta VHS «◀◀ REBOBINANDO» con barrido.
  - Pegatodo y Rayos X se apartan del diseño original («retener el disco que sale de la cancha» y «prever la zona de impacto») porque el juego ya regresa lo que sale del círculo y el aro ya marca dónde cae el tiro.
  - **Corte comercial (64):** se elige tocando la tarjeta del producto: se marca «¡Elegido!» y la otra se apaga; un solo botón abajo confirma por nombre («Llevarme Dinamita», «· dejo Rayos X» si cambias). Hasta tocar una, dice «Toca un producto» y está desactivado. El otro botón dice «Me quedo con lo que traigo · Rayos X» si traes uno, o «Saltar comerciales».
  - **Sorteo (64):** cada programación baraja las cinco marcas una vez con su semilla (`tv.reel`) y cada corte ofrece las dos siguientes que encajan con el programa y no son la que traes. En los cuatro cortes salen las cinco y ninguna más de dos veces; dos cortes seguidos nunca ofrecen el mismo par. En 400 programaciones cada marca sale 640 ± 15% veces; Relámpago menos (488), porque no se ofrece antes de Tito, donde no se puede usar. Antes, una programación ofreció Dinamita en cuatro de cinco cortes y nunca Refresco.
  - **Estados (64):** el botón de la barra pulsa (color y brillo, sin moverse) cuando lo puedes usar; está gris cuando no, y al tocarlo dice por qué (`tv.adBlock`: «Desempate: aquí no hay comerciales», «Última manga de Tito…», «Rebobín no sale en este programa: Vicky ya rebobina», «Dinamita no se junta con la carga de Gallo»); activo dice «✓ Dinamita al aire» y al tocarlo, qué espera. Al surtir efecto desaparece con su efecto y su aviso. Si el programa termina (o te rindes) sin que se dispare, **vuelve a tu lugar** (`tv.unspent`) y los resultados dicen «… no se llegó a usar: lo conservas.». El botón va al final de la barra, después de Cargar, así que no se mueve cuando aparece Cargar en Gallo.
  - **Efectos (64):** cada uno dura menos de un segundo, sobre la mesa y sin recibir toques (`#fx` y marcas en el canvas); ninguno alarga una espera. Con movimiento reducido no se anima. Los sonidos son los clips que ya había, a otro tono.
  - Cierre anticipado con los comerciales nuevos: sigue siendo conservador. Dinamita voltea más de un tiro, pero nunca más de lo que hay en la mesa, que `tv.reach` ya cuenta completo; Relámpago y Rebobín necesitan un tiro tuyo para dispararse, y con uno solo ya cuenta toda la mesa; con cero, ninguno puede hacer nada. Hay prueba de que con Relámpago tiras 7 turnos y de que `reach` da 0 sin turnos aunque esté activo.

- Reglas legibles (fase 65):
  - **Rocco: el rebote ya se puede hacer.** Antes era imposible, y no por la cámara: la lectura del golpe (`physics.js`) buscaba el tazo bajo el punto al que apuntaste, que en un rebote es la pared, y lo leía como roce lateral (calidad × 0.2). En la física real, 0 de 240 rebotes volteaban. Ahora, si el lanzador toca una pared antes que la pila (`walled`), sale de ella como de una banda de billar, bajo y por la línea reflejada (`BANK.e` de su velocidad sobre el piso, entre `BANK.speed`), y el golpe se lee donde toca la pila: el tazo de hasta arriba de esa columna, con lo de frente que llegue (`BANK.square`: de frente muerde completo, rozando nada), tu inclinación y tu fuerza, por `BANK.q` = 0.6. Voltea uno, que vale dos. No hay paredes laterales: a 390 px de ancho quedarían fuera de la pantalla (x = ±3.1 ya es el borde), así que la pared del rebote es la del fondo, detrás de la torre, que la cámara por defecto muestra entera bajo el nav. Se dibuja como barda con cinta amarilla y «REBOTA AQUÍ: VALE DOBLE» en la que queda al fondo (si giras la vista, la otra); al apuntar cerca de ella, la guía pinta en naranja el camino de regreso y «REBOTE: DOBLE»; al tocarla salen chispas y «¡REBOTE!»; la lectura dice «TÚ · Rebote · … · 1 volteado ¡valen doble!» y la línea «Vuelves a tirar · +2 ¡de rebote!». Tasas en la física real (`npm run balance`, tiro a la etiqueta de la pared con el dedo desviado ±0.5 de mesa ≈ ±30 px): novato rebota 86% y voltea 15% de sus tiros (0.30 puntos por tiro, contra 0.35 tirándole directo a la torre), aprendiz 91% y 26% (0.53 contra 0.41 directo, medido aparte con 200 tiros), experto 100% y 84% (1.68 contra 1.38). O sea: a ciegas no conviene y con puntería paga. Hay gate nuevo en el harness (aprendiz ≥ 15%, experto ≥ 50%, el novato no gana más de 30% rebotando). En el juego, 30 deslizadas rectas desde la cámara por defecto con Playwright a 390×844: 28 rebotaron y 15 voltearon (50%). Rocco (la CPU) sigue sin rebotar; `tv.reach` ya cuenta todo doble, así que el cierre anticipado no cambia.
  - **Profesor: la diana a la vista.** El primer marcado es el tazo de hasta arriba de la torre; los siguientes se sortean entre los que no tienen nada encima (`tv.resolve(m, who, n, open)`, que el juego calcula con `uncovered()`); sin esa lista, cualquiera original, como antes. Sobre el marcado flota una diana naranja (el color de su marca) con «COPIA EN 2 TURNOS» / «COPIA EN 1 TURNO» (`tv.roundIn`), y la etiqueta de regla dice «Copias 1/3 · se copia tras este turno». La decisión es tuya: voltearlo ya o dejar que la mesa crezca.
  - **Mandíbula: tres estados.** El escudo intacto ya no lava el arte con un velo blanco: lleva una banda de acero brillante con remaches y un escudo arriba, y su canto es acero claro (`EDGES` en `finishes.js`, también en el respaldo Canvas). Roto (`d.cracked`, nuevo en `tv.spare`): la banda en cuatro pedazos oscuros, grietas, el escudo partido con una grieta naranja y el canto óxido; cuenta como cualquier tazo. El normal no cambia.
  - **Chicas: las tres juegan.** Cambian cada ronda (`WINDOW` = 2 cambios de turno, un turno de cada lado): Itzel, Vicky, Nina, Itzel, Vicky, Nina. Cada una manda cuatro turnos, dos de cada lado, y las tres ya salieron al terminar el sexto turno, así que ni un cierre anticipado ni una racha dejan fuera a Nina. La etiqueta dice «Vicky: … · sigue Nina en 2 turnos» / «tras este turno» (`tv.nextGirl`). Vicky: la copia para deshacer es la del tiro que acabas de tirar (`keep` la borra si tiras con otra chica), y vale si ese tiro fue con Vicky aunque al fallar ya mande Nina: el segundo lado de la ronda también puede repetir. Mientras se pueda deshacer el último tiro, `tv.settled` no cierra.
  - **Gallo.** «Cargar ⚡ 1/2» no desaparece en tus turnos: se pone gris y al tocarlo dice por qué (`tv.chargeBlock`: «Ya no te queda un tiro para soltar la carga», «Carga al máximo ⚡ 2/2…», «Desempate: aquí no se carga»). Una sola notación: «Carga ⚡ tú 1/2 · Gallo 0/2». La descarga se ve: aro dentado dorado y «⚡ ¡DESCARGA!» al primer golpe, la carga sale de la etiqueta al tirar, y la lectura termina en «carga ⚡ descargada» o «carga ⚡ perdida» si no tocó nada. Carga en espejo: Gallo cargaba con 35% cada vez que la pila seguía alta, y tu carga la deja alta, así que contestaba la tuya y se anulaban. Ahora nunca carga mientras tú traes carga ni cuando va ganando.
  - **Pancho.** No se encontró una palanca nueva que no cambiara el programa; se hizo legible: la regla explica la decisión (la torre, que de un golpe al borde puede dar dos, o un suelto), la etiqueta dice «Pancho tira con todo» y tras su tiro la línea dice «¡Con todo! Dejó 3 sueltos · Tu turno».
  - **Lectura del tiro.** Ya no dice «Fuera» después de pegarle a una pieza: el roce lateral dice «De lado» (`GLANCE`) y un golpe muy pasado, «Muy pasado». El «¡de rebote!» de cuando voltea otro tazo que el leído pasó a «¡de carambola!», para no confundirlo con el de Rocco. Después de cargar con Gallo, la lectura dice «TÚ · cargaste ⚡ 1/2 · tu próximo tiro la suelta» en vez de quedarse con el tiro anterior.
  - **Encabezado en desempate (pendiente de la 63).** A 390 px «DESEMPATE · TU TURNO» se cortaba y empujaba el SFX fuera de la pantalla. Ahora el letrero dice «Desempate · tú» / «Desempate · Pancho», la cuenta «EMPATE 3–3 · UNO Y UNO», y el marcador cede (`min-width: 0`) antes de que los botones salgan.
  - **Recorrido móvil determinista.** `mobile.js` esperaba hasta 60 s «Tu turno» con Pancho, que dependía del volado de una semilla al azar (y una racha de Pancho podía cerrar el programa antes). Ahora fija la semilla de la guía a una programación que abres tú (`opener()`).

- Premio y balance de campaña (fase 66):
  - **Premio de lo jugado.** Ver «Premio» arriba. Los ocho siguen alcanzables: Tito cierra todas las programaciones y cada uno de los otros siete sale en alguna (prueba que recorre `lineup` y otra que gana programaciones hasta tener los ocho y la despedida). La escritura sigue siendo una sola (`award`) y la despedida (ID 56) no cambió. Se quitó el tope de «tres primeras victorias»: con él, sobre los programas jugados, los ocho costaban ~53 programaciones a quien completa 42%; prefiriendo siempre lo nuevo, ~21. La pantalla de victoria dice «Tu premio: el lenticular de uno de ellos».
  - **Simulación de campañas** (`campaign.js`, `npm run campaign`, ~20 min en 15 hilos con la muestra completa). Sábados enteros en la física real: cada programa con su regla de `canal.js` (`resolve`, escudos, Pegatodo, Rebobín, Vicky, gravedad de Itzel, imán de Nina, carga y descarga de Gallo, paredes y rebote de Rocco, marcas y copias del Profesor, mangas de Tito y su copia en espejo), los tiros de los anfitriones con `tv.hostThrow` y la semilla de la programación, la revancha, los cortes comerciales y el premio con `award`. Lo modelado es la mano (novato / aprendiz / experto de `balance.js`, ahora separando lo que quisiste de la temblorina, para que Rayos X quite solo la temblorina) y las decisiones: el comercial mejor clasificado del corte (orden medido: Dinamita, Pegatodo, Rayos X, Rebobín, Relámpago) y usarlo en el primer turno que se pueda; Rocco: rebotar si tu mano lo paga (aprendiz y experto), directo si no (novato); Profesor: ir por la diana si no tiene nada encima; Vicky: repetir tus fallos; nunca cargar con Gallo. La cámara es fija (yaw 0).
  - **Antes / después** (64 cuentas por perfil que juegan sábados hasta tener los 8, tope 60):

    | perfil | programaciones completas | programaciones hasta los 8 (media) |
    |---|---|---|
    | novato | 4% → 11% | no llega en 60 → 51.5 (17 de 64 cuentas) |
    | aprendiz | **31% → 50%** | 44.1 (31 de 64 en 60) → **17.9** (64 de 64) |
    | experto | 96% → 98% | 22.2 → 8.9 |

    Por programa, aprendiz, gana a la primera · la revancha: Pancho 53·41 → 69·58, Mugre 63·46 → 72·55, Chicas 80·54 → 79·64, Mandíbula 65·38 → 72·57, Rocco 62·34 → 70·49, Profesor 56·38 → 71·55, Gallo 71·47 → 72·47, Tito 61·45 → 69·50. La revancha se gana menos que el primer intento porque repite la pila y el azar del anfitrión que ya te ganó (desde la fase 73 ya no los repite). Antes, 993 de 2582 premios eran de un programa que no se jugó; después, 0 de 1548.
  - **Comerciales** (misma semilla con y sin, usado en el primer turno, 80 partidas por programa; promedio de puntos de victoria del aprendiz): antes Dinamita +29, Pegatodo +14, Rayos X +9, Rebobín +6, Relámpago +2. Dinamita volteaba 2.13 por uso contra 0.39 de un tiro normal y por sí sola ganaba casi un tercio de los programas (Rocco +49: el rebote la duplicaba). **Se bajó**: ya solo voltea seguro el primer tazo que toca (`BLAST = { q: 0.62 }`, sin `depth`). Después: Dinamita +12 (1.07 volteos por uso), Pegatodo +13, Rayos X +7, Rebobín +5, Relámpago +2; novato +12/+12/+4/+3/+2; al experto casi nada le cambia (0 a +2). El texto del comercial dice «el primer tazo que toque voltea seguro».
  - **Puntería de los anfitriones.** Con Dinamita bajada el aprendiz completaba 18%. Solo se abrió la dispersión de puntería (`style.aim`), programa por programa, con un barrido en la física real (aprendiz contra cada anfitrión a ×1, ×1.4, ×1.8, ×2.4) y luego sábados completos: Pancho 0.65 → 1.25, Mugre 0.8 → 1.15, Chicas 0.8 → 0.88, Mandíbula 0.72 → 1.2, Rocco 0.65 → 1.15, Profesor 0.62 → 1.15, Gallo 0.7 → 0.85, Tito 0.55 → 0.7. Profesor y Rocco eran los muros y Chicas el más suave; fuerza, inclinación y reglas no se tocaron. Con la muestra de ajuste (otras semillas) el aprendiz completa 46%; con la del informe, 50%: la meta 40–50% queda en medio de las dos.
  - **Gate en `npm run balance`** (+20 s en local; en CI corre en hilos): 12 cuentas de aprendiz y 6 de novato y experto, 6 sábados cada una, con semilla. Aprendiz entre 35% y 60% (hoy 46%), novato < aprendiz < experto (11% / 97%), ningún premio fuera de la programación y los 8 en ≤ 30 programaciones de media con las tasas medidas (hoy 19.1). El gate viejo de Canal 99 (estilo de tiro, sin reglas) sigue y ahora da 55–79% por anfitrión.
  - **Cámara entre tiros.** Se midió si reencuadrar antes de cada tiro rompe la memoria muscular: cuánto se mueve en pantalla el borde al que apuntas entre dos tiros tuyos. Reencuadrar (hoy): 31 px de mediana, 0.50 radios de tazo, en 55% de los tiros cambia el encuadre. Sostener el encuadre mientras quepa: 39 px, 0.63. Cámara fija con todo el círculo: 22 px pero los tazos se ven a 2/3 del tamaño, 0.56 radios. Lo que se mueve es la mesa, no la cámara: centrar en las piezas compensa, y además el gesto (`gesture.reach`) supone la torre a 0.24 H del pulgar. **No se cambió la cámara.** Queda como gate: reencuadrar no puede mover el blanco más que una cámara fija (en radios de tazo, con 15% de margen). Se mide con 60 partidas por programa (antes 6: con tan pocas, uno de cada diez cambios lo ponía en rojo por azar).

- Pulido del playtest final (fase 67). Un playtest de cuatro programaciones sobre main (b9cd7f4) encontró defectos de las fases 62–66. Solo se arreglaron esos; balance, torres, puntería y reglas no cambian (`npm run balance` da exactamente lo mismo que main).
  - **Tito: el letrero no dice «Tu turno» mientras no se puede tirar.** Al cerrar una manga, mientras viene la pila nueva (`airing`), el letrero ya decía «TU TURNO» bajo la tarjeta «¡Manga para ti!» y el gesto se ignoraba sin aviso (3 de 3 veces). Ahora `airing` se pone antes de `status()` y, mientras dura, el letrero dice «Manga 2» (en Tito), «Desempate» o «Mesa nueva», sin el amarillo de tu turno. Cuando dice «Tu turno», el tiro se acepta (la tarjeta no recibe toques). Prueba en `mobile.js`.
  - **Tarjeta de manga con su marcador.** «¡Manga para ti! · 3–1 · Mangas 1–0» (o «Desempate 1–0 · …»): el HUD ya muestra el 0–0 de la siguiente, así que el marcador de la que cerró se toma antes de `resolve()`.
  - **Relámpago:** el tiro libre tras un volteo en el turno de regalo decía «TIRO 0/6 · EXTRA 1/2»; `tv.turnOf` nunca baja de 1. La línea pasó a «Relámpago: turno de regalo · vuelves a tirar · +1» (un renglón). Y en general la lectura del tiro (`#read`) sube cuando la línea de abajo ocupa dos renglones (un `ResizeObserver` sobre `p`), así que ya no se enciman.
  - **Pegatodo en Tito** decía «Tito repite · +1»: en Tito no se repite; ahora solo dice «… un tazo se quedó pegado».
  - **Etiqueta de regla a un renglón** (ver «Marcador» arriba). Textos cortos: las chicas tienen `tag` («Vicky: repites un tiro · sigue Nina en 2 turnos»), y «tras este turno» pasó a «en 1 turno», como la diana del Profesor. Medido en Playwright: 24 px de alto a 390 px (21 a 320 px), sin cortarse, encima del nav.
  - **El bocadillo no tapa la diana del Profesor.** Si se encima con «COPIA EN N TURNOS», sube sobre la etiqueta si cabe bajo el nav; si no, se angosta a la izquierda de la diana, y solo en último caso baja bajo el aro (`unblock` en `game.js`).
  - **Comercial sin usar al cerrar la programación (decisión).** El lugar del comercial es de la programación (`tour.ad`, fase 64: «un solo lugar por programación»); al ganar el sábado o cortarse la señal, `tour` se borra y lo que traías se perdía sin decir nada. **Se pierde** (no se pasa a la programación siguiente: cada una baraja sus propias marcas con su semilla, `tv.reel`, y guardarlo cambiaría ese sorteo y el balance de campaña), pero ahora se dice: «📺 Lentes Rayos X se quedó sin usar: los comerciales solo valen en su programación.» en «¡Ganaste el sábado!» y en «Se cortó la señal» (`signOff` → `m.lost`). Uno activo que no se disparó en un programa intermedio sigue volviendo a tu lugar («lo conservas»).
  - **Vicky.** Mientras ofrece repetir, el letrero dice «Vicky: ¿repites?», el marcador y la etiqueta son de Vicky («Vicky: repites un tiro»), no de Nina, que es quien sigue. Cada chica habla con su voz (`girls[i].lines`: lanzar, fallar, voltear); antes Vicky y Nina decían «se me corrió el delineador».
  - **Bajas:** el cierre anticipado dice su causa: «A Mugre y Pelusa ya no les quedan tiros» / «¡Se acabaron tus tiros!» cuando quien va abajo ya no tiene tiros (`tv.throws`), y «ya no les alcanzan los tazos» solo cuando es por la mesa. Profesor con 3/3 copias ya no anuncia «se copia en N turnos» ni dibuja la diana (`tv.copying`; la marca sigue en la mesa porque sale del azar sembrado). Desempate de las Chicas: «TÚ – · LAS CHICAS –». «¡REBOTE!» baja bajo la chispa si subiría al encabezado o al nav. Gallo: la línea ya no repite «Cargaste ⚡ 1/2» (lo dice la lectura). Cuando abre el anfitrión, su primer tiro espera 2 s para que se lea «Volado · empieza Pancho» (duraba 850 ms). La racha dice de quién fue: «Rocco +2 · ¡Racha de 3! · te toca». El menú principal avisa «📺 A medio programa: 10:00 Ultra Gallo Z» (o «Canal 99 te espera: …» con una programación en curso).
  - **Fix:** en el windup del tiro del rival (`launch`) se leía `held.rotation()` antes de comprobar `match !== m || shot`; si se reiniciaba en esa ventana, `held` era null → TypeError. Ahora se comprueba primero (y que `held` exista).
  - Verificado jugando en Playwright a 390×844 (y 320×720 para la etiqueta): manga de Tito, oferta de Vicky, diana con bocadillo, Relámpago, cierre de Mugre por tiros, volado del anfitrión, rebote de Rocco, desempate de las Chicas, menú.

- UI limpia (fase 68). Feedback del dueño: «la pantalla en campaña está súper cargada y llena de redundancias». Regla de aquí en adelante: **un dato, un lugar**. Durante el tiro solo es permanente lo esencial: de quién es el turno, el marcador (con el nombre del rival), los tiros que quedan, el poder activo cuando cambia de ronda (las Chicas) y los botones de Menú, Cargar y el comercial. Todo lo demás está en la pausa o es efímero. Balance, reglas y física no cambian (`npm run balance` da lo mismo que main).
  - **Dónde vive cada dato en la mesa.** Rival: solo en el marcador («TÚ 0 · GALLO 0»; en las Chicas «LAS CHICAS», y la chica que manda va en la etiqueta con su poder; donde la etiqueta se oculta, con menos de 750 px de alto, el marcador dice la chica en lugar del equipo: «TÚ 0 · ITZEL 0»). Turno: `#turno` dice «Tu turno» (amarillo) o «Su turno», y el lado que tira se pinta amarillo en el marcador; en desempate «Desempate · tú / rival». Tiros: la cuenta bajo el marcador. Carga de Gallo: junto al marcador de cada lado y solo si hay («TÚ 0 ⚡1/2»); el botón dice «Cargar ⚡» sin número. La etiqueta de regla solo existe para las Chicas («Itzel: gravedad 75 % · sigue Vicky en 2 turnos»): la de Pancho («tira con todo») era la regla repetida, la de Rocco repetía la pared («REBOTA AQUÍ: VALE DOBLE»), la del Profesor repetía la diana («COPIA EN 2 TURNOS») y la de Gallo repetía el marcador y el botón. Las pilas de tazos ganados ya no llevan «TÚ» / «GALLO» al aire (la tuya está junto a tu pulgar y la del rival arriba). El bocadillo del anfitrión ya no empieza con su nombre.
  - **Menú.** El chip SFX salió del encabezado (en todos los modos): el sonido está en Ajustes («Sonido: sí/no», como ya estaba) y en las dos pausas (Canal 99 y calle). El «?» y `#tip` se quitaron: la pausa de Canal 99 es la ayuda, con «La regla» del programa y debajo «Cómo se gana».
  - **Lo efímero.** En Canal 99 la línea de abajo (`p`) ya no dice «Tu turno · Desliza hacia arriba» ni «Pancho prepara el tiro…»: queda vacía y solo habla cuando pasa algo (volado, «Vuelves a tirar · +2», racha, comerciales, copias, Vicky, cierre anticipado), y cada aviso se borra solo a los 2.6 s (`fade`, un `MutationObserver` sobre `p`). La lectura del tiro (`#read`) al aire es solo de tus tiros, sin «TÚ ·» («Borde · Plano · fuerte · sin volteo»), y también se va a los 2.6 s; la del rival no sale (lo cuentan el marcador y el bocadillo). Cargar ya no escribe «cargaste ⚡ 1/2 · tu próximo tiro la suelta». Se quitó «¡Con todo! Dejó 3 sueltos · Tu turno» de Pancho (señalaba a qué tirarle) y el «· te toca» de la racha. **Fuera de Canal 99 no cambió nada**: Calentar y la calle conservan la lectura completa con su consejo («dale más canto»), que es lo que enseña a tirar; solo perdieron el chip SFX.
  - **Cortinillas.** Solo la regla propia del programa, corta. «Cómo se gana» (6 tiros, rachas de 3, gana quien voltee más) sale una sola vez, en la primera cortinilla de la cuenta (`canal.told`; tampoco a quien ya ganó un programa), y siempre en la pausa. Tito no lo lleva: su regla ya dice sus mangas.
  - **Reglas y frases sin tácticas.** Reglas reescritas (≤ 140 caracteres, prueba nueva): Pancho «tira con todo: la torre sale volando por toda la mesa» (antes explicaba qué escoger), Mugre y Pelusa «se turnan cada tiro… y se pelean por él» (antes «déjale al que sigue el tiro incómodo»), Profesor sin «Voltéalo antes o déjalo crecer», Rocco sin «Tira a la del fondo», Mandíbula y Gallo sin los paréntesis y condiciones (lo que no se puede, el botón gris lo dice al tocarlo), Chicas sin «Cada una sale dos veces». Rocco ya no dice «¿Un tiro normal? Qué oso, carnal.» ni «¡Desde la pared, carnal!» (empujaban al rebote): ahora «¡Aquí se rueda con estilo, carnal!» y «¡Ollie, carnal!». Las demás líneas de los anfitriones se revisaron y son personalidad, no consejo.
  - **Resultados, guía y corte.** Fuera «Este programa tiene revancha…» (el botón Revancha es la oferta), «Dos derrotas en el mismo programa…» (el corte se entiende solo) y, en la guía, «Cada programa tiene su revancha…» / «Ya usaste la revancha…». La pausa conserva «Rendirse · gastas la revancha / se corta la señal» porque es una decisión. «¡Ganaste el sábado!» ya no repite «Programación completa» ni «Ganaste los cinco programas»: solo «Tu premio: el lenticular de uno de ellos.». El comercial perdido dice «📺 Rayos X se quedó sin usar.». El corte comercial ya no explica abajo lo que dicen sus botones («Toca un producto» / «Me quedo con lo que traigo»).
  - **Conteo** (textos visibles a 390×844, contados con el mismo script; capturas fuera del repo): partida de Gallo en tu turno 13 → 7, tras el tiro del rival 15 → 8; cortinilla de un programa 8 → 6; pausa 8 → 9 (ganó «Sonido»); revancha y señal 8 → 7. Ver la tabla del PR.
  - **Composición al aire (segunda vuelta, feedback del dueño: «queda awkward el posicionamiento del botón del menú y los diálogos del personaje»).** Dos filas sobre los mismos márgenes (5%; 3% en teléfonos de ≤ 380 px, como el encabezado):
    - Fila 1 (`header`): **[☰] [letrero de turno] ··· [marcador]**, las tres piezas de 46 px de alto y centradas en una línea. Menú pasa a ser un botón compacto de papel con tres barras de tinta (`#home` se mueve al `header` en `board()` al aire y vuelve al `nav` en `home()`; fuera de Canal 99 no cambia). El marcador ya no deja los 15 px que eran para ↻: su borde derecho coincide con el de los botones de abajo.
    - Fila 2 (`nav`, al 13%): **[tercio inferior] ··· [Cargar ⚡] [📺 comercial]**, alineada a la derecha.
    - **Diálogos en tercio inferior** (`#say` al aire): tarjeta de papel con borde de tinta y sombra chile, como el letrero de turno, con el tazo del programa como retrato redondo y la frase a dos renglones como máximo. Siempre en el mismo lugar en los 8 programas (fila 2, izquierda, alineado con el ☰), entra con un deslizamiento de 0.22 s (nada con movimiento reducido) y se va a los 2.6 s como antes. `fitSay()` lo angosta para que nunca llegue a Cargar o al comercial (14 px de aire). No tapa la pila, la diana del Profesor ni los avisos de abajo. Si alguna vez la diana subiera hasta esa fila, se angosta a la izquierda de su etiqueta o se va antes, pero no se mueve. Fuera de Canal 99 sigue el globo de siempre con «Lola: …».
    - Rocco: a 320×568 la pared del fondo queda detrás de la fila 2, así que «REBOTA AQUÍ: VALE DOBLE» se dibuja justo debajo de esa fila (`roof() + 20`).
    - Fix: cuando Gallo cargaba, su tazo se quedaba dibujado en su mano durante tu turno (faltaba un `render()` en `powerUp`).
  - Pruebas: `mobile.js` ya no busca el «?», `#tip` ni el SFX; en su lugar comprueba que no existen, que en la mesa de Pancho el nombre del rival aparece **una vez**, que la línea de abajo se vacía sola, que la pausa trae la regla, «Cómo se gana» y el sonido (y que lo guarda), que la cortinilla de la revancha ya no trae el formato, que resultado y corte de señal no explican la revancha y que la carga de Gallo sale junto al marcador sin etiqueta ni lectura, y que al aire Menú está en la fila del letrero (centrados) y el tercio inferior está en su lugar fijo, alineado con Menú y sin llegar a los botones de acción. Las esperas de «Tu turno» leen `#turno` en lugar de `p`.

- Tarjeta de Canal 99 en el inicio (fix tras #94, misma regla de un dato, un lugar). Con un programa a medias decía «A medio programa: 10:00 Ultra Gallo Z» y debajo «Contra Gallo»: se quitó el «Contra …» (el programa ya dice contra quién, y su tazo va de retrato). Con una programación en curso decía «Canal 99 te espera: …» bajo el encabezado «CANAL 99 · PROGRAMA 3/5»: ahora «Sigue: 09:00 Rocco de Barrio Bestial». Sin programación (o después de ganar el sábado) queda «CANAL 99 · CAMPAÑA / Ver programación». La flecha «›» se veía como una coma (la fuente del botón): ahora va en Arial, centrada. (Desde feat/inicio-dos-campanas: «CANAL 99 · TELETAZOS / Cinco programas por ganar», porque ya no es la única campaña.) Resto del inicio revisado sin cambios: el lanzador se nombra una vez y el álbum muestra su conteo con su barra.

- Dos Lolas (fix, decisión de PO). En el playtest un jugador que volvía confundió a Lola, la rival de la calle (Lola, Toño, Memo, desde las primeras fases y en el README), con la Lola de las Chicas del Apocalipsis. **La de la calle se queda; la chica de la gravedad ahora se llama Itzel** (Itzel, Vicky, Nina).
  - Criterios: nombre mexicano de los 90, de dos sílabas, con inicial y sonido distintos de Vicky, Nina, Lola, Toño, Memo, Chuy y los anfitriones (Pancho, Mugre, Pelusa, Mandíbula, Rocco, Profesor, Gallo, Tito), y que encaje con la parodia de chicas mágicas y con la gravedad. Candidatos: **Itzel** (elegido: nombre de moda en los 90, ninguna otra I en el reparto, la terminación «-el» no se parece a nadie, y suele leerse como «lucero» o «estrella»: el círculo de luna y estrellas del escenario y lo que flota); Yuri (la cantante de los 90 y Gagarin, sin gravedad, pero termina en «i» como Vicky); Wendy (la de Peter Pan, que vuela, pero «Wendy» y «Vicky» riman).
  - Dónde: `canal.js` (`shows.chicas.host`, que firma la frase de la cortinilla, la regla de la cortinilla y de la pausa, y `girls[0].name`, que va en la etiqueta «Itzel: gravedad 75 % · sigue Vicky en 2 turnos», en el marcador de pantallas bajas «TÚ 0 · ITZEL 0», en el letrero del tiro del rival y en `tv.host`) y tres comentarios (`game.js`, `campaign.js`). Lo que dice «Lola» en `rivals.js`, `collection.js`, `balance.js`, el globo de la calle, el README y los hallazgos históricos de §7 es la rival de la calle y no cambió. Desempate y resultados dicen «Las Chicas» (`tv.team`), sin cambio.
  - Sin migración: la partida guardada no guarda el nombre de la chica, solo el programa (`canal.ep`) y los cambios de turno (`canal.turns`), y el nombre sale de `girls` al dibujar; una partida de las Chicas a medias sigue y ya dice Itzel. Lo que guarda nombres de rival (`rivals.lola`, `got.who`) es de la calle.
  - Arte: ninguna imagen de `assets/canal99` (tazo y lenticular de las Chicas, escenario y piso `chicas`, conmemorativo) tiene el nombre escrito: solo «Chicas del Apocalipsis». No queda pendiente de arte.
  - Prueba nueva: ninguna chica se llama como un rival de la calle o un anfitrión ni comparte su inicial, y la de la calle sigue siendo Lola. Las pruebas de las Chicas dicen Itzel. Balance igual que main.
  - Verificado jugando en Playwright a 390×844 (y 390×700 y 320×720 para la etiqueta y el marcador): cortinilla («Itzel: “¡Por el poder…”» y la regla), etiqueta con Itzel, tiro de Itzel con su bocadillo, desempate y resultado.

- Vuelve la espera de 24 h del sobre gratis (decisión del dueño: «ya es momento de reintroducir el timer»). Historia: la espera real llegó en la fase 11 (57ce40d, con `?prueba` para saltarla) y el PR #44 (746a3ec, 2026-12-24, «Sobres sin espera durante pruebas») la apagó para todos con `PLAYTEST = true` en `game.js`, pensado para ponerse en `false` al lanzar. Nunca se apagó: desde entonces todos abrían sobres sin límite. La razón (probar sin esperar) sigue, pero ya la cubre `?prueba`, que no cambia.
  - Duración: **un sobre de tres tazos cada 24 h** (§4, README y fase 11). No se acumulan: tras varios días sin abrir espera uno. La economía nueva no lo toca: los premios de Canal 99 nunca salen en sobres, y los sobres de logros (#99, `mastery.packs`) son aparte, no gastan el del día ni lo esperan.
  - Reglas (`collection.js`): `pack` solo entrega si `packWait` es 0 y entonces guarda `last` (hora de apertura). El sobre se confirma y se guarda al abrirse, antes de rasgarlo, así que recargar no lo devuelve; un intento rechazado no mueve `last`. Si el reloj del teléfono retrocede (`last` en el futuro), `packClock` lleva `last` a ahora: la espera nunca pasa de 24 h y nadie queda bloqueado hasta que el reloj alcance. Un `last` dañado (no numérico) cuenta como sobre disponible. Antes de abrir se relee `last` del guardado, por si otra pestaña ya abrió el del día. Adelantar el reloj sí da el sobre antes (no hay servidor); al regresarlo, espera un día.
  - Migración: `state.timer = 1` marca los guardados con espera. Un guardado sin `timer` (del playtest) llega con `last = null`, o sea con su sobre listo al actualizar, aunque hubiera abierto uno hace un minuto. Sin cambiar `version`.
  - UI, un dato, un lugar: en el inicio el botón del dock dice «Sobre · ¡Gratis!» con borde y brillo dorado (igual que antes) y en espera «Sobre · en 5 h 12 min», con el sobre atenuado y el tiempo legible (`aria-label` «Siguiente sobre en 5 h 12 min»). El álbum tiene su propio botón junto a «Menú principal»: «Abrir sobre» en dorado o «Sobre en 5 h 12 min» en gris. La cuenta se actualiza sola cada 15 s y, al cumplirse, el botón se vuelve el sobre sin recargar (`countdown` en `game.js`). Redondea hacia arriba: «24 h», «23 h 59 min», «1 min», nunca «0 min» (`waitLabel`).
  - Pruebas: `packs.test.js` (disponible, en espera, cumplido, reloj hacia atrás, guardado dañado, `?prueba`, migración, recarga, sobres de logros y el texto). `mobile.js` agrega un recorrido sin `?prueba` con reloj falso: sobre listo, abrirlo, recargar con el sobre sellado, «en 24 h» en el inicio y el álbum, «en 5 h 12 min», la cuenta que se vuelve sobre, reloj un año atrás y un guardado del playtest. Balance igual que main.
- Cortinillas por programa (fase 70). Feedback del playtest del 2026-12-25 (rama `docs/feedback-canal99-2026-12-25`, Estética): «la presentación entre programas resulta uniforme». Ahora cada programa tiene su cortinilla, su sting y su corte a la mesa, dentro del canal: líneas de barrido, borde oscuro del tubo, EN VIVO arriba a la derecha y el 99 arriba a la izquierda. **El texto no cambió**: el nombre, la frase del anfitrión, la regla y «Cómo se gana» (solo en la primera cortinilla de la cuenta, como en la fase 68). Sin arte nuevo: el fondo es el piso del programa (`floors`) bajo un tinte de su paleta, y el resto es CSS.
  - Identidades. **Súper Pancho**, historieta: rojo y amarillo sobre su helipuerto, rayos de cómic y semitono azul; título en mayúsculas amarillo con sombra azul y negra. Entra explotando y sacudiéndose, y el tazo llega volando de lado. Corte: un estallido de rayos rojo y amarillo que se abre desde el centro. **Mugre y Pelusa**, pantalla dividida: verde de un lado y rosa del otro, con una costura en zigzag. Cada nombre entra desde su lado, la «y» va en un círculo negro y el tazo se sacude como en una pelea. Corte: las dos mitades se separan. **Chicas del Apocalipsis**, transformación: lila con destellos y el círculo mágico de su piso; título en cursiva con contorno blanco, una palabra de cada color (rosa, azul, dorado). El círculo gira y el tazo entra girando. Corte: un destello con aros rosa, azul y dorado. **Capitán Mandíbula**, mar y acero: sus placas bajo agua profunda y olas con espuma; título cromado con remaches de luz, que cae y se mece como un barco. La regla lleva una franja de peligro y el tazo cae al agua. Corte: una ola que sube. **Rocco**, grafiti: su concreto con manchas de pintura y una cinta de precaución; «Rocco» grande en verde con sombra morada y «de Barrio Bestial» debajo, pintado con aerosol de izquierda a derecha. El tazo rueda como llanta y hace un ollie. Corte: una patinada en diagonal con la cinta de borde. **Profesor Desastre**, pizarrón de plano: su plano azul con cuadrícula, un compás y una curva; título de gis delgado, espaciado y subrayado en ondas, escrito letra por letra. Corte: el pizarrón se borra. **Ultra Gallo Z**, anime: líneas de velocidad sobre su cráter y dos rayos; «ULTRA» chico arriba y «GALLO Z» enorme, que entra de golpe desde un lado, y el tazo llega con zoom. Corte: un solo relámpago, sin parpadeo.
  - Duración. Medido en main antes del cambio: la cortinilla no tenía animación de entrada (0 ms, solo el giro del lenticular, de 2.8 s, en bucle) y el paso a la mesa era un corte seco (0 ms). La espera obligatoria era cero y lo sigue siendo: «¡A jugar!» no se mueve y responde desde el primer cuadro, y un toque salta la cortinilla aunque la entrada siga corriendo. La entrada dura 650–800 ms según el programa (tope `ENTRADA`, 800) y el corte 380–450 ms (tope `CORTE`, 450). El corte no recibe toques (puedes tirar debajo) y termina mucho antes de que tire el rival que abre (2 s).
  - Sonido y vibración. Un sting por programa de menos de 0.75 s, sintetizado con Web Audio o con clips existentes a otro tono (`sting` en `effects.js`): fanfarria con cañonazo (Pancho); dos golpes, uno en cada oído (Mugre y Pelusa); arpegio con brillo (Chicas); bocina de barco y ola (Mandíbula); ruedas, ollie, scratch y aerosol (Rocco); pitidos de computadora y un «ding» (Profesor); carga ascendente y trueno (Gallo). Un háptico por cortinilla con `ui: true` (lo apaga «Vibración en menús: no»), reutilizando patrones (ADR 0002, sin patrones nuevos): `impact-jumbo`, `draw`, `reveal`, `shield`, `flip`, `duplicate` y `lightning`. El corte no vibra.
  - Movimiento reducido: se queda el vestuario (fondo, letras, motivo), pero nada se mueve y el corte es un fundido de 0.2 s. Rendimiento: solo se animan `transform`, `opacity` y `clip-path` con CSS. No hay trabajo de JS por cuadro y `#corte` es un único elemento que se reutiliza.
  - Dónde (desde M9): `src/modes/canal99/themes.js` (un `Theme` por programa: `css`, `floor`, `intro` con `look`, `entrada`, `words` y `frame`, `cut.ms`, `sting` y `feel`); `src/present/stage.js` lo aplica: `dress(ep)` de `game.js` llama a `escena.intro` tras `screen()` en `bumper()` (clase `cortinilla c-<ep>`, `--piso`, título palabra por palabra, capa `.tele` con motivos, EN VIVO y 99), `corte(ep)` llama a `escena.cut` en `onAirStart` y `screen()` llama a `escena.clear`. En `index.html`, el bloque «Fase 70 · Cortinillas por programa» tiene `section.c-<ep>` y `#corte.c-<ep>`.
  - **Tito:** su cortinilla es el show en vivo de la fase 69 (`live()`, `section.envivo`), y esta fase no la toca: `bumper()` entra a `live()` antes de `dress()`, y como el tema de Tito solo trae su piso (sin `intro` ni `cut`), `corte()` no hace nada con Tito. Para darle también su sting y su corte a la mesa: completar `tito` en `themes.js` (`css: "c-tito"`, `intro` con look y `entrada` ≤ 800, háptico existente, sting más corto que la entrada, `cut.ms` ≤ 450), su `#corte.c-tito` en `index.html` y llamar a `sting` y `feel` desde `live()`. Las pruebas lo exigen en cuanto se deje de filtrar `tito` en `themes.test.js` (piden también `section.c-tito` y `section.c-tito h1`, o hay que relajarlas para el set en vivo).
  - Pruebas: `cortinillas.test.js` (desde M9, `themes.test.js`; en `npm test`, en la cobertura del CI y en `sonar.test.inclusions`) comprueba que cada programa menos Tito tiene tema, CSS propio de set, título y corte, y háptico con patrón. También comprueba que look, háptico, sting y corte no se repiten, y que las animaciones finitas del CSS y el sting caben en la entrada y el corte de su tema. `mobile.js` comprueba la cortinilla de Pancho (clase, EN VIVO y háptico `[33]`), que se salta con un toque, que el corte es de Pancho, no recibe toques y se va solo, que la mesa ya no lleva el vestuario, y que con movimiento reducido el título no se anima y el corte es `c-funde`. El nombre se lee con `textContent` porque ahora algunos títulos van en mayúsculas por CSS. Balance igual que main.
  - Capturas de antes y después de las siete cortinillas y cuadros de entrada y corte a 390×844 y 320×568, fuera del repo (ver el PR).

- Tito jefe final (fase 69). Diagnóstico aprobado por el dueño: Tito era «un programa más con tres mangas»; el aprendiz le ganaba ~69% al primer intento (de los más altos) y en el playtest final anotó 1 punto en 18 tiros. Tres cambios, sin tocar el punto 4 («cambiar de canal» si vas ganando), que quedó fuera de alcance.
  - **El repaso de tu sábado.** Tito, el anfitrión del canal, presenta «lo mejor del sábado»: la manga 1 juega la regla de uno de los dos programas de la mañana que te tocaron, la manga 2 la de uno de los dos del segundo bloque y la 3 siempre es Fin de transmisión. `tv.plan(t)` lo sortea con la semilla de la programación (las cuatro combinaciones salen parejas en 4000 sorteos) y `tv.episode` lo guarda en `canal.tito.plan`; la revancha repetía el mismo repaso (desde la fase 71 sortea uno nuevo). `tv.rule(m)` da la regla en la mesa (la del programa, o la de la manga en Tito) y la usan `dress`/`refill`, `spots`, `walled`, `touch`, `arm`, `girl`, `nextGirl`, `reach` y `host`. Adaptaciones al formato de manga (3 tiros por lado, uno y uno, pila que se rellena, mejor de 3):
    - Pancho: Tito tira con todo (potencia, inclinación y ángulo errático de Pancho) con su propia puntería.
    - Mugre y Pelusa: las dos torres (4 y 3). Tito es un solo anfitrión: nadie se turna.
    - Chicas: Itzel y Nina se pasan el poder cada ronda (un tiro por lado): Itzel, Nina, Itzel, con la etiqueta de siempre. **Vicky se excluye**: repetir un tiro deshace el uno y uno y, mientras manda, una manga nunca podría cerrarse antes.
    - Mandíbula: tres tazos con escudo en cada pila nueva.
    - Rocco: la pared del fondo; un rebote vale doble (`tv.worth`), y el cierre anticipado cuenta cada tiro al doble.
    - Gallo: sin botón (con tres tiros, cargar se comería un tercio de la manga): **todos los tiros, tuyos y de Tito, salen cargados ⚡1**. Dinamita no se junta con eso.
    - **Profesor se excluye**: su copia necesita una ronda de dos cambios de turno y una mesa que dure, y la pila de Tito se rellena en cuanto se vacía; con tres rondas por manga la copia casi nunca caería y el cierre anticipado tendría que contar copias por pila. Nunca es el único de su bloque (salen dos de cuatro), así que la manga 2 siempre tiene regla.
    - Las mangas viejas: Repetición (Tito copiaba tu último tiro reflejado: un jefe exactamente tan bueno como tú) se quitó; Zapping se integró como la manga de Pancho; Fin de transmisión se queda como cierre. `tv.mirror` ya no existe; `tv.remember` sigue alimentando sus comentarios («¡Otra vez por la izquierda!»).
  - **Persistencia.** El repaso vive en la partida (`canal.tito.plan`), así que una partida a medias, la recarga y «Salir y seguir después» (`canal.parked`) lo conservan. Migración: `tv.upgrade(state)` (desde F4, `upgradeTito` en `src/save.js`) al cargar da su repaso a una partida de Tito guardada antes de la fase (activa o aparcada), con el de su programación si sigue al aire o el de su propia semilla si no; la manga en curso sigue con su marcador y la regla nueva entra con su siguiente pila. Sin cambio de versión del guardado.
  - **Anuncio de cada manga.** Al empezar cada manga sale una tarjeta (`#flash.manga`): «Manga 2 / Lo mejor de Rocco / de rebote vale doble» (2.4 s, sin tocar nada). La línea de abajo ya no repite la regla; solo dice «Volado · abre Tito» cuando un volado abre la tercera. La pausa trae el repaso con la manga en curso marcada.
  - **Que pese.** Tito tira con el lanzador **metálico** (`launcher: 2`, `types[2]` de `physics.js`: el radio del plástico, 2.5 veces su masa y poco rebote; el jumbo es más ancho pero más ligero y en la simulación pegaba menos). Su mano se ve de acero y sus golpes suenan y vibran como metal. Puntería 0.7 → **0.55**, la mejor del canal (Gallo 0.85, Chicas 0.88, el resto ≥ 1.15). `campaign.js` tira con el lanzador de cada anfitrión, levanta las paredes por manga (`tv.walled`) y agrega la tabla «Tito, repaso del sábado» (mangas ganadas por regla); `balance.js` usa el lanzador de cada anfitrión en su gate de estilo.
  - **Antes / después** (`npm run campaign --no-ads-table`, 48 cuentas por perfil, tope 60; misma muestra que main):

    | perfil | programaciones completas | Tito a la primera · en la revancha | programaciones hasta los 8 (media) |
    |---|---|---|---|
    | novato | 11% → 7% | 45% · 31% → 26% · 15% | 49.8 (13 de 48) → no llega en 60 |
    | aprendiz | 51% → **40%** | 69% · 54% → **50% · 35%** | 17.4 → 22.2 |
    | experto | 98% → 98% | 98% · 86% → 98% · 90% | 9.0 → 8.8 |

    Por manga (aprendiz, mangas ganadas): Pancho 51%, Mugre 53%, Chicas 49%, Mandíbula 45%, Rocco 50%, Gallo 42%, Fin de transmisión 44%. Los demás programas no cambian (dentro del ruido). Con puntería 0.5 Tito quedaba en 47% · 29% y el aprendiz completaba 36%, al borde del gate (35%): se eligió 0.55 para que la campaña quede con margen dentro del gate. `npm run balance` suma el gate «Tito es el jefe final»: en la rebanada de sábados el aprendiz le gana a la primera ≤ 60% y menos que a cualquier otro programa (hoy 41% contra 55% del más difícil de los demás; el aprendiz completa 39%, dentro de 35–60%). Los demás gates no se movieron.
  - **El escenario lo anuncia.**
    - Cortinilla propia (`live()`): «10:30 · En vivo desde el Estudio 99», Tito entra al foco con rebote dentro de un aro de focos que se persiguen, dos haces de luz sobre el panel, aplausos y la háptica `reveal`; la regla y las tres mangas con su programa; botón «¡Que empiece el show!». «¡Ganaste el sábado!» lleva las mismas luces y una ovación.
    - Set de estudio: el piso de Tito (arte existente, `floors/tito.webp`) con luz de foco sobre la pila y dos bañados de color desde las esquinas (canvas, `studio()`), más dos haces que se mecen y una fila de focos arriba (CSS en `#tv.tito`). Todo es luz tenue bajo los controles.
    - Público: tras cada tiro, de los dos lados, `#rating` ocupa un momento el lugar de «EN VIVO»: cuatro barras y una palabra («Uuuh…», «Aplausos», «¡Aplausos!», «¡Ovación!», dobles de Rocco incluidos), 1.8 s, sin número (el marcador es el marcador). Aplausos sintetizados con Web Audio (`applause` en `effects.js`: ráfagas de ruido filtrado, sin clips nuevos).
    - Fin de transmisión: entre tiros la imagen se encoge desde los bordes detrás de estática (`#tv.fin .apagon`, ruido gris dibujado una vez) y con un siseo (`hiss`) y la háptica `flip`. Es solo presión: `signal()` calcula el marco con las piezas en reposo y nunca llega a un tazo, a la franja de tu lanzador ni a la mano del rival; mientras apuntas, `clearOf()` lo abre al instante para el aro donde cae el tiro, tu lanzador y los dos medidores. Queda bajo todos los controles.
    - Con movimiento reducido: sin entrada, sin haces ni focos que se mueven, sin nieve animada ni transiciones; la estática y el marco sí se ven, quietos.
    - Hápticas (ADR 0002, sin patrones nuevos): `reveal` en la entrada, `ad-ready` al anunciar la manga, `flip` en cada caída de señal (solo al ocurrir, no al recargar), `impact-metal` en los golpes del lanzador de Tito, y victoria/derrota/empate como antes al cerrar mangas.
  - Pruebas: `physics.test.js` (repaso por semilla y por lo que salió al aire, Profesor fuera, revancha con el mismo repaso, torres, paredes y dobles de Rocco con su `reach`, escudos, Pancho, Chicas Itzel/Nina/Itzel, Gallo cargado, migración de partidas activas y aparcadas, lanzador metálico y la mejor puntería). `mobile.js`: cortinilla en vivo con las tres mangas de la programación, tarjeta de la manga 1, set de estudio, el público sin números, «Salir y seguir después» y la recarga conservan el repaso, una partida vieja recibe el suyo, Fin de transmisión se apaga más entre tiros sin llegar a la torre ni a tu mano, la estática quieta con movimiento reducido, y la victoria con luces.
  - Verificado jugando en Playwright a 390×844 y 320×568 (cortinilla, cada manga, público, cierre de manga, pausa, Fin de transmisión apagándose y apuntando, victoria), sin errores de consola.

- Revancha de Tito con repaso nuevo (fase 71). Decisión del dueño: al perder contra Tito y usar la revancha, las mangas 1 y 2 salen nuevas para que la revancha se sienta fresca (el novato completaba ~7%).
  - `tv.plan(t, rerun)`: con `t.again === t.at` (la revancha de Tito) sigue la misma semilla y, en cada bloque, salta el programa del primer intento si hay otro que jugar. Mismos bloques y exclusiones (sin Profesor ni Vicky); la manga 3 sigue siendo Fin de transmisión. Como cada programación pone dos programas de cada bloque, en la revancha sale «el otro»: la manga 1 cambia siempre y la 2 cambia salvo que el Profesor haya salido (su bloque tiene un solo programa para el repaso y se repite; pasa en la mitad de las programaciones). Un Tito suelto (pruebas) sortea del bloque entero sin repetir.
  - Persistencia: `tv.episode` guarda el repaso de la revancha en `canal.tito.plan`, así que recargar o «Salir y seguir después» a media revancha no vuelve a sortear. La cortinilla (`live()`) usa `tv.plan(tour)` con `tour.again` ya puesto, así que la de la revancha muestra las mangas nuevas, igual que la tarjeta de la manga 1 y la pausa. Migración: una revancha guardada en la fase 69–70 (con el repaso repetido) conserva el suyo hasta terminar; una sin repaso (anterior a la 69) recibe el nuevo con `tv.upgrade`. Sin cambio de versión del guardado.
  - **Antes / después** (`npm run campaign --no-ads-table`, 48 cuentas por perfil, tope 60; misma muestra):

    | perfil | programaciones completas | Tito a la primera · en la revancha |
    |---|---|---|
    | novato | 7% → 7% | 26% · 15% → 26% · 15% |
    | aprendiz | 40% → 41% | 50% · 35% → 52% · 37% |
    | experto | 98% → 98% | 98% · 90% → 98% · 100% (n chica) |

    El cambio queda dentro del ruido: la regla de cada manga pesa poco (el aprendiz gana entre 43% y 56% de las mangas según la regla, el novato entre 26% y 38%); lo que hace difícil a Tito es su puntería (0.55) y el lanzador metálico, que la revancha no toca. Si la meta es subir al novato, esta palanca no alcanza: quedan volver a sortear el azar de Tito en la revancha o la puntería de Tito por perfil (ver 0b). `npm run balance`: todos los gates en verde (aprendiz completa 39%, Tito a la primera 41% contra 55% del más difícil de los demás); el gate de Tito mide el primer intento y no cambia.
  - Pruebas: `physics.test.js` (la revancha cambia las mangas 1 y 2 cuando el bloque lo permite en 400 programaciones reales, con Profesor repite la 2, Fin de transmisión se queda, misma semilla misma revancha, una revancha gastada en otro programa no cambia la de Tito, viaje por el guardado sin re-sortear, revancha guardada antes de la fase y antes de la 69). `mobile.js`: tras rendirse ante Tito, «Revancha» abre la cortinilla con las mangas nuevas, la tarjeta de la manga 1 trae la nueva regla y la recarga la conserva.

- Revancha con pila y azar nuevos (fase 73). Decisión del dueño (pendiente 0b): la revancha de Tito seguía con la misma pila y el mismo azar del anfitrión (temblorina de puntería, a qué tazo tira, cargas, volados) que ya te habían ganado: se sentía como repetición.
  - `tv.seedOf(t)` (antes privado): con `t.again === t.at` mezcla la semilla del primer intento en una propia de la revancha; sin revancha es exactamente la de antes, así que el primer intento no cambia ni en un byte (pila, volado y caja de azar; hay prueba con la fórmula vieja). De esa semilla salen la pila (`pile`/`dress`, también al rellenar con `refill`) y `canal.box`, de donde tiran `hostThrow`, `wantsCharge`, las marcas del Profesor y el volado de la manga 3. Puntería (0.55), lanzador metálico y estilo de Tito no cambian; el repaso de la revancha sigue saliendo de `plan` (fase 71).
  - **Todos los programas.** La revancha de cualquier programa pasa por el mismo `episode(t)` y tenía el mismo problema (misma pila, mismo azar del anfitrión; solo cambiaba quién abre). Se aplicó igual a todos: antes la prueba exigía «la revancha es la misma pila»; ahora exige otra pila, fija por semilla.
  - Persistencia: la semilla y el cursor viven en la partida (`canal.seed`, `canal.box`), así que recargar o «Salir y seguir después» a media revancha no vuelve a sortear. Migración: una revancha guardada en las fases 69–72 termina con su semilla vieja (nadie la recalcula desde la programación); sin repaso (antes de la 69) recibe el suyo con `tv.upgrade` y conserva su semilla. Sin cambio de versión del guardado.
  - **Antes / después** (`npm run campaign --no-ads-table`, 48 cuentas por perfil, tope 60; misma muestra):

    | perfil | programaciones completas | Tito a la primera · en la revancha | los 8 (media) |
    |---|---|---|---|
    | novato | 7% → 10% | 26% · 15% → 28% · 21% | no llega (0/48) → 47.9 (11/48) |
    | aprendiz | 41% → 48% | 52% · 37% → 49% · 41% | 22.1 → 18.3 |
    | experto | 98% → 100% | 98% · 100% → 98% · 100% | 8.7 → 8.6 |

    La revancha del aprendiz ya se gana casi como el primer intento en la mayoría de los programas (Pancho 57 → 66%, Mugre 57 → 72, Chicas 66 → 77, Mandíbula 60 → 71, Rocco 47 → 60, Profesor 55 → 65, Gallo 51 → 70, Tito 37 → 41). El primer intento de Tito es el mismo partido; su cifra en la campaña se mueve (52 → 49%, 26 → 28%) porque con las otras revanchas cambian qué cuentas llegan a Tito y cuántas veces. `npm run balance`: todo en verde (aprendiz completa 39% → 43%, novato 6% → 11%, Tito a la primera 41% → 40% contra 55% del más difícil de los demás; los 8 en 22.7 → 21.2 programaciones). El gate de estilo por anfitrión es idéntico (no usa revancha).
  - Pruebas: `physics.test.js` (en 199 programaciones la revancha de Tito trae otra semilla, otra pila y otro flujo de azar con la misma puntería y lanzador; el primer intento sigue la fórmula vieja; misma semilla misma revancha; una revancha gastada en otro programa no toca la de Tito; la de Pancho también cambia; `refill` reconstruye la pila de la revancha; recargar activa o aparcada conserva semilla y cursor; revancha guardada en las fases 69–72 y antes de la 69). `mobile.js`: la revancha de Pancho trae otra pila igual a `episode(tour)` y «Salir y seguir después» la conserva; la de Tito trae otra semilla y pila y la recarga conserva semilla, cursor y pila.

- Rendimiento y materiales (fase 72). Reporte del dueño jugando en su teléfono: «el show de Tito va muy lento» y «veo cargar el tazo, se vuelve metálico, luego veo MI tazo metálico y vuelve a la normalidad».
  - **El parpadeo de material no era un cambio de material.** Los acabados de WebGL ya son uniformes de un solo programa (`finishes.js`), por pool de discos, sin recompilar ni compartir instancias. El tazo en la mano se dibujaba con la cara de `shooter()` (quién tira según el turno) sobre un cuerpo físico creado con la variable global `kind` (el tipo de lanzador), que solo se pone al día en `turnReady()`. Cuando una manga se cierra (o hay desempate o pila nueva), el turno pasa en `tv.resolve` pero `turnReady()` espera la tarjeta: ese segundo y medio tu cara iba sobre el cuerpo metálico de Tito («mi tazo metálico») y, al revés, la de Tito sobre tu plástico hasta que llegaba su turno («carga y se vuelve metálico»). Ahora `render()` toma cara y tipo del mismo `shooter()`, y el tiro guarda la cara con la que salió (`shotArt`).
  - **Medido** con `tools/perf.mjs` (390×844, DPR 2, CPU a 4x por CDP; promedio / p95 del intervalo de frames durante un tiro y la respuesta del anfitrión; dos corridas por build en la misma sesión):

    | | main | fase 72 |
    |---|---|---|
    | Pancho, tiro | 49–67 / 100–133 ms | 16.9–17.0 / 16.8 ms |
    | Tito manga 1, tiro | 65–80 / 117–167 ms | 16.7–17.0 / 16.8 ms |
    | Tito Fin de transmisión, tiro | 76–81 / 150–167 ms | 17.0–17.2 / 16.7–16.8 ms |
    | Hilo principal en el tiro | ~950–1000 ms/s | 220–300 ms/s |

    Con GPU por software (SwiftShader, `--gpu-software`, para ver lo que un GPU de teléfono paga y uno de escritorio esconde): Tito manga 1 59–67 → 39–46 ms de promedio (hilo principal 1000 → 45 ms/s) y Fin de transmisión 177–187 ms con una pausa de **9.4 s** → 22 ms sin pausas. Cortinilla en vivo sin cambio (18 ms, es CSS).
  - **Lo que costaba**, de mayor a menor: (1) cada frame copiaba el canvas de WebGL al canvas 2D con `drawImage` (79% del hilo principal); (2) el patrón del piso se hacía desde el `<img>` y el navegador volvía a la imagen en cada frame; (3) Tito: tres degradados a pantalla completa en modo `screen` por frame (el doble de tiempo de frame que otro programa); (4) las sombras con `shadowBlur` (un desenfoque por tazo por frame); (5) `#tv::before` animaba `top`: layout y repintado del set entero en cada frame de todo Canal 99; (6) las caras del DOM (pilas, retrato del anfitrión) se generaban al primer uso con `toDataURL` desde un canvas en GPU: con GPU lento, segundos por cara a mitad del tiro (la pausa de 9.4 s); (7) cada ovación creaba ~525 nodos de audio.
  - **Cambios.** El canvas de WebGL es su propia capa entre la mesa y una capa `over` (gis, aro, efectos); `c` apunta a la que se dibuja (`discs.js`, `render()`). El piso se copia una vez a un canvas (`tile()`). En Tito, los dos bañados son CSS fijo (`#tv.tito`, `--lavado`) y la luz de la pila se suma (`lighter`) solo en su cuadro. Sombras con degradado suave. Barrido del tubo con `transform`. Haces sin `mix-blend-mode`. Las caras se pintan en canvas de memoria (`willReadFrequently`) y se preparan al empezar cada partida, una por momento libre y codificadas con `toBlob` (`warmUp()`, que también sube texturas y compila con `warmDiscs`). Los aplausos se graban una vez por reacción con `OfflineAudioContext` (`rehearse`) y se tocan de un solo buffer. Colores de three parseados una vez. El fallback Canvas2D sigue dibujando en la mesa y esconde la capa de WebGL.
  - **Arte en build (propuesta del dueño), decidido no por ahora.** Lo que se compone en tiempo de ejecución es barato y ya está en memoria: el frente de WebGL es un recorte del atlas y el acabado (metal, holo) es shader; las máscaras ya se generan en build (`tools/masks.py`, verificadas en CI). Lo único caro era la cara metálica u holográfica del DOM y del fallback (`printFace`, píxel por píxel) y su WebP; ahora sale de memoria y fuera del momento del tiro. Hornear 57 diseños × 2 acabados a 384 px sumaría ~2.8 MB a un HTML de 11.6 MB (+25% en la primera visita) para ahorrar unos ms por cara una vez por sesión. Si se quiere persistir entre sesiones, lo proporcionado es guardarlas en Cache Storage con la llave `source` de `masks.js` (~60 líneas), no en el bundle.
  - Pruebas: `mobile.js` lleva a Tito a los últimos tiros de la manga 1, tira y registra lo que dibuja cada frame (gancho `window.__discs` en `discs.js`): Tito siempre en metal y cada tazo en mano con un solo acabado de principio a fin. Sin el arreglo falla («un acabado por tazo en mano: 33»). Tamaño de `Tazos.html`: +1.8 KB.

Pendiente, en orden sugerido:

0d. De la 72: medir en un teléfono real con el perfilador remoto de Chrome (`tools/perf.mjs` da la referencia de escritorio); en SwiftShader los p95 de Tito siguen altos por composición del GPU (haces y focos en CSS): si en teléfono se nota, la palanca es apagar los haces durante el vuelo.

0b. De la 69: probar con personas que la tarjeta de cada manga se lee en 2.4 s y que la estática de Fin de transmisión presiona sin estorbar; calibrar en teléfonos los aplausos sintetizados y el peso del lanzador metálico. La revancha de Tito bajó a 35% para el aprendiz; la fase 71 sorteó mangas nuevas y la 73 pila y azar nuevos (todas las revanchas): Tito en la revancha 37 → 41% (aprendiz) y 15 → 21% (novato), el novato completa 10% y 11 de 48 cuentas juntan los 8. Probar con personas si la revancha ya se siente un partido nuevo; si se quiere más rampa, el lugar es la puntería de Tito por perfil de cuenta, no la de los demás. Profesor y Vicky quedaron fuera del repaso (ver la fase 69); el punto 4 del paquete («cambiar de canal» si vas ganando) sigue fuera de alcance.
0c. De la 70: probar en teléfonos reales el volumen de los stings y si el corte de Pancho (rayos a pantalla completa, 0.42 s) o el relámpago de Gallo cansan después de varias partidas. Ver en Safari en iOS el contorno blanco del título de las Chicas, la onda del subrayado del Profesor y las máscaras de Pancho, que sí funcionan en Chromium.

0a. De la 68: probar con personas si «Su turno» y el lado amarillo del marcador bastan para saber de quién es el turno, y si 2.6 s alcanzan para leer los avisos en un teléfono. Si se quiere la lectura del tiro también más corta fuera de Canal 99, decidirlo aparte (hoy enseña en Calentar).

0. De la 67 queda: probar en teléfonos que el letrero «Manga 2» mientras llega la pila se entiende; con poco espacio bajo el nav el bocadillo del Profesor se angosta junto a la diana y tapa parte de la pila (no la diana); durante la oferta de Vicky la pila del rival sigue rotulada con la chica que sigue.
1. De la 66 queda: Relámpago apenas mueve la victoria (+2): un turno más vale ~0.4 volteos. Si se quiere que pese, la opción natural es que el regalo sean dos turnos; no se hizo porque cambia el diseño aprobado. La política de la simulación nunca carga con Gallo ni guarda comerciales para Tito: un jugador que los guarde puede rendir distinto. Validar la meta con personas en teléfonos: los perfiles de mano son modelos.
2. De la 64 queda: probar en teléfonos reales los efectos y los sonidos (son clips existentes a otro tono; si se quieren jingles propios hay que grabarlos) y ver si la gente entiende el turno de regalo de Relámpago.
3. De la 63 queda: probar en teléfonos reales que el turno y la etiqueta de regla se leen. Si se quiere la ayuda «?» también fuera de Canal 99, falta decidir qué mostrar ahí.
6. De la 65 queda: probar el rebote de Rocco con personas en teléfonos (la tasa medida es con deslizadas sintéticas y modelos de dedo); decidir si Rocco debe rebotar a veces; una palanca real para Pancho, si se quiere más que legibilidad; la etiqueta de regla se oculta en pantallas de menos de 750 px de alto (fase 67), así que ahí el «sigue Nina en…» y la cuenta de la copia solo están en la pausa y en la diana (desde UX-2 el poder de la chica sí se ve: ícono junto a su nombre en el marcador; desde UX-4, tocarlo saca la etiqueta completa con el «sigue Nina en…» como globo).
4. El cierre anticipado de Tito por manga casi nunca se da, porque se cuenta una pila entera por tiro. Si se quiere más agresivo, habría que acotar lo que puede voltear un solo tiro, y eso ya no es seguro.
5. Balance con jugadores reales en teléfonos, sobre todo Profesor, Rocco y Tito, y el uso real de los comerciales.

### Arreglos rápidos de UI (UX-3)

Hallazgos «QW» de la auditoría UI del 26-dic (`tazos-auditoria-ui/REPORTE-UI.md`, fuera del repo). Capturas antes/después en 320×568, 390×844, 430×932 y 1280×800: `C:\Users\emili\Código\tazos-ux3-capturas\` (`antes/`, `despues/`, y `cap.mjs`, el recorrido que las toma). No toca el HUD de calle, el poder de las Chicas ni la pausa durante el vuelo (UX-2), ni el loader, el build o el service worker (UX-1).

- **CTA bajo el pliegue (320×568).** `screen()` pone sus acciones en `.actions` también cuando la pantalla trae `.regla` (cortinillas, el show en vivo de Tito y la pausa de Canal 99), y `src/ui-css.js` las fija abajo como en el álbum (sticky, con áreas seguras), en columna y con un velo oscuro que sirve en cualquier tema. El contenido de arriba scrollea detrás.
- **Tutorial (`#coach`).** Ya no va a `bottom: 46%` (caía sobre la pila): `ui.seat()` lo sienta bajo el HUD de arriba (encabezado, fila 2 y el diálogo del anfitrión) si cabe antes de la torre, medida con `project()` sobre las piezas (lo que dibuja el aro del reto de Calentar). Si no cabe, prueba una versión compacta de una fila («Apagar» visible, nombre accesible «Apagar tutorial»); si ni así, se pega arriba de la torre y tapa el borde del diálogo, nunca la torre. Se vuelve a sentar cuando el diálogo aparece después (MutationObserver sobre `#say`). El CSS de `#coach` se mudó de `index.html` a `src/ui-css.js`.
- **Contraste.** `--chili-text: #b8401c` (4.65:1 sobre `--paper`, 5.06:1 sobre `#fff4d5`; el chile da 3.16:1) solo en texto chico sobre papel: etiqueta de regla del HUD (`.activa`), «La regla»/«Cómo se gana», «MANGAS», el programa actual del repaso, `#flash small`, los pies `.token em` y el ×N del álbum. Sombras, bordes y superficies siguen en `--chili`.
- **¿Va?** «Tú pones» va arriba de su fila, en espejo de «Memo pone». El encime era durante la entrada (la fila sube 70 px desde abajo); al final ya no se tocaban.
- **Rendirse.** Con revancha pendiente, perder te lleva a ella (`tv.lose` → `rematch`): la pausa dice «Rendirse · vas a tu revancha». Sin revancha sigue «se corta la señal».
- **Copias repetidas.** Con más de una copia, las filas dicen «Copia N · acabado» y el botón dice el efecto: «Lanzar con la copia N»; si la que ves ya es tu lanzador, una etiqueta (no un botón) «Lanzas con la copia N» (o «Es tu lanzador» con una sola).
- **Botones muertos.** Una acción sin función ahora es etiqueta (`ui.action`: `<span class="label">`). El sobre en espera (dock del inicio y botón del álbum) se sacude, vibra con el háptico de menú y dice «Vuelve en …» 1.8 s; con movimiento reducido no se mueve: destello de contorno. «Toca un producto» se ve como instrucción (sin fondo ni borde) hasta elegir.
- **Menores.** Descripciones de rival 10 → 12 px y pies de tazo al elegir 11 → 12 px; «¿Cómo pone?» con 44 px de área táctil (padding y margen negativo, el texto no se mueve); Logros dice «contra Memo, Lola, Toño o Chuy en la calle»; con mouse (`pointer: fine`) el tutorial y la línea de apuntado dicen «Arrastra».
- **Primer arranque (decisión del PO).** Mientras `ui.novato(state)`, la tarjeta de Canal 99 y el sobre gratis se atenúan (se ven y se tocan, sin brillo ni animación) y Calentar es el único llamado dorado. Bandera: `state.warmed` (la pone Calentar al entrar; no hay un «completado» de Calentar). Como `warmed` es más nueva que casi todos los guardados, `novato` también exige que no haya rastro de juego: tutorial avanzado o apagado (`coach`), partida a medias, un programa de Canal 99 sintonizado o ganado, estadísticas de maestrías, o un tazo que no sea inicial ni de sobre (los de antes de la procedencia no traen `got`). Abrir el sobre gratis o asomarse a la guía de Canal 99 no lo quita. `test/ui.test.js` lo prueba con los fixtures históricos de `test/fixtures/saves/` por `loadSave`. El botón «Calentar · aprende a tirar» sigue dependiendo solo de `warmed`, como antes.
- **Tamaño (ADR 0003).** `game.js` queda en 5076 (el bucle de botones de `screen()` y los textos salen a `src/ui.js`); `index.html` baja a 5165 (sale el CSS de `#coach`), línea base actualizada.
- **Para el PO.** (1) A 320×568 en Canal 99 no hay hueco entre el diálogo del anfitrión y la torre: el tutorial tapa unos píxeles del diálogo. ¿Ocultar el diálogo mientras está el tutorial o bajar el encuadre? (2) La pausa de Canal a 320×568 apila cuatro botones fijos (media pantalla): ¿«Sonido» se va a Ajustes, o Salir y Rendirse en una fila secundaria? (3) Las copias iniciales repetidas dicen todas «De los primeros cinco»: ¿mostrar «Protegida»/«Repe» en la fila? (4) ¿`novato` también debería decidir el botón de Calentar? Hoy un veterano con guardado viejo (sin `warmed`) sigue viendo «Calentar · aprende a tirar» en dorado. (5) La tarjeta de Canal 99 sigue antes que Calentar en el orden de lectura (solo se atenúa). (6) «Desliza el dedo sobre la tira» del sobre no cambia con mouse.
  *(Resueltos en UX-2: 1 a 5. Sigue abierto el 6.)*

### HUD unificado (UX-2)

Hallazgos 2, 3 y 6 de la auditoría UI del 26-dic más las decisiones del PO sobre los pendientes de UX-3. Capturas antes/después en 320×568, 390×844 y 430×932 (también con movimiento reducido): `C:\Users\emili\Código\tazos-ux2-capturas\` (`antes/`, `despues/`, y `cap.mjs`, el recorrido que las toma). No toca loader, build ni service worker (UX-1).

- **Un solo encabezado** (`src/hud.js`). La composición de la fase 68 ahora es la de toda partida: fila 1 **[☰] [letrero de turno] ··· [marcador]**, fila 2 a la derecha lo que se toca (Proponer torre, Cargar, el comercial). `paint(view, sign, out)` pinta una vista `{ turn: { text, mine }, sides: [{ name, short, power, value, on, extra }], count, chip }` y no sabe de qué modo viene; cada modo arma la suya con una función pura: `street(m, named)` (de a mentís, de a devis, reta) y `onAir(m, { airing, offering, named })` (Canal 99, lo que hacían `status()` y `turno()`). `game.js` solo elige cuál llama. Desde M7 (ADR 0005), la cuenta y el marcador salen de `format.hud(m)` (`play(m).format`, del registro) y `paint` no cambió; el Club arma la suya sin `if (modo)`.
- **Calle.** Letrero «Tu turno» (amarillo) / «Su turno», «Fin de la partida» cuando se acaba la mesa; en la reta «Tira Ana» (o «Tu turno» si el jugador se llama Tú), siempre amarillo porque siempre tira una persona. Marcador de 19 px y cuenta de 14 px (antes 13 y 11 px), como en Canal; con nombres largos (la reta, Mugre y Pelusa) se aprieta a 13 px en teléfonos angostos (`apretado`) en lugar de cortarse. Menú es ☰ en el encabezado (`#home` va al `header` en toda partida y vuelve al `nav` en el inicio; en Calentar también es ☰, en la fila 2). La línea de abajo ya no dice «Tu turno» (lo dice el letrero): queda «Memo prepara el tiro… · toca para acelerar», «Le toca a Ana · pásale el teléfono» y los avisos de lo que pasó. Las pilas de la calle conservan su rótulo.
- **Poder de las Chicas en pantallas bajas.** Con menos de 750 px de alto la etiqueta no cabe entre las dos filas (fase 67) y el poder desaparecía. Ahora el marcador nombra a la chica y lleva su poder como ícono de tinta junto al número, como la carga de Gallo: «TÚ 0 · ITZEL 0 [⬇ 75 %]», Vicky «[↻ repite]», Nina «[imán]» (`.poder`, con `aria-label`). Desde 750 px sigue la etiqueta completa con «sigue Vicky en 2 turnos». Un dato, un lugar: el ícono solo sale donde la etiqueta se oculta. Se ve a 320×568.
- **Menú durante un tiro o un cambio de pila.** Antes `menu()` no hacía nada (`if (shot || drag || airing) return;`). Ahora el ☰ se queda presionado (amarillo) y sale «Pausa al caer» bajo él 1.8 s; la pausa se abre sola en `turnReady()` cuando cae el tazo o llega la pila. Otro toque la cancela. Cualquier pantalla (fin de partida incluido) la suelta, así que nunca se arrastra a la partida siguiente. Con el dedo en la mesa (`drag`) sigue sin hacer nada. Con movimiento reducido el aviso aparece sin animación.
- **Decisiones del PO (pendientes de UX-3).** (a) El tutorial, si no cabe bajo el diálogo del rival ni en compacto, lo calla mientras está la tarjeta (`#say.tapado`, `ui.seat`) en lugar de taparlo: pasa en Canal 99 a 320×568; al irse la tarjeta, el diálogo vuelve. Si ni así cabe y la tarjeta se pega a la torre (la calle a 320×568), el diálogo también se calla en lugar de asomarse por debajo. Ojo: la clase se cambia con `toggle(…, bool)` y nunca con `remove`, que reescribe el atributo aunque no cambie y dispara otra vez el observador de `#say` (bucle sin fin que tumbaba la pestaña; hay prueba). (b) Pausa de Canal 99: Continuar a todo lo ancho; abajo, en una fila, Sonido como ícono de bocina (tachada si está apagado; el nombre accesible sigue siendo «Sonido: sí/no»), «Salir y seguir después» y «Rendirse · …» lado a lado (`section.pausa`). En todos los anchos, no solo 320. La pausa de la calle no cambió. (c) Las copias iniciales dicen «Protegida» (`provenance`, antes «De los primeros cinco»). (d) «Calentar · aprende a tirar» solo va en dorado si `ui.novato`; un veterano sin `warmed` lo ve en papel y Jugar en dorado. (e) Con `novato`, la tarjeta de Canal 99 va justo debajo de Calentar (y antes de Jugar), además de atenuada.
- **CSS.** El del encabezado salió de `index.html` (`main.onair`) a `src/hud-css.js` (`main.mesa`, que `board()` pone en toda partida; `onair` sigue para lo de la tele: tercio inferior, marco, pilas sin rótulo). Se inserta al final del body al cargar el módulo, como `ui-css.js`. La pausa y el diálogo callado van en `ui-css.js`.
- **Tamaño (ADR 0003).** `game.js` 5068 → 4950 y `index.html` 5033 → 4861 (contra main con UX-1) (línea base actualizada). Pruebas: `test/hud.test.js` (vistas de calle, reta y Canal 99, `paint`, pausa pendiente, CSS) y un caso nuevo de `seat` en `test/ui.test.js`; `physics.test.js` dice «Protegida»; `mobile.js` espera el turno de la calle en `#turno` y acepta «Lanzar con la copia N» en la vitrina (sin crecer; desde UX-3 fallaba en CI, también en main, cuando el sobre del día traía dos copias del mismo tazo).
- **Para el PO.** (1) La pausa de la calle sigue con «Sonido: sí» como fila de texto; ¿la igualamos a la de Canal (ícono y fila secundaria)? (2) En la reta, ¿«Tira Ana» o «Le toca a Ana»? (el segundo no cabe a 320 px con nombres de 12 letras). (3) A 390 px de alto con el navegador abierto (~390×660) también sale el ícono del poder y no la etiqueta: ¿basta, o se quiere el «sigue Nina en…» ahí (hoy solo en la pausa)? (4) El orden de novato quedó Calentar → Canal 99 (atenuada) → Jugar; la alternativa es Calentar → Jugar → Canal 99.
  *(Resueltos en UX-4: 1 y 3 se implementaron; 2 y 4 se quedan como están, decisión del PO.)*

### Pausa de calle y poder legible (UX-4)

Las decisiones del PO sobre los pendientes de UX-2. Capturas antes/después en 320×568, 390×660, 390×844 y 430×932 (y con movimiento reducido): `C:\Users\emili\Código\tazos-ux4-capturas\` (`antes/`, `despues/`, y `cap.mjs`, el recorrido que las toma). No toca loader, build ni service worker.

- **Una sola pausa** (`pause()` en `game.js`, `ui.pausa` en `src/ui.js`). La calle (de a mentís, de a devis, reta) y Canal 99 abren la misma: la regla en su tarjeta (`.regla`), Continuar a todo lo ancho y abajo, en una fila, Sonido como ícono de bocina (tachada si está apagado; nombre accesible «Sonido: sí/no») y las salidas del modo. Cada modo trae sus datos y nada más: `pause()` del hub de la calle → `house(real)`: la regla («Tres tazos por lado. Si volteas, repites.»), «Cómo se gana: Gana quien se lleve más.» y, solo de a devis, «En juego: tus 3 tazos.»; y «Abandonar» («Abandonar y ceder los restantes» de a devis); `onAirPause()` → regla del programa, mangas de Tito, «Cómo se gana», «Salir y seguir después» y «Rendirse · …». El CSS (`section.pausa`, `src/ui-css.js`) pasó de columnas fijas (`48px 1fr 1fr`) a una fila flexible: sirve con una salida o con dos. Sigue respetando «Pausa al caer»: el ☰ en pleno tiro no la abre hasta que cae el tazo.
- **Letrero de la reta.** Se queda «Tira Ana» (decisión del PO), verificado en las capturas.
- **Poder de las Chicas en pantallas bajas** (`hud.globo`, `src/hud.js`). Donde solo cabe el ícono (menos de 750 px de alto: 390×660, 320×568), tocar el marcador (todo él; el ícono es un `<button>` con `aria-expanded`) saca la etiqueta completa como globo bajo el encabezado: «Itzel: gravedad 75 % · sigue Vicky en 2 turnos», en altas y bajas (el marcador va en mayúsculas; el globo no). Se cierra solo a los 3 s, con otro toque o al tocar fuera. No estorba el tiro: el globo no recibe toques (`pointer-events: none`) y el «tocar fuera» escucha `pointerdown` en captura y pasivo, sin detenerlo, así que el mismo deslizón que lo cierra lanza el tazo. El marcador crece a ~51 px de área táctil con padding y margen negativo (no se mueve nada). Con movimiento reducido aparece sin animación. Desde 750 px de alto la etiqueta ya está a la vista y tocar no hace nada.
- **Orden del menú del novato.** Se queda Calentar → Canal 99 → Jugar (decisión del PO).
- **Tamaño (ADR 0003).** `game.js` 4945 → 4937 (la pausa de la calle y la de Canal 99 eran dos copias), línea base actualizada; `index.html` sin cambios. Pruebas: `test/hud.test.js` (globo: abre, se cierra solo, por fuera sin comerse el toque, con otro toque; el ícono es botón; una vista sin poder lo cierra; CSS con movimiento reducido), `test/ui.test.js` (`ui.pausa` y la fila flexible) y `test/e2e/pausa.js` (nuevo, en `test:e2e`; `mobile.js` está en la línea base y no puede crecer): el ☰ en pleno tiro de a mentís no abre la pausa, se abre al caer y es la de Canal 99; a 390×660 el globo de Itzel se lee, no se come toques, se cierra solo, sale sin animación con movimiento reducido, y un deslizón sobre la mesa lo cierra y tira.
- **Para el PO.** *(Los tres se aprobaron y ya están: «Gana quien se lleve más» y, de a devis, «En juego: tus 3 tazos»; globo en altas y bajas; autocierre a 3 s.)* (1) La tarjeta de la calle solo trae la regla («Tres tazos por lado. Si volteas, repites.»); ¿agregamos «Cómo se gana» o lo que está en juego («De a devis · lo que voltees es tuyo»)? No se inventó copy. (2) El globo va en mayúsculas, como el resto del marcador; ¿lo queremos en altas y bajas para leerlo más fácil? (3) A 320×568 el globo baja hasta la fila 2 (Cargar, el comercial) durante 4 s; no se come sus toques, pero los tapa a la vista. ¿Bajamos el tiempo a 3 s?

### El audio que se apagaba (fix-audio-se-apaga)

Bug reportado: «el audio a veces se apaga y no vuelve a prender hasta momentos random».

- **Causa.** `src/fx/effects.js` creaba y reanudaba el `AudioContext` solo en `unlock()`, y `game.js` lo llamaba en un único lugar: el `pointerdown` que empieza un tiro en la mitad baja de la mesa. Además solo reanudaba si `state === "suspended"` (iOS deja el contexto en `"interrupted"` tras una llamada, el bloqueo, otra app de audio o un cambio de Bluetooth), nunca recreaba un contexto `"closed"` y no escuchaba `visibilitychange`/`pageshow`. El sonido volvía solo cuando el jugador empezaba el siguiente tiro (el «momento random»); los menús, el sobre, los stings y el aplauso de Canal 99 se quedaban mudos mientras tanto. Un clip que fallaba al decodificar se perdía para siempre (promesa sin `catch`).
- **Arreglo.** `listen(hide)` (en `game.js` al arrancar, una vez): todo gesto (`pointerdown`, `pointerup`, `touchend`, `click`, `keydown`, en captura y pasivos) llama a `unlock()`, que pide `resume()` dentro del gesto mientras el contexto no esté `"running"`; volver a la página (`visibilitychange`, `pageshow` de bfcache, `focus`) también lo intenta. Un contexto cerrado, o uno cuyo `resume()` se rechaza, se reemplaza en el siguiente gesto (los AudioBuffer decodificados se conservan). Un clip que no decodificó se reintenta. Con el contexto dormido no se agendan sonidos (sonarían todos juntos al despertar). `hide` absorbe el `haptics.stop()` que ya había en `visibilitychange`/`pagehide`. `replay()` restaura `quiet` en `finally`: un fallo al rehacer el tiro ya no deja la sesión muda. El service worker no interviene (el audio va en base64 dentro del bundle). Diseño sonoro sin cambios.
- **Pruebas.** `test/effects.test.js` (AudioContext falso): crear y reanudar en cualquier gesto, reanudar desde `interrupted`/`suspended` en cada gesto, volver a la página, reemplazar uno cerrado o que rechaza `resume()`, nada se acumula dormido, silenciar y volver, reintento de un clip. `game.js` sin crecer (4524).
- **Regresión en el juego real (test/regresion-audio).** `test/e2e/audio.js`, en `test:e2e` (≈37 s): el juego servido por HTTP en Chromium con el `AudioContext` de verdad envuelto (registra contextos, `resume()` y cada fuente que arranca con el estado de su contexto). Chromium headless no aplica la política de autoplay, así que el espía la imita: sin un evento `isTrusted` el contexto nace suspendido y `resume()` no arranca (no sirve `navigator.userActivation`: `page.evaluate` de Playwright lo enciende). Siete casos, cada uno en su página y reportado aparte: tocar «Jugar» despierta el audio; a mitad de partida, cuatro veces seguidas `interrupted`/`suspended` y un toque en la mesa o en el letrero lo reanuda; `visibilitychange` y `pageshow` (persisted) lo reanudan sin toque; un contexto cerrado se reemplaza al siguiente toque y el tiro suena en el nuevo; con el contexto «interrupted», la jugada del rival no agenda nada; recargar en pleno vuelo y un toque que no es tiro trae el sonido; Sonido no/sí, también tras recargar. Revirtiendo `game.js` y `src/fx/effects.js` de #162, fallan seis de siete, cada uno en su propia aserción (Sonido no/sí pasa también antes: es guardia). La rama de `replay()` que lanza no se alcanza en el navegador: si el tiro guardado revienta, el arranque entero cae en «No se pudo cargar el juego»; la cubre el `finally`.
- **Hallazgo (pendiente, decisión del PO).** `wake()` abre la ventana de gracia de `live()` (1 s) también fuera de un gesto: el `buttons[0].click()` sintético del arranque pasa por `unlock()`, pide `resume()` sin gesto y deja agendar sonidos con el contexto todavía suspendido. Tras recargar a mitad de tiro en Canal 99 se ve uno (a ~300 ms) que sonaría hasta el primer toque. Arreglo sugerido: abrir la gracia solo desde un gesto real (`unlock(e)` con `e.isTrusted`). El e2e mide la gracia contra cualquier `resume()`, como el código de hoy; al arreglarlo, endurecer `nothingAsleep`.
- **Pendiente de verificar en dispositivo.** iPhone: llamada entrante, bloqueo de pantalla, Siri, cambio a otra app con música y a audífonos Bluetooth, y volver; el sonido debe regresar al primer toque. El interruptor de silencio de iOS sigue silenciando el juego (Web Audio es «ambient»; cambiarlo sería decisión de diseño).

### La pausa y las preguntas (pila/1-bugs-pausa)

Tres bugs de la auditoría del 28-dic, reproducidos en el navegador. Sin cambios de reglas, física ni guardado.

- **El rival tiraba con la pausa abierta.** ☰ en los 320 ms en que levanta su tazo abría la pausa, pero el vuelo seguía en su propio `requestAnimationFrame` y lanzaba. Ahora `screen()` lo cancela, y Continuar (`turnReady`) vuelve a empezar su turno, una sola vez. El rival elige su tiro de nuevo al continuar; en Canal 99 eso gasta otra extracción del azar del anfitrión.
- **El resultado de la calle salía encima de otra pantalla.** Tras el último tiro la partida ya está liquidada y guardada (`finish`), pero durante ~1.4 s ☰ ofrecía Abandonar y luego el temporizador pintaba el resultado donde estuvieras. Ahora ☰ muestra el resultado de una vez, como en el Club, y abrir cualquier pantalla cancela el temporizador (`ending`). Nadie gana ni pierde tazos distintos.
- **La calle preguntaba con el texto de un patrocinador.** `question()` es la única que abre `#ask`, y quien pregunta pone siempre su texto y sus dos botones.
- **Pruebas:** `test/e2e/pausa-turno.js`, en `test:e2e`. Los seis casos fallan con el `game.js` anterior. `game.js` 4432 → 4429.
- **`pausa-turno.js` ya no depende de la suerte.** El caso del Club fallaba de vez en cuando («60 s sin tu turno») porque el examinador puede ganar la prueba en su turno de apertura (108 de 1000 en el motor, con la mesa de la prueba) y entonces sale REPROBADO, no tu turno. No era un atasco. La prueba fija `Math.random` en un valor constante (una semilla no basta: las chispas también sortean, según los cuadros) y cubre los dos finales.

### Pantallas fuera de game.js (pila/2-pantallas)

`game.js` 4429 → 3439. Solo se movió código: 41 estados de inicio, Ajustes, álbum, sobre, preparación y resultado dan los mismos píxeles, HTML, azar gastado, guardados, vibración y foco que antes (misma semilla, sin animaciones).

- **Cómo se conectan.** Cada pantalla es una función `create…(host)` (o `shell(host)` en un modo) que game.js llama una vez; su encabezado lista lo que pide, doce entradas a lo más. `kit` es lo que comparten: cómo se pinta un tazo.
- **Qué se quedó.** `home()` decide qué espera en la mesa y luego llama al menú. «Proponer torre» es de la mesa. `masteryPage` son once líneas que unen piezas.
- **`src/mastery.js` no se importa desde un modo:** lee el registro, y el ciclo cambiaría el orden en que se suscriben al bus. Por eso el hub de la calle recibe `ended`.
- **El sobre con movimiento reducido** se quedaba sin salidas si un tazo caía de cara (`pour()` avisaba antes de devolver la escena). Arreglado en `pila/3-canal99`.

### Canal 99 fuera de game.js (pila/3-canal99)

`game.js` 3439 → 2617. Solo se movió código: 69 estados (guía, las ocho cortinillas y mesas, Vicky, Rebobín, copia, mangas, premio, pausas, resultados, despedida) dan el mismo HTML, azar gastado, foco y orden de guardados, vibraciones y sonidos que antes; los píxeles también, salvo por el «+1» de abajo.

- **`here()`** busca qué shell es dueño de la partida: Canal 99, el Club o la calle, que se queda con lo que nadie reclama. game.js no pregunta en qué modo está. Le pide a ese shell `settled`, `pause` y dos rasgos: `tv` (los avisos se borran solos, el anfitrión anuncia su tiro, el encabezado y el marco son los del programa, y un tiro no cuenta para el récord de la calle) y `campaign` (tercio inferior, sin «Proponer torre»).
- **`live.js` no toca el tiro, el motor ni `resolving`.** Pide `act` (una acción del programa) y `table`/`turnReady`. La pila nueva la arma game.js en `settle()` antes de preguntar qué sigue.
- **El sábado** (sintonizar, corte, avanzar, revancha, premio) vive solo en `run.js`; `tools/campaign.js` juega el mismo.
- **El «+1» que se quedaba pintado** está arreglado en `pila/4-dibujo`.

### El dibujo fuera de game.js (pila/4-dibujo)

`game.js` 2617 → 1614. Mismas llamadas al contexto 2D y mismos píxeles en cada paso, y los mismos parámetros de tiro para 16 gestos fijos.

- **Qué se quedó y por qué.** `render()` (el orden de las capas), `launch()`, `turnReady()`, el turno y los manejadores del dedo comparten `match`, `eng`, `shot` y las banderas del turno: sacarlos solo movería el acoplamiento.
- **Sin nada nuevo por cuadro:** `view` es un objeto que cambia en su lugar, y las funciones reciben el contexto (`c`) y valores sueltos.
- **`dibujo.js` no mira píxeles.** Toma el reloj y el azar, apaga WebGL (prueba también el respaldo) y compara llamadas; da lo mismo en Chrome 159 y en el Chromium 1259 de Playwright. Si falla, `VOLCADO=dir` deja las llamadas en texto para comparar dos builds (`TAZOS=ruta` elige el HTML).
- **El «+1» que se quedaba pintado.** Una marca nacida en pleno tiro (el rebote de Rocco) detenía su bucle, y `animate()` creía que seguía vivo. Ahora el bucle espera a que el tiro caiga.
- **`tools/perf.mjs`** vuelve a medir la última manga de Tito (escribía en `m.canal`, que ya no existe).

### El inicio con dos campañas (feat/inicio-dos-campanas)

El dueño jugó el Club completo y lo sintió como un añadido: Canal 99 tenía tarjeta en el inicio y el Club, un renglón sin descripción debajo de Calentar. Ahora cada campaña tiene su tarjeta, del mismo tamaño, y «A jugar» va por grupos. Sin cambios de reglas, guardado ni dificultad.

- **El contrato.** Cada shell trae `entry()` y `game.js` las junta en `entries`; `home.js` no conoce modos. `{ group, ongoing, card: { title, note, art, cls, open }, rows: [[texto, fn, clase, descripción]] }`, o `null` si no hay nada que mostrar. `group` es `campana`, `rapida` o `practica`. La forma es de `home-css.js`; la identidad la pone el CSS del modo sobre `cls` con `--id-fondo`, `--id-texto`, `--id-acento` e `--id-sombra`. Un tercer modo suma su `entry()` y su lugar en la lista de `game.js`.
- **Orden.** La carta sin abrir va primero, aun con una campaña a medias: `card.priority` (0 si falta) ordena solo las tarjetas, no «A jugar». Luego lo que está a medias. Con las dos a medias (o ninguna), Canal 99 y luego el Club: el guardado no tiene fecha de la última jugada (`tour` no guarda ninguna y `run.started` es del inicio del intento), así que saberlo pediría un campo nuevo. El orden fijo es el orden en que se descubren, y es el mismo en «A jugar».
- **Lo que dice el Club** (`portada.js`): invitación a presentarse, «Vuelve a presentarte · llegaste a la 2 de 4», prueba, tazos y examinador en curso, aprobado sin elegir su tazo, o socio con su número, rango y récord. Solo nombra al examinador que el expediente ya destapó.
- **Lo que presume Canal 99** sin programación en curso: «2 programaciones ganadas · 1 sin revancha» (`progress.canal99.wins` y `mastery.stats.perfect`). Sin nada ganado, «Cinco programas por ganar».
- **Rondas ganadas.** `run.commit` del Club emite `match:end` (`won` si ganaste la prueba): suma una a `matches.won`, sin contar lo jugado antes ni repetir al recargar. Ese contador solo lo lee la invitación (`INVITE`), que un jugador del Club ya abrió. Logros usa los suyos (`mastery.stats`) y el Club no declara ninguno: no cambian metas ni sobres. Con `?club` y sin invitación, diez rondas sí encolan la carta (solo desarrollo).
- **Jugador nuevo.** `ui.novato` cuenta un intento del Club (`attempts`) como haber jugado; mirar el expediente, no.
- **Teclado.** El lanzador del inicio atrapaba el foco (su `onkeydown` devolvía `false` y cancelaba Tab); ya se puede seguir a las tarjetas.
- **La sorpresa.** Sin invitación, o con ella pendiente, `entry()` da `null`: ni tarjeta ni hueco. Entregada y sin abrir, en su lugar está «Una carta para ti», sin nombrar al Club.
- **Carga.** El retrato está en el paquete del Club. Mientras no llega se ve la marca del examinador (SVG en el código) en el mismo recuadro, y `data-activo` pone la imagen sin mover nada. `unlock.wanted` suma el intento en curso: el paquete se pide en segundo plano, tras el primer cuadro. La primera descarga no lleva arte nuevo.
- **Pantallas chicas.** Con dos tarjetas en 320×568 el lanzador se achica; «Jugar» y el dock quedan en el mismo sitio en todos los estados.
- **Pruebas:** `test/home-screen.test.js` (orden, estados, un tercer modo, nada del Club antes de la invitación), `test/e2e/inicio.js` y `test/e2e/carga.js` (4d: el retrato que llega tarde).
- **Dónde más el Club queda de segunda (propuestas, sin hacer):**
  1. (Irá con el rediseño del Cambista.) Logros: el Club no tiene pestaña ni metas, y aprobarlo no suma nada. Darle `progress.logros` (primer examinador, aprobar, socio de honor), visible solo tras la carta. Cambia el total de 21 y los sobres de logro.
  2. Álbum: el Eclipse sale bajo el filtro «Lenticular», pensado para Canal 99. Un filtro «Dos tomas», o uno propio.
  3. La espera: quien abrió la carta pero no tiene intento ni es socio siempre pasa por «Abriendo el expediente…». Pedir el paquete también con la carta abierta (2.2 MB en segundo plano).
  4. HANDOFF §3 «Modos» solo describe la calle: faltan las dos campañas.
  5. Ajustes y el resultado de la calle no nombran a ninguna campaña: sin cambios.

### Tres sobres de bienvenida (feat/bienvenida-y-repetidos)

Pedido del dueño: que quien empieza tenga algo interesante más allá de sus protegidos.

- **Quién.** Solo una cuenta nueva (`save.js` `loadSave`, también al empezar de nuevo sobre un guardado ilegible). `s.welcome = { left, special, designs }` es opcional: un guardado existente no lo tiene y no recibe nada, sin subir de versión.
- **Qué.** Tres sobres de tres, con el azar de siempre (`src/welcome.js`). Si en los dos primeros no salió un holográfico, un metálico o un Aqua, el tercero lo asegura. No miran ni mueven `last`: el diario sigue con su reloj.
- **Dónde.** El botón Sobre los ofrece antes que el diario («3 de bienvenida») y el resultado, «Abrir otro · quedan 2». Se comprometen al abrirlos, como cualquier sobre; si otra pestaña ya abrió uno, la página se recarga.
- **Efectos.** Ningún logro ni sobre de logro se dispara por abrirlos, y `novato()` no cambia: Calentar sigue al frente.
- **La invitación del Club no se adelanta** (decisión del PO). Sus diseños entran al álbum y a `s.designs`, pero no suman a `designs.new` (`grant` con `counts: false`), ni después al repetirse o al perderlos y recuperarlos. `s.welcome.designs` los recuerda para que `save.js` tampoco los sume si rehace un contador dañado. `designs.new` solo lo lee `INVITE`. En 20 000 cuentas, la carta del primer día (con diario y regalo Aqua) sale en 0 %, igual que sin bienvenida; quien solo abre sobres la recibe en 4.1 días de media en vez de 3.3, porque lo que ya salió en la bienvenida no cuenta.
- **Pruebas:** `test/welcome.test.js`, `test/pack-screen.test.js`, `test/home-screen.test.js` y `test/e2e/bienvenida.js`.

### Repetidos en De a devis (feat/bienvenida-y-repetidos)

La lista ya iba con los repes primero, pero sin agrupar ni decirlo, y el dueño no lo notó.

- **El filtro.** «Repetidos (n)» / «Todos (n)» sobre la lista, solo de a devis; las dos cuentas son de tazos. Abre en Repetidos si te sobra alguno. Cambiar de filtro o de rival conserva lo elegido y el lugar de cada lista.
- **La ficha** (`src/modes/calle/repes.js`): una por personaje y acabado, con «×N» (las que tienes) y «Te sobran 2» o «Pones 1 de 2». Tocarla pone una; «−» quita una. Siempre conservas una: la protegida o la del lanzador, o la más vieja. Una edición de maestría no cuenta como copia. Orden: más copias, luego plástico, luego lo especial.
- **Con menos de tres sobrantes** lo dice y se completa en Todos, que sigue como estaba (con su «¡Único!»). `offer` no cambió.
- **Pruebas:** `test/calle-repes.test.js`, `test/calle-hub.test.js` y `test/e2e/repetidos.js`.

### Mazmorra Infinita: los Malditos (#194)

32 personajes (`src/dungeon.js`, ids 66–97) con dos caras completas. Mantener el dedo en la vitrina, o un golpe en la mesa, abre la otra cara: los héroes se corrompen y los villanos se redimen (`redemption`). El canon está en `docs/Lore/mazmorra-infinita.md`; el dibujo, en `src/render/curse.js` y `curse-match.js`.

- **Dónde salen.** 10 % por pieza (`packPiece`) en el sobre diario y en los de bienvenida. Ni en el regalo Aqua, ni en los sobres de logro, ni en el Club, ni en Canal 99. En la bienvenida, uno cuenta como especial para la garantía.
- **Acabado propio.** `finish4` 7, «Maldito», con su filtro. No es plástico: `same` y `offer` lo igualan solo con otro Maldito, y `stock` garantiza tres a cada rival (también a los de un guardado de antes, al preparar la siguiente apuesta). El que pierdes queda con el rival y es lo primero que pone si ya no lo tienes. Contra un protegido nunca sale uno, ni de a mentís.
- **Lo que lee el catálogo.** El total del álbum pasa de 65 a 97 (quien lo tenía completo vuelve a tener huecos). Ninguna meta, sobre de logro ni la invitación se miden contra él. Ganar con un lanzador Maldito no suma a las maestrías de los otros acabados, igual que con uno Aqua.
- **Carga.** La segunda cara (901 KB) va en su propio paquete, `malditos` (`assets.tarde`): no la esperan ni el arranque con guardado ni la puerta de la calle, y llega en segundo plano. Si alguien revela uno antes, ve la primera cara hasta que llega (`faces.js`, `pending`). El sitio completo queda cerca de su tope de 14 MiB.
- **Rendimiento del golpe.** Cada cuadro de la grieta costaba más que toda la mesa (sombras difuminadas a 320 px, y dos piezas a la vez). Mientras vuela el lanzador se pinta a la mitad, una pieza por cuadro y con las caras ya reducidas; en calma, la impresión entera, igual que antes. `prints.js` prepara la segunda cara antes del golpe. A 390×844 en los 600 ms tras el golpe, con seis Malditos y otro de lanzador:

| CPU | | Cuadro medio | p95 | Peor (media por tiro) | Más de 33 ms |
|---|---|---|---|---|---|
| 4x | sin Malditos | 16.7 ms | 17 ms | 21 ms | 0 % |
| 4x | antes | 36.4 ms | 102 ms | 114 ms | 35 % |
| 4x | ahora | 17.9 ms | 24 ms | 35 ms | 2 % |
| 6x | sin Malditos | 17 ms | 25 ms | 31 ms | 1 % |
| 6x | antes | 52.4 ms | 167 ms | 170 ms | 34 % |
| 6x | ahora | 27.1 ms | 52 ms | 58 ms | 25 % |

- **Pruebas:** `test/dungeon.test.js` (reparto, De a devis, recuperar, repetidos, logros), `test/curse.test.js`, `test/prints.test.js`, `test/faces.test.js`, `test/welcome.test.js`, `test/modes-assets.test.js` y `test/e2e/carga.js`.

### Menos texto, más premio (feat/premio-al-ganar)

Un tester dijo «mucho texto» y casi se salta los comerciales porque «se sienten como intromisión». El dueño eligió la dirección A de las maquetas. Criterio general desde aquí: **si el momento ya lo dice, el texto sobra**. Una regla o un poder se ve en una miniatura y se dice en 8 palabras o menos.

- **El regalo (reemplaza al corte comercial de las fases 61, 64 y 68).** Ganar un programa antes de Tito es una sola pantalla (`src/modes/canal99/regalo.js`, estilos en `regalo-css.js`): «¡Ganaste!», el marcador y, un segundo después, dos productos que caen sobre el piso del programa. Un toque y es tuyo; otro lo cambia, y tocar el que llevas lo suelta. «Ahora no» (o «Me quedo con Pegatodo», si ya traías) no pide confirmación. La parodia sigue en la cinta «Cortesía de nuestros patrocinadores», las marcas y sus jingles. Se fueron «Corte comercial», la programación repetida, «Al volver…», «¡Ya regresamos!» y `stage.cover`.
- **Un logro nuevo** se dice en un renglón al pie de esa pantalla, sin tarjeta, para no competir con el regalo; completo, en Logros.
- **La causa** (`cuenta.js`) solo sale al ganar si la decidió la regla del programa (`decidio`: «Tus rebotes valieron doble»). Al perder y con Tito sigue completa. La frase de despedida del anfitrión se dice en la mesa (`live.js`, `say("lose")`), mientras caen las chapas.
- **Cuándo se decide y se guarda.** `src/modes/canal99/comerciales.js` (salió de `canal.js`) arma `tour.gift = { at, pair, held }` dentro de `run.commit`, en la misma escritura que la victoria. Tocar un producto guarda `tour.ad` luego luego (`run.pick`); seguir pone `tour.seen` y borra `gift` (`run.choose`). Recargar o salir a medias enseña las mismas dos y lo que llevabas; salir con uno ya elegido cierra el regalo. Un guardado de antes, a medio corte (`at` sin `seen` ni `gift`), arma el suyo al preguntar. Sin versión nueva del slot: `gift` es opcional.
- **Rayos X no se regala** (`RETIRED`) hasta rediseñar su efecto; quien lo trae lo conserva y lo usa. Con cuatro marcas siempre hay dos distintas: a lo más una choca con el programa y otra es la que llevas (`test/canal-regalo.test.js` recorre programas, semillas y marcas). Con #203 a #207 integrados, `npm run campaign` (48 cuentas por perfil, tope 60): completan la programación el 8 % de las veces el novato, 51 % el aprendiz y 100 % el experto, y el aprendiz junta los ocho diseños en 17.3 programaciones. Lo que suma cada comercial (novato · aprendiz · experto): Dinamita +10 · +7 · 0, Pegatodo +11 · +7 · +2, Rebobín +5 · +4 · +1, Relámpago +3 · 0 · 0, Rayos X −4 · −2 · 0. `npm run club` y `npm run balance` pasan.
- **El poder en la mesa** (`src/modes/canal99/poder.js`, `poder-css.js`). `#ad` sale de la barra y vive junto a tu mano, con la caja del producto. Un toque se lo pone a tu chapa (halo, calcomanía y, con Dinamita, la mecha) y otro se lo quita mientras no tires: la acción `quita` de `match.js` lo devuelve entero a `tour.ad`. Sin preguntas: al ponerlo, la línea de abajo dice qué hace. «¡Úsalo!» sale hasta la primera vez (`flags.usado`). Lo que lleva tu chapa se aparta al agarrarla, así que nada sigue al dedo por cuadro. Los avisos que repetían lo que se ve se fueron.
- **Su instante** (`src/modes/canal99/instantes.js`, `instantes-css.js`). Cada comercial tiene un segundo propio al actuar, en `#fx`: «¡Pum!» donde pegó Dinamita, el chicle que jala la chapa (`glue`), el casete que rebobina y «Turno gratis» con su lata. Es HTML con `transform` y `opacity`: el lienzo conserva las ondas y los hilos, pero ya no escribe ¡BOOM! ni ¡PEGADO!. Suenan y vibran con lo que ya había. No se repite en un tiro que se resuelve al recargar. Rayos X sigue con su aro dorado.
- **La entrada a un programa** (`src/modes/canal99/entrada.js`, `entrada-css.js`, `reglas.js`). Una regla nueva se detiene en su cortinilla: la chapa, la frase del anfitrión, su miniatura y 8 palabras o menos (`cortas`). «?» cambia la tarjeta por la regla completa y cómo se gana; la pausa sigue igual. «Voltea más chapas que Pancho.» sale solo en el primer programa de la cuenta. Una regla que ya jugaste (`flags.vistos`, se anota al tocar «¡A jugar!») va directo a la mesa: una franja con el anfitrión pasa en dos segundos (`PASA`) o se quita al tocar, sin recibir el toque, y si él abre espera ese tiempo más. La revancha también entra así. Una cuenta de antes, sin `vistos`, ve cada cortinilla corta una vez.
- **Las Chicas y Tito.** La cortinilla de las Chicas dice la idea; cada una se presenta en la mesa la primera ronda que le toca, solo mientras el programa es nuevo (`live.js`, `presenta`). Tito siempre se detiene, porque sus mangas cambian: enseña las tres caras y las reglas van tras «?» y en la tarjeta con que ya abre cada manga.
- **La ficha del Club** (`src/modes/club/ficha.js`, `ficha-css.js`, `minis.js`). Una sola hoja reemplaza a la hoja entre pruebas y a la ficha: a quién venciste, el examinador vestido por su tema, su regla en 8 palabras o menos con miniatura y «?», las dos pilas («Tuyas» en ámbar, «Suyas» en rojo) y el botón que apuesta. «Vacía su pila antes que la tuya.» sale la primera vez. Desde la segunda prueba, tocar una tuya la saca de la apuesta: se pone gris, el botón cuenta («Apostar tres») y la línea dice qué pasa; cada cambio válido se guarda con `apostar`. Con Cero empiezan tres y las demás esperan de reserva. Son las reglas de `cambista.js`, sin cambios: la primera prueba y el pacto de sangre apuestan todo. Los folios de revisiones 1 y 2 siguen con su hoja y su ficha (`view.js`). El Cambista conserva su pantalla; su rediseño va después.
- **Miniaturas** (`src/ui/minis.js`, `minis-dibujos.js`, `minis-css.js`): cada modo declara las suyas como datos en `src/modes/<id>/minis.js`. Solo `transform` y `opacity`, con la Web Animations API, sin trabajo por cuadro; con movimiento reducido queda quieto su cuadro clave. Decoran (`aria-hidden`): la frase de al lado lo dice todo. Una pieza que se voltea no lleva opacidad: el navegador aplana el 3D y no se vería el reverso.

### Volteazo: nombre, logo e ícono (feat/volteazo)

El juego deja de llamarse Tazos. Solo cambia lo que se ve; ni reglas, ni balance, ni guardado.

- **Las palabras.** La pieza es «chapa», en femenino («Trae una sola chapa»). Los acabados siguen en masculino («Metálico», «Maldito»): son el nombre del acabado, no de la pieza. Las de la Mazmorra son Chapas Malditas. El doble sentido con la cerradura del Club se queda sin explicar.
- **Lo que no cambia:** `tazos.v1`, `tazos.backup.*`, la caché `tazos-<hash>`, los eventos, los ids, las rutas y la dirección web. Con guardados de la versión anterior, `tazos.v1` queda idéntico byte a byte al abrir esta.
- **El control** (`test/marca.test.js`). Lee las cadenas de todo el código, la página y el manifiesto, y falla si alguna dice «tazo». Las excepciones internas van una por una, con su razón, y deben seguir en uso.
- **El logo** (`src/ui/logo.js`): SVG en trazos, con nombre accesible «Volteazo». Lo usan el inicio, el sobre y, por `tools/build.js` (`<!--LOGO:id-->`), la moneda de carga y la esquina de Calentar. Cada lugar pide su id.
- **Los íconos** (`npm run icons`, de `assets/marca/yeti.webp`): 180, 192, 512, el adaptable con el Yeti dentro de la zona segura, y `artifacts/icon-ios-1024.png`, RGB sin canal alfa, para la App Store (no se versiona). `tools/png.js` los escribe con paleta, para que quepan en el sitio.
- **La app instalada** conserva su identidad: el manifiesto no declara `id` y `start_url` no se movió. El nombre y el ícono del teléfono los cambia el sistema cuando quiere; en iOS, solo al volver a agregarla.
- **Al compartir** (`src/compartir.html`): título, descripción e imagen de 1200×630 (`icons/compartir.jpg`). Lleva la dirección completa: si cambia el dominio, se cambia ahí.
- **Reversos** TELECHAPAS (#198), recomprimidos a WebP 0.95: 38 y 49 KB.
- **Pruebas de ausencia.** «El Club no se ve antes de la invitación» buscaba el título exacto y se habría vaciado con el cambio de nombre; ahora busca «Club» en toda la pantalla.

### La app de iOS (feat/ios)

Todo el porqué está en el [ADR 0010](docs/adr/0010-app-de-ios.md). **Aún no se ha compilado**: aquí no hay Mac, y la primera compilación en Codemagic dirá lo que falte.

- **Compilar:** `npm run ios` (el paquete de la app y `cap sync`) corre en Codemagic, a mano o con una etiqueta `ios-*`. `npm run build` sigue siendo solo la web; después de `build:ios`, `dist/` es el de la app: no lo publiques.
- **El código nativo** está en `src/nativo/`: `guardado.js` (dos ranuras y quién gana), `vibra.js` (el Taptic Engine), `arranque.js` (los plugins) y `juego.js`, lo único que el juego importa.
- **Ajustes** suma «Pasar mi partida» en la web y en la app (copiar, traer y, si se reemplazó una, «Recuperar la anterior»), y «Privacidad» solo en la app. El mismo texto (`src/privacidad.js`) sale en `privacidad.html`.
- **Al salir de la app** (bloqueo, llamada, centro de control): calla, deja de vibrar, baja el guardado pendiente y abre la pausa. Con una pregunta en la mesa no pausa, porque la pausa la borraría.
- **Pendiente para la tienda:** el contacto en `src/privacidad.html` (marcado `CONTACTO`), la clasificación por edad y las capturas.

### Primeros tiros y «¿por qué perdí?» (feat/primeros-tiros)

Sale del primer tester: soltaba la chapa en vez de lanzarla, no sabía del canto y en Canal 99 no vio que se le acababan los tiros.

- **La mano** (`src/ayuda.js` decide, `src/ui/ayuda.js` la pinta). Hace el gesto real sobre tu chapa, en el primer tiro de cualquier modo. Se quita al tocar y vuelve a los 2.6 s de quietud. Sustituye las tres tarjetas del tutorial, «Siguiente», «Apagar» y la fila «Tutorial» de Ajustes. Es CSS (`transform` y `opacity`); con movimiento reducido queda una figura quieta. Los `@keyframes` llevan `ay-` porque los nombres son de todo el documento (`reverso` ya era de la carta del Club).
- **Soltar sin impulso no es un tiro** (`slip`, `src/match/gesture.js`): soltarla quieta, jalarla para atrás o frenar antes de soltar no gasta nada, lo dice y repite la mano. Regresar al inicio sigue siendo cancelar, sin aviso. **Cambio:** antes, subir y frenar tiraba a la fuerza mínima (0.24). El corte es 0.3, donde la física da cero (`FORCE[0]`). Con el pulso del ADR 0009, 150 tiros por fuerza bien apuntados al borde:

  | Fuerza | 0.24 a 0.45 (ocho valores) | 0.5 | 0.6 | 0.65 | 0.8 | 0.9 | 1 |
  |---|---|---|---|---|---|---|---|
  | Voltean | 0 de 150 cada una | 133 | 146 | 149 | 137 | 108 | 86 |

  Dinamita sí voltea flojito, pero igual a 0.24 que a 0.31 (150 de 150): basta con soltar en movimiento.
- **La mano hace un tiro que sirve.** La primera versión subía 0.19 del alto a fuerza 0.77 y caía en el centro de la torre: ese gesto, hecho de verdad en Calentar, volteó 0 de 20. Ahora sube 0.135 a fuerza 0.63 y cae en el borde: 20 de 20, a 390 y a 320 px. `test/ayuda.test.js` lee la animación del CSS y revisa fuerza, inclinación y borde; si cambia la física, el gesto o el encuadre, avisa.
- **Va a donde está la torre** (`feat/mano-dos-torres`). `blanco` elige la chapa más alta, destapada y sin voltear (en Calentar, la del reto; en el Club, nunca la tuya) y `toward` (`gesture.js`) saca el recorrido del dedo que pega en su borde: de lado, si hace falta, y con la misma fuerza aunque suba más. Fuera del centro hay torres en Mugre y Pelusa, la manga de Tito con esa regla y los cuatro examinadores del Club, además de cualquier mesa a media partida. `test/mano.test.js` copia el gesto en el motor para todas esas mesas; `test/e2e/mano.js` lo copia de la animación en la página. `test/e2e/cuadros.js` comprueba que, inclinada, la mesa tampoco dibuja por ella.
- **Cuándo se da por aprendido:** tres tiros con fuerza de 0.5 o más. Se cuentan en `state.coach`, la llave del tutorial de antes. Quien ya sabía y suelta sin impulso tres veces seguidas ve la mano otra vez.
- **El canto** sale una vez, después de aprender el tiro: en el turno que sigue a un tiro fuera de la zona verde, o tras seis tiros buenos. Con fuerza 0.65, plana (0.44 o menos) volteó 0 de 150 y entre 0.6 y 0.9, de 143 a 148. `state.ayuda.canto` recuerda que ya se vio.
- **Guardados de antes:** una cuenta con cualquier rastro de juego no ve ninguna de las dos (`arranca`). Se piden en Ajustes y en la pausa, «Cómo se lanza».
- **Canal 99:** el marcador es un tablero con una caja por lado: puntos y tiros como fichas en dos filas de tres (18 px; 15 en 320), que al gastarse saltan y quedan en un punto. El tiro extra es un «+1» y en Tito las mangas son estrellas. La caja mide 62 px de alto (54 en pantallas angostas) y no llega a la fila 2; el letrero usa dos renglones si no cabe. `format.hud(m)` trae `shots` y `free`. En tu último tiro cambia el letrero y una tarjeta dice qué necesitas (con Tito, solo el letrero).
- **El resultado empieza por la causa** (`why` en `matchEndScreen`): los tiros, la mesa vacía, que ya no alcanzaba, el desempate, las mangas, o la regla del programa si sin ella el resultado cambiaba (rebotes de Rocco, copias del Profesor). La calle dice quién le ganó cuántas a quién, y el Club pone el motivo como primer renglón de su hoja de REPROBADO.
- **Con «el primer tiro no repite»** (ADR 0009): quien voltea al abrir no recibe el «+1» y el letrero pasa al rival. La causa y «¡Último tiro!» hablan de puntos y tiros, nunca de repetir, así que dicen lo mismo en una partida guardada antes de la regla, donde ese tiro sí da su extra.
- **Pruebas:** `test/ayuda.test.js`, `test/cuenta.test.js` y `test/e2e/ayuda.js`. Los e2e que tiran usan `test/e2e/dedo.js`, un dedo con reloj propio: en una máquina lenta la pausa entre eventos se leería como frenar.
- **Golden del dibujo:** cambió solo el tiro de la escena `rocco` (`dibujo.json`): la prueba soltaba bajando, que ya no es un tiro. Tras integrar main (#202) esa escena sigue siendo la única distinta. Si otra rama también lo cambia, se integra y se corre `node test/e2e/dibujo.js --update`.
- **Para el PO:** (1) ya no hay forma de apagar la ayuda antes de aprender, solo tirar bien tres veces; (2) el Club no lleva fichas porque ahí no se cuentan tiros, sino chapas.

## 7. Primer playtesting (histórico, previo a la auditoría)

Se jugaron cinco partidas completas en Chromium móvil emulado, con resoluciones entre 320 × 568 y 430 × 932, utilizando la misma versión publicada en producción.

| Modo | Tazos vulnerables | Resultado | Balance de colección |
|---|---|---|---|
| Mentís | 0 | 3–3 | 0 |
| Mentís | 0 | 3–3 | 0 |
| Devis | 0 | 6–0 | +3 |
| Devis | 3 | 2–4 | −1 |
| Devis | 1 | 3–3 | +2 |

También se ejecutaron 126 simulaciones controladas variando fuerza, posición de impacto y tamaño de torre.

Son pruebas automatizadas con gestos programados. Falta validación subjetiva en dispositivos físicos.

### Hallazgos críticos

**A. El riesgo está mal incentivado.**

Se puede entrar de a devis con tres tazos protegidos y ganar tres tazos sin exponer ninguno.

Actualmente Lola limita su oferta a plásticos normales cuando todos tus ejemplares están protegidos, pero sigue siendo una estrategia demasiado atractiva.

Hay que preservar la protección inicial y diseñar incentivos para asumir riesgos genuinos.

**B. Existe habilidad mecánica, pero falta comunicarla.**

La simulación responde de manera diferente al punto de contacto y a la fuerza.

Sin embargo, el jugador tiene pocas herramientas para comprender por qué un tiro funcionó y otro aparentemente similar falló.

Existe una diferencia entre tener profundidad física y conseguir que el jugador perciba que está aprendiendo.

**C. La colección todavía funciona principalmente como inventario.**

Las ilustraciones son probablemente el activo más fuerte del proyecto.

Actualmente falta desarrollar el deseo de completar familias, descubrir variantes, apreciar duplicados y reconocer piezas especiales.

La colección presenta una cuadrícula de ejemplares con poca jerarquía emocional.

**D. Ganar y perder tienen poca presencia visual.**

La pantalla de resultados muestra texto, marcador y cantidades.

No exhibe suficientemente los tazos concretos que acabas de conseguir o perder. Desaprovecha el momento emocional más importante del juego.

**E. La rival carece de personalidad.**

Lola es funcional, pero todavía se siente como un algoritmo. No hay suficiente identidad, rivalidad, preferencias de apuesta ni estilos de lanzamiento reconocibles.

**F. La interfaz es funcional pero genérica.**

La portada tiene una dirección visual prometedora. El resto de las pantallas depende demasiado de botones rectangulares, cuadrículas y texto.

La selección de apuestas puede saturarse en móviles pequeños. La oferta rival es textual. Los resultados desperdician gran parte de la pantalla.

El suelo y el círculo de gis necesitan una identidad más convincente de banqueta o patio escolar mexicano. (Vale para las retas de barrio; Canal 99 usa escenarios propios, ver §4.1.)

**G. La apertura de sobres tiene potencial desaprovechado.**

Actualmente se revelan tres piezas rápidamente. Falta anticipación, materialidad y un tratamiento especial para descubrimientos memorables.

El acceso ilimitado está habilitado para testing y distorsiona la evaluación del valor de las piezas.

## 8. Prioridades recomendadas (histórico)

Quiero que hagas tu propia evaluación y cuestiones estas prioridades.

### P0 — Diversión y aprendizaje

- Evaluar si lanzar sigue siendo divertido después de varias partidas.
- Mejorar la comprensión del impacto.
- Revisar la consistencia entre intención, trayectoria y resultado.
- Identificar estrategias dominantes.
- Evaluar la duración de los turnos y los tiempos muertos.

### P1 — Riesgo y recompensa

- Equilibrar apuestas protegidas.
- Mostrar físicamente la oferta rival.
- Hacer que importe qué tazo estás intentando ganar.
- Dar presencia emocional a las capturas y pérdidas.
- Diseñar una revancha atractiva.

### P2 — Coleccionismo

- Convertir el inventario en un verdadero álbum coleccionable.
- Organizar las familias y generaciones.
- Comunicar piezas faltantes sin revelar todas las sorpresas.
- Mejorar holográficos y acabados metálicos.
- Dar significado a los duplicados.
- Rediseñar la apertura de sobres.

### P3 — Identidad y experiencia móvil

- Reforzar la estética mexicana noventera.
- Reducir la apariencia de interfaz web convencional.
- Mejorar jerarquías, proporciones y legibilidad.
- Dar personalidad a los rivales y al espacio físico.

### P4 — Rejugabilidad

- Rivales con identidades y estilos propios.
- Diferentes comportamientos de apuesta.
- Decisiones interesantes sobre lanzadores.
- Motivaciones orgánicas para volver a jugar.

## 9. Metodología de desarrollo

Cuando se autorice una implementación:

- Trabajar por fases.
- Crear una rama y PR por fase.
- Apilar los PRs para realizar un único merge a main.
- Agregar pruebas de regresión para cada funcionalidad.
- Hacer playtesting y revisión visual móvil después de cada fase.
- Verificar que cada cambio realmente consiga su objetivo.
- Fusionar únicamente con CI verde. Si `main` está en rojo, eso se arregla primero ([ADR 0011](docs/adr/0011-main-siempre-en-verde.md)).
- Verificar el despliegue de producción.
- Evitar consumir builds innecesarios de Vercel.
- Mantener las decisiones artísticas aprobadas.
- Actualizar este HANDOFF en cada fase: estado, decisiones y pendientes.
- Correr `npm run check:repo` antes de empujar. Si el PR adelgaza un archivo de la línea base, `npm run check:repo -- --update-baseline` y subir `tools/repo-rules.json` en el mismo PR.
- No crear `.md` nuevos: el estado va aquí; una decisión de arquitectura o una regla del repo, en un ADR (`docs/adr/`, ver ADR 0004); una guía estética, en `docs/estetica/`. Un `.md` temporal solo con entrada en `markdown.temporary` (motivo y condición de retiro) y se borra al cumplirse. Una regla verificable se agrega a `tools/repo-rules.json`/`tools/check-repo.js` en el mismo PR que su ADR.
- Módulos nuevos del juego en `src/`, no en la raíz. Ningún archivo de código pasa de 600 líneas (ADR 0003).
- Sin números mágicos (ADR 0007): el tuning va en constantes o tablas con nombre. `npm run lint` lo verifica; si el PR baja la cuenta de un archivo, `npm run lint:prune` y subir `eslint-suppressions.json` en el mismo PR.

## 10. Brief de la primera auditoría (histórico)

Juega varias partidas en producción, tanto de a mentís como de a devis. Abre sobres, cambia de lanzador, arriesga ejemplares, pierde tazos, inspecciona la colección y prueba distintos ángulos y fuerzas.

Después revisa el código.

Quiero una auditoría brutalmente honesta como diseñador de videojuegos, especialista en game feel, UX móvil y sistemas de coleccionismo.

Responde principalmente estas preguntas:

1. ¿Es genuinamente divertido?
2. ¿Qué me haría jugar una partida más?
3. ¿Se siente que mejoro al lanzar?
4. ¿Qué tan satisfactorio es el impacto?
5. ¿Me importa perder un tazo?
6. ¿Me emociona conseguir uno nuevo?
7. ¿Quiero completar la colección?
8. ¿Tiene personalidad propia?
9. ¿Qué deberíamos eliminar, conservar, profundizar o replantear?
10. ¿Cuál sería tu plan de implementación priorizado?

No te limites a validar las críticas anteriores. Busca problemas que todavía no hemos detectado.

Evita caer en un ciclo interminable de refinamiento de físicas mientras descuidamos las demás dimensiones del juego.

Primero entrega tu diagnóstico y propuesta. Espera mi aprobación antes de implementar.


## Hápticos (integrados · fases 1–3)

- Servicio de presentación `src/fx/haptics.js`, catálogo `src/fx/haptic-patterns.js`, driver web/no-op.
- Ajustes persistentes independientes del sonido y movimiento reducido; sin
  dependencia nativa ni cambio a la física. Ver [ADR 0002](docs/adr/0002-haptics.md).
- Combate: agarre, liberación válida, impacto por impulso/material, fallo en piso, una caída secundaria y capturas agrupadas; también en Calentar.
- Canal 99: carga/descarga, escudo, pared, duplicación, cambios de Chicas, rebobinado, patrocinadores y resultados; las señales nacen en efectos confirmados, no en el bucle del motor.
- UI: selección de apuestas y álbum, lenticular con histéresis al arrastrar, sobres/premios. Recompensas y final de partidas no vibran al resolver un tiro pendiente recargado.
- Integrado con la ronda Canal 99 de main (fases 62–65): Dinamita vibra al
  estallar la mecha (primer contacto), no en cada golpe del tiro; Rocco vibra en
  el rebote que cuenta (el mismo que dibuja la marca); Relámpago vibra con el
  turno de regalo (`canal.gift`); Rebobín con el efecto VHS; cada manga de Tito
  que cierra vibra como un resultado (ganada/perdida/empatada). El cierre
  anticipado usa los mismos pulsos de victoria/derrota de la pantalla final.
- Pendiente: calibración en teléfonos reales.
  Safari iOS no expone Vibration API; Capacitor se evaluará por separado.
