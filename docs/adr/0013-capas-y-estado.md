# ADR 0013 · Capas y dueño del estado

Estado: aceptada (2026-12-29)

## Contexto

El ADR 0005 ordenó los modos: qué es de cada uno y por dónde se entra (el registro). Del resto del juego no hay nada escrito, y se nota. Medido en `aaa77f4`:

- `game.js` (1582 líneas) importa 44 módulos y es el archivo que más cambia.
- Había un ciclo: `src/modes/canal99/save.js` ↔ `src/modes/canal99/canal.js`.
- La raíz de `src/` tiene 20 módulos `.js` de responsabilidades mezcladas: reglas, guardado, pantallas, carga y CSS.
- Las pantallas escriben campos del guardado directamente: 18 veces en 7 archivos con el nombre `state`, más las que pasan por un alias (`const c = slot(); c.parked = null`). Para saber quién cambia un campo hay que buscarlo en todo el repo.
- El azar y el reloj ya casi siempre se reciben (`rand = Math.random`), pero nada lo exige.

El mapa de abajo sale de los imports que hay hoy, no de una arquitectura ideal: 475 de los 477 imports entre módulos ya lo cumplen.

## Decisión

### 1. Capas

Cada módulo está en una capa e importa solo de la suya y de las que dice la tabla.

| Capa | Qué es | Hoy | Puede importar de |
|---|---|---|---|
| `juego` | Composición | `game.js` | todas |
| `registro` | La puerta de los modos (ADR 0005 §3.1) | `src/modes/index.js` | modos, interfaz, cuenta, partida, base |
| `modos` | Cada modo: reglas, slot y pantallas propias | `src/modes/<id>/` | interfaz, efectos, cuenta, partida, base |
| `interfaz` | Pantallas, HUD y escenario | `src/ui/`, `src/present/`, `ui.js`, `ui-css.js`, `hud.js`, `hud-css.js`, `ayuda.js`, `aqua-gift.js` | registro, plataforma, dibujo, efectos, cuenta, partida, base |
| `dibujo` | Canvas y WebGL | `src/render/`, `art.js` | plataforma, cuenta (solo lee), partida, base |
| `plataforma` | Carga, instalación e iOS | `src/nativo/`, `activos.js`, `cargador.js`, `install.js` | registro, efectos, cuenta, base |
| `efectos` | Sonido y vibración | `src/fx/` | base |
| `cuenta` | El guardado y sus reglas: álbum, sobres, maestrías, progreso | `src/cuenta/`, `src/progress/`, `save.js`, `pase.js`, `collection.js`, `dungeon.js`, `mastery.js`, `welcome.js` | registro, base |
| `partida` | Motor, física, formatos y reglas de la mesa | `src/match/` | base |
| `base` | Utilidades y datos sin reglas del juego | `rng.js`, `suma.js`, `artkeys.js`, `cuadro.js`, `medidor.js`, `privacidad.js`, `src/fx/haptic-patterns.js` | — |

Lo que se lee en la tabla:

- `partida` y `cuenta` no se conocen. Las une el modo, que liquida el resultado (ADR 0005 §3.5: el motor nunca toca `state.bag`).
- Un modo no importa `dibujo` ni `plataforma`: lo que necesita pintar se lo da un `kit` (ADR 0005 §3.8 y §3.11).
- **El registro es la única flecha hacia arriba.** `cuenta`, `plataforma` e `interfaz` lo leen, y él trae a los modos con sus pantallas. El ADR 0005 lo decidió así y aquí no cambia. Lo que impide que se vuelva un nudo es la regla de cero ciclos: un módulo que usan los modos no puede importar el registro.
- Un módulo nuevo va en la carpeta de su capa. **La raíz de `src/` ya no recibe módulos**: uno que no esté en el mapa falla.

Los ciclos entre módulos están prohibidos sin línea base ni excepción, también con `import()` y dentro de una misma capa.

### 2. Módulos puros

Un módulo puro da lo mismo con las mismas entradas y se prueba en Node sin preparar nada. No toca por su cuenta el DOM, el storage, la red, los temporizadores, el reloj ni el azar: los recibe. Cambiar el objeto que recibe (`s`, `m`) sí se vale; es lo que hacen las operaciones de abajo.

- **Son puros** `partida`, `cuenta`, `base` (menos `cuadro.js`, que reparte trabajo con temporizadores) y todo `src/modes/<id>/` menos sus pantallas. Las pantallas de un modo son `index.js`, `hub.js`, `live.js` y las que nombra `capas.puros.salvo` (siete). Un archivo nuevo de un modo nace puro.
- **Un valor por defecto se permite** (`rand = Math.random`, `now = Date.now()`): el dato se puede pasar y las pruebas lo pasan. Dentro del cuerpo, no.
- **Un módulo puro solo importa módulos puros**, o el registro para leer lo que declaran los modos.
- El azar cosmético (chispas, textura, ruido) vive en `dibujo`, `efectos` y las pantallas, donde no hay regla.

### 3. `game.js` compone

`game.js` crea los servicios, conecta el motor con el dibujo y las pantallas, y pasa a cada quien lo que necesita. No decide reglas (qué vale un tiro, quién gana, qué se entrega), no conoce la forma del guardado y no nombra modos. Una función nueva ahí solo se justifica si une dos capas que no se conocen.

### 4. Dueño del estado

`state` es un objeto normal, uno por sesión. Lo carga `loadSave` y todos lo pueden leer. Cambiarlo tiene dueño:

| Qué | Quién lo cambia |
|---|---|
| Los campos de la cuenta (`bag`, `launcher`, `mastery`, `quiet`, `haptics`, `active`…) | Operaciones con nombre en la capa `cuenta` |
| `state.progress.<id>` | Las reglas de su modo (en Canal 99, `canal.js`; en el Club, `run.js`), no sus pantallas |
| La partida en curso (el objeto `m`) | El motor, las reglas y los modificadores del modo |
| La forma y las migraciones | `save.js` y el `save` de cada modo |

Una operación es una función que recibe el guardado y dice qué pasó, no qué campo cambia: `eligeSonido(s, false)`, no `s.quiet = true`. Es pura, deja el guardado válido y no guarda, no pinta ni suena.

**Cuándo se persiste.** Guarda quien atiende el toque o el evento del motor, con el `save()` que le da `game.js`:

1. Primero la operación completa y luego un solo `save()`, en el mismo turno del hilo: nunca se guarda a medias.
2. Antes de mostrar o animar el resultado. Recargar durante la animación no repite un premio ni pierde un tazo.
3. `save()` es el único que escribe la partida durante el juego. Fuera de él escriben el arranque (`loadSave`: migrar o reparar) y traer una partida (`pase.js`), que recarga después.

El ejemplo es `src/cuenta/preferencias.js`, que usa `src/ui/settings.js`. El expediente del Club ya trabaja casi todo así: `run.begin(s, …)`, `run.commit(s, …)`, `unlock.open(s, …)` y luego `save()`.

### 5. Infracciones de hoy

Quedan en `capas` de `tools/repo-rules.json` con el ratchet del ADR 0003: si suben, el CI falla; si bajan, también, hasta fijar la marca.

| Qué | Dónde | Cuántas |
|---|---|---|
| Import contra el mapa | `src/render/finishes.js` → registro (`canal99.lens`); `src/render/sparks.js` → efectos (`sound`) | 2 |
| Escritura directa en `state` | `src/modes/calle/hub.js` 6, `src/modes/canal99/hub.js` 4, `game.js` 2, `src/ui/album.js` 2, `src/aqua-gift.js` 1, `src/modes/canal99/live.js` 1 | 16 |
| Reloj o azar en un módulo puro | `src/match/camera.js` 2 (`performance.now`), `src/pase.js` 1 (`Math.random`), `src/progress/conditions.js` 1 (`Date.now`) | 4 |
| Ciclos | — | 0 |

Este PR rompió el ciclo de Canal 99 (el nacimiento del slot y sus accesos pasaron a `src/modes/canal99/slot.js`) y bajó las escrituras directas de 18 a 16.

### 6. Plan por fases

Un PR por fila, sin cambio de comportamiento y con las redes del ADR 0005 §5.

| Prioridad | Fase | Qué | Queda listo cuando |
|---|---|---|---|
| 1 | **E1 · Partida en curso** | Operaciones para empezar, retomar y cerrar `state.active`: 7 de las 16 escrituras, y las que más cuestan si se guardan a medias | `state.active =` solo aparece en `cuenta` |
| 1 | **E2 · El resto de `state`** | Lanzador, álbum visto, rival, dúo, práctica, calentamiento y el reloj del sobre. La poda de `albumSeen` sale de `save()` | `baseline.estado` vacía |
| 2 | **G1 · El turno sale de `game.js`** | El ciclo del tiro (`launch`, `fire`, `turnReady`, `settle`, `scored`) a un módulo que recibe motor, vista y servicios | `game.js` baja de 1200 líneas |
| 2 | **G2 · La entrada y el dibujo de la mesa** | Gestos y teclado por un lado; el cuadro por otro | `game.js` cumple el límite de 600 y sale de `size.baseline` |
| 3 | **E3 · Los slots** | Lo que `hub.js`, `live.js` y el expediente cambian por alias (`c.parked`, `c.prize`, `flags`, `run.live`) pasa a operaciones de `canal.js` y `run.js` | Las pantallas de un modo no asignan en su slot |
| 3 | **R1 · La raíz de `src/`** | Mudanza por capa, una carpeta por PR: `base/`, `cuenta/`, `ui/`, `plataforma/`. `aqua-gift.js` se parte antes: `claimGift` a `cuenta` y el botón a `interfaz` | En `capas.mapa` cada capa es una carpeta |
| 4 | **P1 · Flechas y pureza** | `lens` a `base`, el sonido de `sparks.js` como argumento, y el reloj y el azar de `camera.js`, `pase.js` y `conditions.js` | Las tres líneas base vacías |
| 4 | **P2 · Registro en dos** | Separar lo que un modo declara (datos y reglas) de sus pantallas. Solo si aparece un segundo problema real por la flecha hacia arriba; pide enmendar el ADR 0005 | `cuenta` ya no trae pantallas |

E1 va antes que G1: partir `game.js` con escrituras sueltas las reparte en más archivos.

## Consecuencias

- Para saber quién cambia un campo del guardado se lee una carpeta, y cada operación se prueba en Node sin pantalla.
- Un archivo nuevo obliga a decidir su capa. Es una fricción pequeña y buscada.
- Cambiar un campo desde una pantalla cuesta una función más.
- Mover un archivo con infracciones congeladas pide renombrar su clave a mano, como en `size.baseline`.
- `baseline.estado` es una cuenta por archivo: quitar una escritura y agregar otra en el mismo archivo no se ve. La revisión lo cubre mientras llega a cero.

## Cómo pedir una excepción

1. Intenta antes cumplir: recibe el dato como argumento desde quien compone, o mueve el código a su capa.
2. Si no se puede, edita a mano `capas` en `tools/repo-rules.json` en el mismo PR: el destino exacto en `baseline.imports`, la cuenta en `baseline.estado` o `puros.baseline`, o la pantalla nueva de un modo en `puros.salvo`.
3. En la descripción del PR di qué regla se exceptúa, por qué y qué fase la quita. La aprueba el dueño al revisar.
4. Una flecha nueva en `mapa` cambia la regla para todos: enmienda este ADR en el mismo PR.
5. Los ciclos no tienen excepción: siempre se puede sacar lo compartido a un tercer módulo.

## Alternativas descartadas

- **Redux, stores reactivos o eventos por cada cambio.** Hay un solo guardado, un solo hilo y pantallas que se vuelven a pintar completas: no hay nada que sincronizar.
- **Una clase `Cuenta` con el estado privado.** Obligaría a cambiar de una vez cada lectura (`state.bag` se lee en todas partes) y no quita ningún error que no quite la regla de escritura.
- **Congelar `state` con `Object.freeze` o un Proxy en desarrollo.** Vería los alias, pero solo en lo que se ejecute, y las reglas cambian el objeto en su lugar a propósito.
- **Que cada operación guarde sola.** Un toque que hace dos cosas guardaría a medias, y las reglas dejarían de ser puras.
- **Más capas, o puertos y adaptadores.** Diez ya cubren 175 módulos. Partir `base` o `cuenta` no evita ningún import que hoy moleste.
- **Permitir ciclos solo de funciones.** Funcionan hasta que alguien usa el import al cargar el módulo, y el error sale lejos de la causa.
- **`dependency-cruiser` o `eslint-plugin-import`.** Una dependencia más para lo que son unas 200 líneas sobre el lexer que ya existe, y sin el ratchet del repo.
- **La pureza con el lexer.** No distingue un global de una variable con el mismo nombre ni un valor por defecto de una asignación. ESLint sí, porque tiene el árbol y los ámbitos.
- **Mudar la raíz de `src/` y partir `game.js` aquí.** Chocaría con todo lo que está abierto y escondería la regla en un diff de miles de líneas.

## Verificación

- `tools/check-repo.js` (`npm run check:repo`, en CI), regla `capas` en `tools/repo-rules.json`, con el código en `tools/check-capas.js`: todo módulo tiene capa, imports según el mapa, puros que solo importan puros, cero ciclos y escrituras directas en `state`. `--update-baseline` baja `baseline`.
- `npm run lint` (en CI), regla `capas/pureza` en `tools/eslint-pureza.js`, sobre los módulos puros del mismo mapa: cualquier global que no sea del lenguaje, `Math.random`, `Date.now()`, `new Date()` y `Date()`. Una API nueva del navegador entra marcada. `puros.baseline` se baja a mano: la cuenta ESLint, no `check-repo.js`.
- `test/check-capas.test.js` y `test/preferencias.test.js`.

**Lo que una máquina no ve aquí**, y queda para la revisión:

- Escribir el guardado por un alias o por una función (`c.parked = null`, `s().x = 1`). Seguirlo pide tipos; una lista de nombres daría falsos positivos.
- El DOM que llega como argumento (`el.ownerDocument`): recibirlo está permitido.
- Que `game.js` no decida reglas, que `dibujo` solo lea de `cuenta` y que se guarde antes de animar. Lo último lo prueban en parte los e2e que recargan a mitad de una partida.
