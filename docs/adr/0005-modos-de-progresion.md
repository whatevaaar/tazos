# ADR 0005 · Arquitectura de modos de progresión

Estado: aceptada (2026-12-27, con M2)

## Contexto

Tazos tiene hoy dos formas de jugar contra la CPU: **la calle** (de a mentís y de a devis contra Memo, Lola, Toño y Chuy) y **Canal 99**, la campaña: una programación de cinco programas, cada uno con su regla, y un premio al final. La siguiente es **El Club del Último Tazo** (especificación en la rama `feat/club-ultimo-tazo`: `assets/club/CLUB-ARTE-E-INTEGRACION.md` y `assets/club/GUIA-ESTETICA-CLUB.md`). La auditoría de calidad del 26-dic (§5) estimó un segundo modo en L-XL si se hace sobre el código actual. Después de separar motor, encuentros, pantallas y progresión, lo estimó en M.

Este ADR propone la arquitectura que deja al Club como **datos más sus propios módulos**, sin copiar Canal 99 y sin llenar `game.js` de `if (match.club)`. Se diseña con dos casos reales, Canal 99 y el Club, y la calle como tercer consumidor del motor.

### Lo que dice la auditoría, contra `main` de hoy (06aa659)

F0–F4 ya se integraron. Las líneas se movieron y algunas cosas cambiaron:

| Afirmación de la auditoría | Hoy en `main` |
|---|---|
| `game.js` es un god module de 5075 líneas | 5076 (línea base del ADR 0003). Los imports ya están arriba (F2) |
| Motor de partida duplicado entre `game.js` y `campaign.js` | **Sigue igual.** `arena`/`rebuild`/`fire`/`step` en `game.js:1369-1460`, `settle` en `game.js:3655`, el impulso de la Dinamita en `game.js:312-326`. La copia está en `tools/campaign.js:98-320` (`play`) |
| `uncovered` está en tres lugares | `game.js:3939`, `pickTarget` en `game.js:1591` y `tools/campaign.js:80` |
| Canal 99 está cableado por strings | 121 `.canal` y 121 `tv.` en `game.js`; 25 `=== "<show>"` en `canal.js`, 5 en `game.js` y 4 en `campaign.js`. Los patrocinadores se comparan por nombre en `game.js:1655`, `1675`, `1728`, `1737` y `2181` |
| Dos pantallas de fin de partida | `results()` en `game.js:4860` (calle) y `closing()`/`aired()` en `game.js:4582-4740` (Canal) |
| Migraciones repartidas en tres sitios | **Resuelto por F4.** Todo vive en `src/save.js`, que todavía importa `plan` de `canal.js` (`upgradeTito`) |
| mulberry32 copiado | **Resuelto por F2** (`rng.js`) |
| `finishes.js` depende de `canal.js` (`lens`) | Sigue igual |
| Maestrías y logros (`mastery.settleProgress`) se bifurcan con `if (m.canal)` | Sigue igual (`mastery.js:61`). El PR #102 (logros por modo) sigue abierto, pero es anterior a F2 y toca `mobile.js` en la raíz |
| Llaves de arte en enteros; chocan a partir del ID 80 | **Resuelto por M3.** Llaves de texto con un campo por parte en `src/artkeys.js`; la toma B es un campo. `test/artkeys.test.js` fija el contrato |

### Restricciones

- **ADR 0003.** El código nuevo va en `src/`, con un límite de 600 líneas por archivo. `game.js` e `index.html` no pueden crecer, así que lo nuevo de un modo **no cabe** en ellos. Los únicos `.md` permitidos son README, HANDOFF, ADR y la guía de Canal 99, así que **`assets/club/*.md` no puede entrar a `main` tal cual** (ver §6).
- **Determinismo.** El golden de campaña (`test/golden.test.js`) y la recarga a mitad de tiro (`test/e2e/caracterizacion.js`) dependen de que el orden de los pasos físicos y de las extracciones del azar sembrado no cambie.
- **Guardado (F4).** Nunca se pierde un guardado: hay respaldo antes de cualquier cambio, una versión del futuro no se pisa y cada migración es un paso por versión.
- **Peso del build.** Todo el arte va embebido como `dataurl`. Hoy `dist/index.html` pesa 11 602 536 bytes y el tope es 14 680 064. El arte del Club en su rama son 29 archivos y 2 488 888 bytes; en base64 crecen a ~3.3 MB, así que **el Club embebido rompe el tope** (~14.9 MB). El Club necesita la carga diferida de UX-1.
- **Trabajo en curso.** UX-1 (carga inicial: build, cargador, service worker y assets diferidos) y UX-3 (arreglos rápidos de UI en `game.js` e `index.html`) van en paralelo. Después viene UX-2 (un HUD unificado para la calle y Canal 99).

## Decisión

### 1. Principio: la regla de los dos casos

Solo se generaliza lo que **Canal 99 y el Club necesitan de verdad**, y lo que la calle ya comparte con ellos (el motor de partida). Lo que hoy tiene un solo usuario se queda en el módulo de su modo. Se mueve a un lugar compartido cuando aparece el segundo usuario, no antes.

### 2. Necesidades lado a lado

| Pieza | Calle (de a mentís / de a devis) | Canal 99 | Club del Último Tazo | Qué se comparte |
|---|---|---|---|---|
| **Estado de la "run"** | No hay: cada partida es suelta (`state.active`) | Programación (`state.canal.tour`: semilla, `eps`, `at`, revancha por programa `again`, comercial `ad`, corte visto `seen`). Un programa a medias va en `canal.parked` | Intento: semilla, prueba en curso y **colección temporal**, que empieza con un tazo. Cero termina el intento. Reintentar abre un intento nuevo | `RunDefinition` (§3.6) para Canal 99 y el Club. La calle no tiene run |
| **Encuentro: rival** | Perfil en `rivals.js`: estilo y `lines` | `shows.<ep>`: `host`, `team`, `hosts`, `style`, `lines` y `quote` | Examinador: alias, estilo y líneas. Quizá dos aspirantes antes (sin decidir) | `Opponent`, un solo esquema (§3.2) |
| **Encuentro: reglas** | La base, más `DRY`/`regroup`/`stranded` | Una regla por programa (escudos, torres, Chicas, rebote, copias, carga) y las mangas de Tito | Una regla propia por examinador (sin cerrar) | `Modifier` con hooks (§3.4) |
| **Encuentro: presupuesto de tiros** | Ninguno: se juega hasta vaciar la mesa | 6 turnos por lado y racha de 3 (`SIDE`/`RUN`); Tito, 3 mangas de 3 tiros | Sin cerrar | `format`: `street`, `budget` o `mangas` (§3.3). El Club elige uno por configuración |
| **Encuentro: modificadores externos** | Ninguno | Comerciales (cinco marcas, un solo lugar por programación) | "Poderes" (sin cerrar) | El run inyecta modificadores (`extraMods`). No hay tienda genérica |
| **Encuentro: apuesta** | Eliges 3 del álbum; el rival iguala (`collection.offer`); `finish` mueve el álbum si es de a devis | Pila prestada (`play: true`): el álbum no cambia | **Toda la colección temporal**, siempre. El rival apuesta lo que se decida. El álbum no se toca nunca | `encounter.stake` (§3.2). El motor solo sabe de quién es cada pieza, y el modo liquida |
| **Presentación: intro** | Lista de rivales en `prepare()` | Cortinilla (`bumper`, `cortinillas.js`, `section.c-<ep>`) | Ficha en el expediente y una cortinilla propia | `introScreen` (§3.8) más `Theme` (§3.7) |
| **Presentación: mesa** | Concreto genérico | Escenario por programa (`stage(ep)`, `assets/canal99/escenarios`) | `floors/{id}`, `bordes/{id}` y la mesa de admisión | `theme.floor` y `theme.border` |
| **Presentación: motivo reactivo** | No hay | Parcial: el marco de tele `#tv` y el show de Tito | Obligatorio: reacciona al cambio de turno y nunca simula un impacto | `theme.motif`, que escucha eventos del motor |
| **Presentación: firma sonora y háptica** | Genérica | `sting` y `feel` por programa (fase 70) | Una por examinador | `theme.sting` y `theme.feel` (ADR 0002) |
| **Pantalla: hub** | Elegir rival y apuesta | Guía de TV (`tvGuide`, `schedule`) | Expediente: portada, pestañas, ficha activa, rivales cubiertos y credencial | **Propia de cada modo**: no se abstrae |
| **Pantalla: fin de partida** | `results()` | `aired()` y `closing()` | Resultado de la prueba (posiblemente la misma hoja del expediente) | `matchEndScreen` (§3.8) |
| **Pantalla: resultado de run** | No hay | «¡Ganaste el sábado!» o «Se cortó la señal» | Hoja con REPROBADO o APROBADO, Reintentar y Salir | `runSheet` |
| **Pantalla: premio** | El tazo ganado en resultados | Bolsa, lenticular, despedida y apagón (`prize`, `unwrap`, `farewell`, `tubeOff`) | Iniciación, credencial y tazo Eclipse | `rewardReveal`. El contenedor (bolsa o credencial) es del modo |
| **Desbloqueos** | Maestrías y logros (`mastery.js`) | Recuerdo con los 8 (`memento`); logros de programa, programación y "sin revancha" | Invitación: la primera de tres condiciones, entregada después de un resultado | Bus de progreso, `Condition` y buzón (§3.9) |
| **Recompensas** | Capturas (`finish`) y sobres extra | Lenticular (`award`, en una sola escritura) y recuerdo (ID 56) | Membresía permanente y tazo con acabado especial | `Grant` idempotente (§3.6) |
| **Persistencia** | `state.active`, `rivals`, `mastery` | `state.canal`, `state.active.canal` y `canal.parked` | Membresía, intentos, run en curso y estado de la carta | `state.progress[modeId]` con versión propia (§3.10) |
| **Tutorial** | `COACH` y Calentar | `schooled()` lee `state.canal` y `state.warmed` | Sin decidir (¿cómo se explica "apuestas todo"?) | `mode.tutorial(p)`, un predicado del modo |
| **Assets** | Núcleo embebido | Embebidos (~11 MB en `assets/canal99`, ya comprimidos en WebP) | Grupo diferido (no cabe embebido) | `mode.assets`, un grupo del cargador de UX-1 (§3.11) |

### 3. Contratos

Son JavaScript plano: objetos de datos y funciones puras, sin clases, framework ni tipos obligatorios. Los ejemplos usan nombres reales; los valores del Club son de relleno hasta que el PO cierre §6. Cada contrato tiene una prueba que lo valida (ver Verificación).

#### 3.1 Modo y registro

```js
// src/modes/index.js: el único archivo fuera de src/modes/<id>/ que conoce
// los modos. La lista es estática; no hay descubrimiento dinámico.
import calle from "./calle/index.js";
import canal99 from "./canal99/index.js";
import club from "./club/index.js";
export const modes = { calle, canal99, club };

// src/modes/club/index.js
export default {
  id: "club",
  title: "El Club del Último Tazo",
  unlock: invitation, // Condition (§3.9); null = siempre disponible
  run: clubRun, // RunDefinition (§3.6); null en la calle
  encounters, // { [id]: Encounter }
  modifiers, // { [id]: Modifier }: los propios del modo
  themes, // { [id]: Theme }
  save: { version: 1, init, steps }, // §3.10
  assets: "club", // grupo del cargador (UX-1); null = embebido
  hub, // (ctx) => void: pantalla propia (guía o expediente)
  tutorial: (p) => false, // ¿enseña el tiro sobre la mesa?
};
```

El resto del juego entra a un modo solo por `modes[id]`: el inicio, el cargador, el guardado, el bus y la partida. Ningún módulo de fuera escribe un id de modo ni de encuentro (lo hace cumplir el checker, ver Verificación).

#### 3.2 Encounter (dato)

```js
// src/modes/canal99/encounters.js: lo que hoy son shows.<ep> y episode()
pancho: {
  id: "pancho",
  opponent: {
    name: "Pancho", team: null, hosts: null,
    launcher: { id: 48, k: 0 },
    style: { aim: 1.25, power: [0.94, 1], tilt: [0.35, 0.95], spread: 0.5 },
    lines: { start: [...], throw: [...], capture: [...], miss: [...], yours: [...], win: [...], lose: [...] },
  },
  table: { pile: { from: "borrowed", n: 9 }, layout: "tower" }, // pile(seed, 9), play: true
  stake: null, // prestados: nadie gana ni pierde tazos
  format: { kind: "budget", side: 6, run: 3, tiebreak: "duel", early: true },
  first: "toss", // "toss" | "player" | "rival"
  modifiers: [], // Mandíbula: [{ id: "shields", n: 3 }]; Mugre: [{ id: "towers" }]…
  theme: "pancho",
},

// src/modes/club/encounters.js (relleno hasta que el PO cierre §6)
coleccionista: {
  id: "coleccionista",
  opponent: { name: "El Coleccionista", launcher: { id: 57, k: 0 }, style: {...}, lines: {...} },
  table: { pile: { from: "stake" }, layout: "tower" },
  stake: { player: "all", rival: { count: "match", from: "examiner" } },
  format: { kind: "budget", side: 6, run: 3, tiebreak: "duel", early: true, leftover: "owner" },
  first: "toss",
  modifiers: [{ id: "lupa" }],
  theme: "coleccionista",
},
```

- Un `Opponent` reemplaza los dos esquemas que hay hoy (`rivals.lola.aim` frente a `shows.x.style.aim`). Las líneas tienen la misma forma en los tres modos. `say()` es uno solo, y lo que es propio de un encuentro (Tito comenta tu lado, cada chica tiene sus líneas) lo da un modificador con `lines(m, event)`.
- `table.pile.from: "stake"` arma la mesa con la apuesta de los dos lados, como `round()` en la calle. `"borrowed"` es la pila sembrada de Canal 99.
- `stake` solo describe la apuesta. Quien elige las piezas y liquida el resultado es el modo: `collection.finish` en la calle y `run.commit` en el Club.
- `format.leftover` dice de quién son las piezas que siguen en la mesa al acabarse los tiros. Hoy no existe porque en Canal 99 nada es de nadie y en la calle la mesa se vacía. Para el Club es una decisión del PO (§6, A1).

#### 3.3 Format: el presupuesto y el cierre

`src/match/format.js` tiene **tres** formatos, los que existen: `street` (`take`, `DRY`, `regroup` y `stranded` de `rules.js`), `budget` (`SIDE`, `RUN`, `spent`, `turnOf`, `pass`, `settled`, `reach`, `tie` y `decide` de `canal.js`) y `mangas` (Tito). Cada uno tiene la misma interfaz:

```js
{
  init(m, f),                    // contadores en m.fmt
  after(m, who, n, ctx),         // → "go" | "refill" | "end" (hoy: el final de resolve())
  throws(m, side),               // tiros que le quedan (cierre anticipado y avisos)
  reach(m, side, mods),          // lo más que puede sumar; los modificadores aportan (copias, ×2)
  tally(m),                      // { score, tb, mangas } para resultados
  hud(m),                        // { turn: "TIRO 3/6 · EXTRA 1/2", score, chips }: lo consume UX-2
}
```

Para el Club no hay un formato nuevo mientras el PO no lo pida: se elige uno de los tres y se ajustan sus números.

#### 3.4 Modifier: reglas con hooks

```js
// src/modes/canal99/mods/shields.js (Capitán Mandíbula, hoy struck/spare)
export const shields = {
  id: "shields",
  init: (m, opts, rng) => ({ hit: false, broke: null }), // m.mods.shields, serializable
  setup: (table, opts, rng) => {/* marca opts.n tazos con shield (hoy dress) */},
  onContact: (st, m, ev) => {/* ev = { kind: "strike", piece } → rompe el escudo */},
  onSettle: (st, m, ids, who) => ({ ids, back }), // el escudo roto no cuenta
  emits: ["shield-break"],
};
```

Hooks permitidos. Todos son opcionales; el test de contrato rechaza cualquier otro nombre:

| Hook | Firma | Lo usan hoy |
|---|---|---|
| `init` | `(m, opts, rng) → state` | Todos los que guardan estado |
| `setup` | `(table, opts, rng) → void` | Escudos, torres de Mugre, la primera diana del Profesor |
| `world` | `(st, m) → { gravity?, walls? }` | Gravedad de Itzel, paredes de Rocco |
| `onTurn` | `(st, m, who) → void` | `keep` de Vicky, `tape` de Rebobín |
| `onThrow` | `(st, m, params) → params` | Rayos X (sin temblor), Dinamita (`blast`), carga de Gallo (`arm`) |
| `onStep` | `(st, m, world, shot) → void` | Imán de Nina, rebote de Rocco (`bank`) |
| `onContact` | `(st, m, ev) → void` | Escudo (`strike`), Dinamita y Gallo (`hit`) |
| `onSettle` | `(st, m, ids, who) → { ids, back }` | Escudo, Pegatodo |
| `onResolve` | `(st, m, who, n, ctx) → void \| "rewind"` | Copias del Profesor, bono de Rocco, turnos de Mugre, Rebobín, Vicky, Relámpago |
| `reach` | `(st, m, side) → { add, mult }` | Copias pendientes, el ×2 de Rocco |
| `holdsOpen` | `(st, m) → bool` | Vicky (mientras manda, el programa no cierra) |
| `actions` | `{ [name]: { label, block(st, m) → string\|null, apply(st, m) } }` | Cargar (Gallo) y usar un comercial |
| `cpu` | `(st, m, coords, rng) → coords` | Mugre y Pelusa apuntan a su torre; Gallo decide si carga |
| `lines` | `(st, m, event, rng) → string\|null` | Las Chicas, los comentarios de Tito |
| `hud` | `(st, m) → { text, tone } \| null` | La etiqueta de regla |
| `emits` | `string[]` | Lo que la presentación puede escuchar (`bank`, `glue`, `blast`…) |

Reglas del contrato:

- Los hooks corren **en el orden de `encounter.modifiers`**, y después los `extraMods` del run. Ese orden reproduce el de hoy: en `settle`, primero el escudo y luego Pegatodo.
- Solo leen y escriben `m` y su propio `st`. El azar sale de `rng`, un `stream(m.box)`; no usan `Date`, `Math.random`, DOM ni sonido. Para mostrar algo emiten un evento.
- Un modificador vive en `src/modes/<id>/mods/`. Pasa a `src/match/mods/` solo cuando un segundo modo lo usa.

#### 3.5 MatchEngine headless

```js
// src/match/engine.js: sin DOM ni three.js; Rapier sí (lab de physics.js)
export function createMatch(encounter, { seed, stake, extraMods = [] }) // → m, guardable
export function open(m, { encounter, mods, physics = lab, on = () => {} }) // → engine
engine = {
  m, world,            // estado guardable y mundo de Rapier (pieces, sides, w)
  ready(),             // hoy turnReady: posiciones, onTurn; → { who, actions, hud }
  cpu(coords),         // tiro del rival: cpu(style) con m.box, más los hooks cpu
  fire(params),        // { x, z, p, angle, tilt, yaw, kind }: onThrow; m.pending antes de tirar
  step(),              // un paso de 1/240: advance, onStep; true en reposo (orden de hoy)
  settle(),            // volteos → onSettle → take → onResolve → format.after
                       //   → { who, ids, n, next: "go" | "refill" | "end" }
  refill(),            // pila nueva idéntica (dress), mundo reconstruido
  act(name),           // una acción de modificador (cargar, usar comercial)
  result(),            // { winner, score, tb, mangas, early, hands: { kept, gained, lost } }
};
// Eventos (on): "turn", "throw", "contact", "capture", "miss", "refill",
// "round-end", "early", "end", más los `emits` de cada modificador.
// Sin render: runToRest(engine, params) = fire + while (!step()) + settle.
```

- `game.js` lo usa con render. El bucle rAF, el hitstop (`freeze`, `slow`) y la cámara siguen en `game.js`: el motor no conoce el tiempo de pared. `tools/campaign.js` y `tools/balance.js` lo usan sin render. **Hay una sola implementación**, y el gate de balance deja de validar una copia.
- El replay no cambia: `m.pending` se guarda antes de `fire` y `replay()` vuelve a simular desde `m.positions`.
- El motor decide quién es dueño de cada pieza (`hands`), pero **nunca toca `state.bag`**.

#### 3.6 RunDefinition: la progresión declarativa

```js
// src/modes/club/run.js
export const clubRun = {
  start(p, { seed, now }),         // → run. Canal: tune(); Club: el pool inicial (config.start)
  nodes(run),                      // → [{ id, state: "done" | "now" | "next" | "hidden" }] para el hub
  encounter(run, ctx),             // → { encounter, stake, extraMods }
                                   //   Club: stake = run.pool entero. Canal: episode más el comercial activo
  between(run),                    // → Interlude | null. Canal: corte comercial (due/offer). Club: config
  commit(p, run, result, ctx),     // → "next" | "retry" | "fail" | "complete" (guardado antes de mostrar)
  rewards(p, run, ctx),            // → Grant[], solo en "complete"
  view(p, run, outcome),           // → vista de runSheet (§3.8)
};
// Grant: { kind: "tazo", id, k, finish?, how, key } | { kind: "flag", key }
// grant(s, g) (src/progress/grant.js) lo aplica una sola vez por `key`:
// recargar no lo repite.
```

- **Canal 99 se migra delegando.** `commit` llama a `tv.lose`, `tv.advance` y `tv.award` como hoy, y `rewards` devuelve lo que ya escribió `award`, que sigue siendo una sola escritura. El spike (abajo) comprobó que el adaptador deja un estado idéntico en 300 programaciones.
- **El Club.** `run.pool` es la colección temporal: `{ id, k, holo?, play: true, tid }`. `play: true` ya significa "sin dueño": `collection.finish` y el álbum la ignoran, y nunca tiene `uid`. `commit` reemplaza el pool por `hands.kept` más `hands.gained`. Si el pool queda vacío, termina en `"fail"` (REPROBADO); si pasa la última prueba, en `"complete"`. La liquidación es solo del run: **el Club no llama nunca a `collection.finish`**.
- `grant` es el único camino nuevo para escribir en `state.bag`. Hoy también escriben ahí `collection.finish` y `pack` (la calle y los sobres), `award` y `memento` (Canal 99) y las ediciones de `mastery`.

#### 3.7 Theme: la presentación de cada rival

Generaliza `cortinillas.js` (`look`, `feel`, `entrada`, `corte`, `sting`), que la auditoría ya señalaba como el modelo:

```js
// src/modes/club/themes.js
coleccionista: {
  css: "c-coleccionista",                    // clase; el CSS vive en el CSS del modo (F10)
  palette: { ink: "#191722", accent: "#B4E000" },
  portrait: "club/fichas/coleccionista", floor: "club/floors/coleccionista",
  border: "club/bordes/coleccionista", mark: "club/marcas/coleccionista",
  intro: { look: "expediente", entrada: 800 }, // ENTRADA es el techo (cortinillas.js)
  cut: { kind: "lupa", ms: 450 },            // corte a la mesa; no recibe toques
  motif: { asset: "club/marcas/coleccionista", on: { turn: "barrido", "round-end": "pulso" } },
  sting: [/* notas, como cortinillas.temas */], feel: "reveal", // ADR 0002: patrón existente o uno nuevo
  outro: { win: "sello", lose: null },       // remate visual al resolver la prueba
}
```

- `src/present/stage.js` aplica el tema: la clase, el piso, los bordes y las variables de color. También conecta `motif.on` con los eventos del motor. `motif.on` solo acepta `turn`, `round-end`, `early` y `end`, nunca `contact` ni `capture`: la guía del Club prohíbe que el motivo simule un impacto o tape la trayectoria. El test de contrato lo comprueba.
- Las rutas de assets son llaves del grupo del modo (§3.11), no imports: el tema es dato y se puede probar en Node.
- Canal 99 conserva sus temas tal cual, ahora con la forma `Theme`. Sus pisos (`stage(ep)`) pasan a `theme.floor`.

#### 3.8 Pantallas parametrizables

```js
// src/ui/screens.js: reciben una vista y no leen state ni match
introScreen({ theme, kicker, title, portrait, quote, rule, how, stake, cta })
matchEndScreen({ title, note, score: { mine, theirs, label }, tiebreak, haul: [{ label, items, tone }],
                 star, lines, actions })   // fusiona results() con aired()/closing()
runSheet({ theme, folio, title, stamp: "REPROBADO" | "APROBADO" | null, rows: [[k, v]], actions })
rewardReveal({ items: [{ tazo, finish, note }], container: "bolsa" | "credencial", actions })
```

- Cada modo arma sus vistas en `src/modes/<id>/view.js`, con funciones puras que se prueban en Node. El shell solo pinta.
- El **hub** (la guía de TV o el expediente) y **la carta de invitación** (el gesto del lacre) son de cada modo. No hay un "hub genérico".
- El esqueleto común sigue siendo el `screen(title, body, actions)` de hoy, más la animación de revelado que ya comparten el sobre y el premio.

#### 3.9 Bus de progreso, condiciones y buzón

```js
// src/progress/bus.js: síncrono, determinista, sin DOM
emit(s, event)    // lo llaman el motor (al guardar el fin de partida) y run.commit
on(type, fn)      // al arrancar se suscriben maestrías, logros y las condiciones de cada modo
// Solo los eventos que tienen consumidor hoy:
// "match:end"    { mode, encounter, won, real, score, skill }  → maestrías, "rondas ganadas"
// "run:complete" { mode, run }                                 → logros, invitación del Club
// "run:fail"     { mode, run }                                 → estadística
// "tazo:added"   { id, how, first }                            → "10 tazos nuevos", logros

// src/modes/club/unlock.js
export const invitation = {
  id: "club:invite",
  any: [
    { stat: "runs.canal99", gte: 1 },
    { stat: "matches.won", gte: 10 },
    { stat: "designs.new", gte: 10 },
  ],
  deliver: "after-result", // nunca en medio de un tiro ni encima de un premio
};
```

- `s.stats` son contadores por evento. Los escribe el bus, no los modos. `mastery.settleProgress` pasa a ser un suscriptor de `match:end` y `run:complete`, y su rama `if (m.canal)` se va.
- Una condición que se cumple encola **una sola vez** en `s.inbox`: `[{ id, state: "pending" | "delivered" | "opened", at }]`. Si se cumplen tres en el mismo resultado, sale una sola carta. El shell vacía el buzón en un **punto seguro**: al volver al hub o al inicio después de los resultados y el premio. La carta se guarda como `delivered` antes de animarse y como `opened` antes de pasar al expediente. Reintentar no la repite.
- El recuerdo de Canal 99 (`memento`) es un suscriptor de `run:complete`, y la invitación del Club otro: son los dos casos reales.

#### 3.10 Guardado por modo

```js
state = {
  version: 4, bag, rivals, mastery, coach, haptics, albumSeen, …,
  stats: { "matches.won": 0, "designs.new": 0, … },
  inbox: [],
  progress: {
    canal99: { v: 1, tours, wins, found, tour, prize, parked, memento, flags: { told, … } },
    club: { v: 1, member: null, attempts: 0, run: null, last: null },
  },
  active: { mode: "canal99", enc: "pancho", seed, box, real, table, won, turn, first,
            fmt: { … }, mods: { shields: { … } }, positions, pending } | null,
}
```

- **`src/save.js`.** `state.canal` pasa a `state.progress.canal99`, y la partida en curso (`active.canal` y `canal.parked`) a `{ mode, enc, fmt, mods }`. Esto es el destino: puede hacerse en un paso (3→4) o en dos (3→4 en M8f para la partida, 4→5 en M11 para el progreso), según cómo se integren esas fases. El respaldo previo y el resto de la política de F4 no cambian.
- **Versión por modo.** `mode.save = { version, init, steps }`. Después de la migración global, `normalize()` recorre el registro. Si un slot no existe, se crea con `init()`. Si es viejo, corre `steps[v]` hasta `version`. **Si es del futuro, no se pisa**: el modo se muestra como "recarga para actualizar" y el resto del juego sigue. Un slot de un modo que el código ya no conoce se conserva intacto. Así un modo migra su propio estado sin subir la versión global, y `src/save.js` deja de importar `canal.js` (`upgradeTito` pasa a `steps` de `canal99`).
- **Los contadores para la invitación** (`stats`) se inicializan en el paso de guardado que introduce `progress`. Partir de cero o del historial verificable (`mastery.stats.wins`, `canal.tours`, los diseños del álbum) es una decisión del PO (§6, A7). No se infieren rondas ganadas de partidas empezadas.

#### 3.11 Assets por modo y carga diferida (UX-1)

- `mode.assets` nombra un **grupo** del cargador de UX-1: `"club"` es `assets/club/**`, servido como archivos o como un chunk aparte, fuera del HTML. UX-1 tendría que exponer dos funciones: `ensure(group) → Promise` y `ready(group) → bool`.
- Al entrar a un modo, primero se llama `await ensure(mode.assets)`, con una espera propia del modo (para el Club, un papel en blanco y no una pantalla de carga genérica).
- El service worker **precachea el grupo en segundo plano** después de la primera carga, así que el Club funciona sin red después de la primera visita. La carta solo se entrega con `ready("club")`: sin red y sin caché, la carta espera, porque abrirla y no poder entrar sería peor.
- Canal 99 sigue embebido mientras no haga falta moverlo. Convertirlo en grupo es una decisión de peso, no de esta arquitectura.

#### 3.12 Dónde vive cada cosa

```
src/
  save.js                       (F4)
  match/   engine.js  format.js  rules.js  ai.js (cpu, scatter)  physics.js …
  progress/ bus.js  grant.js  conditions.js
  present/  stage.js            (tema, motivo, firma)
  ui/       screens.js
  modes/
    index.js                    registro: el único que nombra modos
    calle/    index.js  rivals.js  view.js
    canal99/  index.js  encounters.js  mods/  run.js  themes.js  view.js  hub.js  save.js
    club/     index.js  config.js  encounters.js  mods/  run.js  themes.js  view.js
              hub.js (expediente)  carta.js  unlock.js  save.js
```

`game.js` queda como shell: render, entrada y pantallas genéricas. Partirlo del todo es F7 y no es requisito del Club.

### 4. Qué NO se abstrae

- **No hay DSL de reglas ni scripting.** Un modificador es código JS con hooks fijos. Los encuentros solo lo referencian por id.
- **No hay un formato genérico de partida.** Hay tres (`street`, `budget`, `mangas`). Uno nuevo entra solo cuando el diseño lo pida y con su golden.
- **No hay hub genérico.** La guía de TV y el expediente se parecen solo en "una lista de nodos": cada uno es su propio módulo y lee `run.nodes()`.
- **No hay economía genérica.** Ni monedas, ni tiendas, ni inventario de poderes. Los comerciales de Canal 99 son modificadores que el run inyecta más un interludio propio de Canal. Si el Club tiene poderes, siguen el mismo camino en su módulo.
- **La calle no es un `RunDefinition`.** Usa el motor, el `Opponent`, el formato `street` y `matchEndScreen`, pero no hay una run que modelar.
- **El jefe por mangas no se generaliza más allá de Tito.** `mangas` es un formato con un único usuario. Si el Club no tiene un jefe por mangas, se queda así.
- **No hay framework de UI, estado reactivo ni plantillas.** Las vistas son objetos y el shell pinta con funciones.
- **No hay plugins ni carga dinámica de modos.** El registro es estático.
- **Los efectos de cada modificador no se generalizan** (estela de mecha, chicle, cinta VHS). Cada uno vive con su modificador y escucha sus propios eventos.
- **No hay un gesto genérico de apertura.** La carta del Club y el sobre comparten la sensación, no el código: si al implementar la carta aparece una primitiva común (arrastre con umbral y retorno), se extrae entonces.
- **Una sola excepción, el acabado de dos tomas.** Lenticular (Canal 99) y Eclipse (Club) son dos casos reales de "imagen A/B con fracción". Se comparte la toma B en la llave de arte (F5) y el render por fracción. El control es de cada acabado: la inclinación en el lenticular, el arrastre o barrido en Eclipse.

### 5. Plan por fases

Cada PR es pequeño, no cambia el comportamiento (salvo donde se dice) y tiene su red de seguridad:

- **Golden:** `test/golden.test.js` da idéntico.
- **Campaña:** `npm run balance:quick` da los mismos números y, en las fases del motor, `npm run campaign` con la muestra completa también.
- **E2E:** `test/e2e/caracterizacion.js` (guardados históricos y recarga a mitad de tiro) y `test/e2e/mobile.js`.
- **Guardados:** `test/saves.test.js` con los fixtures.
- **Ratchet:** `npm run check:repo`, donde `game.js` solo puede bajar, ahora también en ids de modo.

| Fase | Contenido | Tamaño | Riesgo | Depende de | Red de seguridad | Paralelo y choques |
|---|---|---|---|---|---|---|
| **M0** | Este ADR | S | — | — | `check:repo` | — |
| **M1 · Mudanza a `src/`** | `git mv` de los módulos puros: `rules`, `physics`, `flight`, `gesture` y `camera` a `src/match/`; `canal.js` y `cortinillas.js` a `src/modes/canal99/`; `rivals.js` a `src/modes/calle/`; `collection`, `mastery` y `rng` a `src/`; `discs`, `finishes`, `materials`, `masks` (más la ruta en `tools/masks.py`), `pack` y `compare` a `src/render/`; `effects`, `haptic*` y `clips.json` a `src/fx/`. Se quedan `game.js`, `index.html`, `art.js`, `editions.webp`, `install.js` y `sw.js` (los toca UX-1 o fijan el scope). `root.exceptions` y las claves de `size.baseline` se renombran a mano | M | Bajo | — | `Tazos.html` sin minificar igual módulo a módulo (salvo las rutas), golden, `balance:quick`, `masks` byte a byte, `check:repo` | **Paralelo con UX-1 y UX-3.** Con UX-3 choca en el bloque de imports de `game.js` (un rebase trivial). Con UX-1, solo si toca estos módulos: acordar antes que `art.js` y `build.js` no se mueven aquí. Conviene entrar pronto: cada semana de espera agrega imports que rebasear |
| **M2 · Checker de modos** | Regla `modes` en `tools/repo-rules.json` y `tools/check-repo.js` (ver Verificación), con la línea base de tokens de `game.js` y `index.html`. Este ADR pasa a `aceptada` | S | Muy bajo | M1 | `test/check-repo.test.js` | Paralelo con todo |
| **M3 · F5: llaves de arte** | `artKey`/`parseArtKey` con aserción de rango; la toma B (lenticular y Eclipse) como campo, no `+10000` | S | Bajo-medio | M1 | `test/artkeys.test.js`, e2e, revisión de acabados (`#acabados`) | Choque pequeño con UX-3 (`game.js:91-97`) y con UX-1 si toca `discs.js` |
| **M4 · F3a: motor headless para las herramientas** | `src/match/engine.js` (mundo, `fire`, `step`, `settle` físico, `uncovered`, Dinamita, imán, rebote), consumido **solo por `tools/campaign.js`** | M | Medio | M1 | **Golden idéntico** (el hash de estado incluido), `balance:quick` y `npm run campaign` idénticos | **Paralelo con UX-1, UX-2 y UX-3**: no toca `game.js` |
| **M5 · F3b: `game.js` sobre el motor** | `game.js` reemplaza `arena`, `rebuild`, `fire`, `step`, la física de `settle` y `uncovered` por el motor; el render sigue igual. `game.js` baja unas 200 líneas | M-L | Medio | M4, **después de UX-3** | Golden, e2e de caracterización (recarga a mitad de tiro), `mobile.js`, `balance:quick`, `check:repo -- --update-baseline` | **Choca con UX-3** (zona de `launch`, `step` y `settle`): entrar después. Con UX-2, conviene antes |
| **M6 · Bus de progreso** | `src/progress/bus.js`, `stats`, `inbox` (vacío) y `grant`. `settleProgress` pasa a suscriptor y se va su `if (m.canal)` | S-M | Bajo-medio | M5 | `test/mastery.test.js`, guardados, e2e de logros | Decidir antes si el PR #102 se cierra o se rehace sobre esta fase (es anterior a F2) |
| **M7 · Encounter y Format** | `encounters.js` de Canal 99 (de `shows` y `episode`), `src/match/format.js` (`street`, `budget`, `mangas`), `Opponent` único para `rivals` y `shows`, `format.hud(m)`. El estado guardado **no cambia de forma** | M | Medio | M5 | Golden idéntico (con el hash de estado), guardados, `balance:quick` | **UX-2 debería apoyarse en `format.hud(m)`.** Si UX-2 entra antes, que exponga una función de vista del HUD que M7 vuelva a apuntar |
| **M8a–e · F6: modificadores** | Registro e infraestructura. a: escudos y Pegatodo; b: rebote de Rocco, gravedad e imán, Vicky; c: copias del Profesor, carga de Gallo, torres de Mugre; d: Dinamita, Rayos X, Relámpago y Rebobín como `extraMods`; e: Tito (`mangas` y `plan`). **Cada modificador escribe por ahora en `m.canal`**, en los mismos campos | 5 × M | Medio-alto | M7 | **Golden por programa idéntico en cada PR**, `npm run campaign` igual, el ratchet de tokens baja | Choques medianos con UX-2 (las etiquetas de regla) y con UX-3 si toca el HUD de Canal. Un PR a la vez |
| **M8f · Estado del motor** | `m.canal.*` pasa a `m.fmt` y `m.mods[id]`; paso de guardado 3→4 para `active` y `parked` | M | Medio | M8a–e | Golden: **resultados idénticos** (ganador, tiros, volteos, mangas) y hash de estado regenerado a propósito, con el diff en el PR. Fixtures de guardados con un programa a medias de cada show | Ninguno |
| **M9 · Presentación** | `cortinillas.js` pasa a `themes.js` con la forma `Theme`; `src/present/stage.js` con motivo y firma por eventos | S-M | Bajo | M7 | `test/cortinillas.test.js`, e2e de cortinilla, capturas a 320×568 y 390×844 | Choca con UX-3 en `index.html` (CSS). Coordinar con F10 si se parte el CSS |
| **M10 · Pantallas (parte de F7)** | `src/ui/screens.js`; `results()` y `aired()` en `matchEndScreen`; `runSheet` y `rewardReveal`; vistas puras por modo | L (2-3 PRs) | Medio | M7 | E2E de resultados de calle y de Canal, capturas comparadas, `check:repo` (`game.js` baja) | **Choca con UX-2 y UX-3**: después de UX-3; con UX-2, acordar quién toca `status()` y `turno()` |
| **M11 · F8: progresión declarativa** | `RunDefinition` de Canal 99 delegando en `canal.js`; `state.progress.canal99`, flags y tutorial en el slot; `mode.save`; `upgradeTito` pasa a `canal99/save.js` | M | Medio | M8f, M6 (paso 4→5, o el mismo 3→4 si se integran juntas) | Guardados (más fixtures de v3), e2e de caracterización, golden del sábado idéntico, «Salir y seguir después» en `mobile.js` | Ninguno |
| **M12 · Assets por modo** | `mode.assets` con el `ensure`/`ready` de UX-1, precache en segundo plano y la puerta de la carta | S | Bajo-medio | **UX-1** | `check:repo -- --bundle` (el Club fuera del HTML), e2e sin red después de la primera visita | Depende de UX-1 |
| **C1 · Club sin pantalla** | `src/modes/club/`: `config.js`, `encounters` (4 examinadores), `mods` propios, `run` (pool, apuesta total, cero termina), `save`. Simulador `npm run club` sobre el motor (las manos de `campaign.js`) con un gate de balance | M | Medio | Decisiones A del PO (§6), M4, M7, M8a; el contrato de `RunDefinition` (no hace falta que M11 esté integrado) | Test de contrato, **invariante del álbum** (`state.bag` solo cambia por `grant`), golden del Club, recarga del run | **En paralelo con M8b–f, M9 y M10** |
| **C2 · Invitación** | `unlock.js`, contadores, buzón, la carta con el gesto y su alternativa accesible y de movimiento reducido | M | Medio | M6, M11, M12, C1 | Pruebas de 9/10, tres condiciones a la vez, recarga durante el gesto, Canal 99 con premio pendiente, perfiles viejos | — |
| **C3 · Expediente y partidas en vivo** | Hub, `introScreen`, `runSheet` (REPROBADO y APROBADO) y el shell de una prueba | L | Medio | M9, M10, C1 | E2E de un intento completo con semilla fija (ganado y reprobado) | — |
| **C4 · Los examinadores** | Mesa, tema, motivo y firma, un PR por examinador. Primero El Coleccionista (orden de la especificación) | 4 × M | Bajo-medio | C3, el arte entregado | Capturas, pruebas de temas (como `test/cortinillas.test.js`), peso por grupo | Paralelo entre examinadores |
| **C5 · Iniciación y Eclipse** | Membresía, credencial, `grant` del tazo especial y el acabado Eclipse | M | Medio | M3, C3 | Idempotencia tras recargar, `#acabados` con Eclipse, `artkeys` | — |

**Camino crítico:** M1 → M4 → (UX-3) → M5 → M7 → M8a → C1 → C3 → C4. M6, M9, M10, M11 y M12 se pueden intercalar. **El Club empieza (C1) antes de que Canal 99 termine de migrar.** Lo que el Club necesita del contrato (motor, encounter, format, registro de modificadores y `RunDefinition`) está listo en M8a; M8b–f solo terminan de pasar Canal 99 al contrato y no bloquean al Club. La condición es que C1 no use nada de `m.canal`.

**Los assets del Club** (`assets/club/**`, ~2.5 MB) entran a `main` en C4, ya como grupo diferido (M12). Antes de eso, embebidos rompen el tope del build. Los dos `.md` de la rama se fusionan así: la guía estética como `assets/club/GUIA-ESTETICA-CLUB.md` (una excepción en `markdown.allowed`, por la misma razón que la de Canal 99: se entrega a quien genera arte fuera del repo) y la integración en el HANDOFF (§6, Club), como se hizo con `INTEGRACION-ASSETS.md`.

### 6. Decisiones de gameplay del Club que la arquitectura necesita

Lo que la especificación ya decidió no se reabre: los disparadores, la apuesta total, la hoja de derrota, que el álbum nunca se toca y que hay cuatro examinadores con su presentación. Lo que falta, por prioridad:

**A. Cerrar antes de C1: cambian contratos o guardado.**

1. **Qué pasa con tus tazos al acabarse una prueba.** ¿Se juega hasta vaciar la mesa (`street`) o con tiros contados (`budget`)? Con tiros contados, ¿de quién son los que quedan en la mesa (`format.leftover`: vuelven a su dueño, se pierden o se los queda quien va ganando)? Define `hands.kept` y, con eso, la regla de "cero termina".
2. **El lanzador.** La regla de la casa (HANDOFF §3) dice que el lanzador nunca se apuesta. El Club empieza con **un** tazo y apuesta todo. ¿Ese tazo es la apuesta y el lanzador es tu lanzador del álbum (protegido, fuera del pool)? ¿O tiras con una pieza del pool? Cambia la composición de la mesa, el `stake` y qué ve el jugador en la mano.
3. **La apuesta del rival.** ¿Cuántos pone: lo mismo que tú, un número fijo por prueba o una escala? ¿De dónde salen: tazos del catálogo de sobres, exclusivos del Club o los de tu álbum que te faltan? ¿Hay una mesa mínima (con tu único tazo, ¿una torre de 1 + n)?
4. **Número y orden de pruebas.** ¿Son 4 examinadores, o 2 aspirantes en la sala de admisión y luego 4? ¿Orden fijo o sorteado? Define `nodes()` y el guardado del run.
5. **Qué queda al terminar.** Al APROBAR, ¿la colección temporal pasa al álbum, o solo la membresía y el tazo especial? Al REPROBAR no queda nada (ya decidido). Define `rewards()` y si `grant` recibe muchas piezas.
6. **Salir a mitad de una prueba.** ¿Hay «Salir y seguir después» como en Canal 99 (`parked`), o salir es rendirse y rendirse es REPROBADO? La recarga a mitad de tiro siempre retoma, por el motor. Define el slot y la pausa.
7. **Los contadores de la invitación.** "Ronda ganada": ¿una partida de calle contra la CPU, un programa de Canal 99, una manga de Tito? (Las pruebas del Club no cuentan: llegan después.) "Tazo nuevo": ¿la primera alta de un diseño en el álbum? ¿Cuentan variantes y acabados? ¿Y los exclusivos? **Historial:** ¿un perfil existente cuenta lo que ya tiene (`mastery.stats`, `canal.tours`, diseños del álbum) o empieza en cero? Esto se fija en el paso de guardado que introduce `stats` y no se puede reinterpretar después sin otra migración.

**B. Cerrar antes de C3 y C4: cambian pantallas y modificadores, no el contrato.**

8. **Reintentar.** ¿Es inmediato e ilimitado, con espera o con un límite diario? ¿Usa una semilla nueva (como la revancha de la fase 73) o la misma? ¿Hay recompensas por repetir cuando ya eres miembro?
9. **Poderes.** ¿El jugador tiene algo parecido a los comerciales? ¿Los examinadores cambian de regla en medio de la prueba? Define si hay `extraMods` y una `action` en el HUD.
10. **Desempate, cierre anticipado y quién abre.** ¿Duelo como en Canal 99? ¿Volado? ¿Abre siempre el aspirante? Se queda en `format` y `first`.
11. **Intermedios.** ¿Hay una pausa en el expediente entre pruebas (ver el pool, cambiar lanzador)? Define `between()`.
12. **Tutorial.** ¿Cómo se explica "apuestas todo" la primera vez: una hoja del expediente o una regla en la ficha? Define `mode.tutorial` y un flag en el slot.

**C. Configuración ajustable después** (`src/modes/club/config.js` y los datos de cada examinador; se cambian sin tocar código):

- Los umbrales de la invitación (10, 10, 1), la puntería, fuerza e inclinación de cada examinador, `side` y `run`, cuántos tazos pone el rival y de qué rareza, la semilla del pool inicial.
- Los textos de la carta, las fichas y las hojas; la duración de entradas y cortes; el `sting` y el `feel` de cada examinador.
- El número de socio y su formato, los rangos y el escenario desbloqueable (propuestas de la especificación).
- Eclipse como acabado: entra como datos, pero el prototipo visual (que se distinga del lenticular) se valida antes de encargar las otras tres parejas.

## Consecuencias

**Se gana:**

- El Club se escribe en `src/modes/club/` (datos, run, temas, hub y carta) más sus modificadores. No agrega ramas a `game.js` ni a `canal.js`.
- Un solo motor de partida: el gate de balance prueba el juego real y no una copia, y el Club tiene su propio `npm run club` desde el primer día.
- Las decisiones de gameplay que siguen abiertas (§6 B y C) son datos. Cambiarlas no requiere rehacer pantallas ni guardado.
- Cada modo migra su propio estado y un slot del futuro no rompe a los demás.

**Cuesta:**

- Unos 15 PRs antes de C1, de los cuales M4, M5 y M8 son de riesgo medio. El atajo de §5 deja empezar el Club después de M8a.
- Una capa de indirección: un tazo de Mandíbula ya no se lee en `canal.js` de corrido, sino en `mods/shields.js` más su encuentro.
- El hash de estado del golden cambia una vez (M8f) a propósito. La revisión tiene que confirmar que los resultados son idénticos.

**Riesgos:**

| Riesgo | Mitigación |
|---|---|
| El orden de hooks cambia el orden de extracción del azar y el golden se mueve | Los modificadores conservan el orden de hoy (§3.4). El golden se compara por programa en cada PR de M8. Si cambia, el PR no entra |
| La migración de un programa a medias pierde estado | Fixtures de guardado con una partida a medias de cada programa, de Tito en cada manga y de `parked`. El respaldo de F4 sigue antes de migrar |
| Revertir M8f o M11 deja guardados en v4 que el código viejo no lee | La política de F4 ya cubre una versión del futuro: no se pisa y se juega en memoria. Un rollback tiene que conservar el lector de v4 (igual que el riesgo 1 de F4) |
| Choques con UX-2 y UX-3 en `game.js` | Las fases que tocan `game.js` (M5, M8, M10) entran después de UX-3. M4 y C1 no tocan `game.js` |
| Sobreingeniería: hooks o contratos sin usuario | La regla de los dos casos (§1). El test de contrato rechaza hooks fuera de la lista. Un hook nuevo pide su usuario en el PR |
| El Club bloqueado por decisiones abiertas | §6 A es lo único que bloquea C1. Lo demás tiene un valor de relleno en `config.js` |
| Assets del Club sin red | La carta se entrega solo con `ready("club")`. Precache en segundo plano (M12) |

## Verificación

Cada regla nombra lo que la verifica. La 1 está en CI desde M2 (el PR que pasó este ADR a `aceptada`); la 2 y la 3 entran con sus fases (M7 y C1), en el mismo PR que crea lo que prueban.

1. **`tools/check-repo.js` (`npm run check:repo`, en CI y en `npm test`), regla `modes` con `"adr": "0005"` en `tools/repo-rules.json`; el código está en `tools/check-modes.js` y las pruebas en `test/check-repo.test.js`:**
   - Un literal de cadena con un id de modo o de encuentro (`modes.tokens`: `"canal99"`, `"pancho"`…, `"club"`, `"coleccionista"`…) **solo puede aparecer en `src/modes/<su modo>/`**, en `test/` y en `tools/`. Fuera de ahí, el CI falla.
   - Un `import` de `src/modes/<id>/…` desde fuera de esa carpeta solo puede venir del registro (`src/modes/index.js`), de `test/` o de `tools/`.
   - `game.js` e `index.html` (CSS `c-<ep>`) tienen una **línea base de tokens** con el mismo ratchet del ADR 0003: no sube, y al bajar se fija con `--update-baseline`.
2. **`test/modes.test.js` (contrato), por cada modo del registro:**
   - Cada encuentro valida su forma (`format.kind` conocido, modificadores registrados, tema existente, `Opponent` completo).
   - Ningún modificador tiene hooks fuera de la lista de §3.4, y `motif.on` solo acepta eventos de turno o de cierre.
   - `save.init` y `steps` son idempotentes y hacen ida y vuelta.
   - Cada encuentro se juega sin render con tres semillas hasta `"end"` sin lanzar.
3. **Invariantes del Club**, en `test/club.test.js`:
   - Un intento completo (aprobado y reprobado) deja `state.bag` igual, salvo los `grant` de la recompensa.
   - La invitación sale una vez con tres condiciones a la vez.
   - Membresía y premio, una vez aunque se recargue.
4. **Redes de cada fase** (§5): golden, `balance:quick`, `campaign`, `e2e/caracterizacion.js`, `saves.test.js`.

### Cómo pedir una excepción

Igual que en el ADR 0003:

1. Intenta antes cumplir: pide el dato al modo por el registro (`src/modes/index.js`) o mueve el código a `src/modes/<id>/`.
2. Si no se puede, edita a mano `tools/repo-rules.json` en el mismo PR: un valor de `modes.baseline` (por archivo y por token), una ruta de `modes.allow` o la lista `modes.tokens` (un id que no es de un modo, o uno nuevo: un modo o un encuentro nuevo agrega aquí su id en el PR que lo crea).
3. En la descripción del PR, di qué módulo necesita nombrar un modo, por qué no basta con el registro y qué fase lo quita. La aprueba el dueño al revisar.
4. Si cambia la regla para todos (otra forma de detectar, otra carpeta), es una enmienda o un ADR nuevo.

`--update-baseline` nunca sube un valor ni agrega un archivo a `modes.baseline`: solo baja lo que se quitó.

### Spike

Fuera del repo y descartable. Implementa en Node el contrato `RunDefinition` con un `commit` genérico, más dos definiciones:

- **Canal 99** delega en `tune`, `lose`, `advance` y `award` de `canal.js`. En 300 programaciones sembradas, con victorias y derrotas al azar, el estado (`state.canal`, `bag`, `next`) es **idéntico** al de la secuencia que hace hoy `game.js` en `onAir`.
- **El Club** tiene un pool de un tazo, apuesta total y cero termina en `"fail"`. Deja `state.bag` intacto.

También comprueba que tres condiciones simultáneas encolan una sola invitación.

Hallazgo: la primera versión del `commit` genérico creaba `s.progress` al pasar, y eso ya cambiaba el guardado de Canal 99. **La capa genérica no puede escribir en el estado por su cuenta**: los slots los crea `mode.save.init` en la carga (§3.10).

No validó los hooks de `Modifier` sobre el motor: eso exige mover el motor (M4) y se comprueba con el golden por programa en M8.

## Enmiendas

### 2026-12-26 · M4: el contrato del motor, como quedó al implementarlo

M4 sacó el motor de `tools/campaign.js` a `src/match/engine.js` sin cambiar un número (golden, `npm run campaign` y `balance:quick` idénticos). Reproducir el orden exacto de la copia obligó a ajustar §3.4 y §3.5. La decisión no cambia: un motor headless, reglas como hooks y el modo fuera del motor.

- **Reglas de Canal 99 en un solo adaptador.** `open(m, { mods, on, physics })` recibe una lista de objetos con hooks. Hasta M8, Canal 99 es **uno solo**: `src/modes/canal99/match.js` (`canal99`), que llama a `canal.js` en el orden de hoy y escribe en `m.canal`. M8 lo parte en un modificador por regla. Hasta M8f los hooks reciben `(m, …args, emit)`, sin `st`, porque todavía no existe `m.mods`. `createMatch(encounter)` llega con M7. Por ahora es `create(t)`, que es `tv.episode(t)`.
- **Los modificadores no tocan Rapier.** `onStep(st, m, world, shot)` se parte en dos hooks sin física: `onWall(m) → bool` (el launcher tocó una pared: el rebote de Rocco) y `pull(m, x, z) → impulso | null` (el imán de Nina, para cada pieza en movimiento). `onContact` devuelve `{ r, s }` cuando algo explota (la carga de Gallo) y el motor aplica el empuje (`burst`). Con esto se cumple la regla de §3.4 de que los hooks solo leen y escriben `m`.
- **`fire` se parte en dos.** `throw(intent, rand) → params` es la parte del modo: `onAim` (Rebobín graba la mesa, Tito oye lo que quisiste tirar), el temblor de la mano con `scatter(rand)` salvo que un hook `steady` lo quite (Rayos X), y `onThrow` (se arma la carga, se gastan Dinamita y Rayos X). `fire(params)` es física pura y repetible: gravedad, `shoot` y, si vienen, la pieza en la mano (`pos`, `rot`) y el giro de cámara (`yaw`). `params` es JSON. game.js lo guarda como `m.pending` entre los dos pasos, y `replay()` es `rebuild` más `fire(m.pending)`. **El motor no escribe `m.pending` ni ningún otro campo en `m`** (el golden calcula un hash de `m` completo). Lo expone como `engine.pending`.
- **Hooks nuevos**, todos con un usuario de hoy: `onAim` (Rebobín, Tito), `steady` (Rayos X), `launcher(m, who)` (el lanzador de metal de Tito), `offers(m, who, n) → ["vicky"]` (lo que el lado que acaba de tirar puede pedir), `refill(m)` (la pila idéntica) y `result(m)`. `world(m)` además devuelve `spots`, la disposición de la pila (las dos torres de Mugre). `onSettle` puede devolver varias piezas en `back` (escudo y luego Pegatodo, en ese orden). `onResolve` puede devolver `"rebuild"`: el modo reescribió la mesa (Rebobín, la copia del Profesor) y el motor la arma de nuevo desde `m.positions`.
- **API.** `ready() → { who }` toma la foto del turno y corre `onTurn` (Vicky). `block(name, arg)` y `act(name, arg)` son las acciones (`ad`, `charge`, `vicky`). `cpu() → intent | null` da `null` cuando el rival gastó el turno en una acción (Gallo carga). `step() → bool` avanza un paso de 1/240. `settle() → { who, ids, n, back, next, offers }`, con `next` en `"go" | "refill" | "end"`. Además `refill()`, `run(params)` (`fire`, pasos hasta el reposo y `settle`), `result()`, `rebuild()`, `snap()`, `pieces()`, `uncovered()` y `close()`. Las decisiones son del que llama: usar el comercial, cargar o tomar a Vicky (en campaña, el rival siempre la toma y tú solo después de fallar). El motor solo dice qué se puede.
- **Eventos del motor:** `turn`, `throw` (`{ who, params, sponsor, spent }`), `contact` (`strike`, `hit`, `fall`, `floor`, `roll`, `slide`), `blast`, `bank`, `capture`, `miss`, `settle`, `refill` y `end` (con `result()`). Los del modo: `act`, `rewind`, `shield`, `glue`, `gift`, `manga`, `spawn` y `charge-blast`. `round-end` y `early` (§3.5) llegan con `format` en M7.
- **Reloj.** El motor no lee el tiempo de pared. El tiempo es el paso fijo (`dt` de `physics.js`) y `engine.steps` los cuenta. Los cortes del tiro son constantes exportadas: `LAUNCHER` 0.42 s, `QUIET` 0.16 s y `LIMIT` 14 s. Quien llama decide cuántos pasos caben en un cuadro.

**Para M5: la copia y `game.js` no hacen lo mismo.** Esto es el hallazgo 3 de la auditoría, ya medido. M5 tiene que elegir cada punto a propósito, y lo que cambie el golden o `npm run campaign` va con su diff en el PR:

1. `game.js` reconstruye el mundo desde `m.positions` **antes de cada tiro** (`launch` → `rebuild`). La copia conservaba el mundo entre tiros (contactos y sueños de Rapier incluidos). El motor hace lo de la copia y deja `rebuild()` a mano. Si M5 reconstruye en cada tiro, los números de campaña se van a mover.
2. `game.js` llama a `tv.tape` en `turnReady`, antes del botón del comercial. La copia (y el motor, en `onAim`) lo llama después de usarlo. Con Rebobín usado en ese mismo turno, `game.js` no graba la mesa hasta el turno siguiente.
3. `game.js` aplica el giro de `yaw` aunque valga 0, y eso pisa la componente `y` del cuaternión. El motor solo lo aplica si `params.yaw` viene.
4. `game.js` fija la gravedad al armar el mundo (`arena`) y la copia al tirar. El motor la fija al tirar. Con el mismo valor da igual, porque no hay pasos entre una y otra.

Verificación: `test/golden.test.js` idéntico; `test/engine.test.js` (eventos y su orden, determinismo con la misma semilla, `m` en JSON entre turnos y reabierto igual que reconstruido, el motor no agrega campos, acciones, `fire` con pieza en la mano y `yaw`, los ocho programas terminan); `npm run campaign` y `npm run balance:quick` iguales a `main`, byte por byte salvo el tiempo.

### 2026-12-27 · M2: la regla `modes`, como quedó

M2 agrega la regla 1 de «Verificación» y pasa este ADR a `aceptada`. La decisión no cambia; esto fija los detalles.

- **Tokens** (`modes.tokens`, por modo dueño): `calle`: `calle`, `lola`, `tono`, `memo`, `chuy` (las llaves de `rivals`); `canal99`: `canal99` y los ocho programas de `shows` (`pancho`, `mugre`, `chicas`, `mandibula`, `rocco`, `profesor`, `gallo`, `tito`); `club`: `club` y los cuatro examinadores (`coleccionista`, `fortuna`, `quebranto`, `cero`). No son tokens los comerciales (`dinamita`…: son modificadores, no encuentros), las chicas (`itzel`, `nina`: un poder dentro de un programa), `fin` (estado de la programación) ni `canal` (nombre del paquete de assets, que además es una palabra común).
- **Qué cuenta: el literal completo.** Un literal de cadena (`"tito"`, `'tito'`, `` `tito` `` sin `${…}`) cuya **cadena entera** es un token. Así no hay falsos positivos por prosa: «Te quedaste en cero», `"en la calle"`, `"tito fin"` o la ruta `"assets/canal99/…"` no cuentan. Se descartó buscar la palabra suelta (rompería con «cero» y «calle» en la interfaz) y una lista de contextos (`ep === …`, `rival ?? …`): es frágil y deja pasar los usos que no se previeron. El costo: una cadena compuesta (`"c-" + ep`) o un identificador (`rivals.chuy`, `{ tito: 1 }`) no los ve; para eso está el registro y la revisión.
- **La clase `c-<id>`** (`modes.classPrefix`) cuenta en HTML y CSS (selector o atributo) y dentro de cualquier literal JS (CSS en JS). Con límites de palabra que incluyen el guion: `.c-pancho-x` y `.xc-pancho` no cuentan. En HTML y CSS, además, un valor entre comillas que es un token (`class="lola"`).
- **Comentarios fuera.** Los JS se leen con un lexer mínimo (cadenas, plantillas con `${…}` anidados, comentarios y expresiones regulares), sin dependencias; en HTML y CSS se quitan `<!-- … -->` y `/* … */`. Se revisan los archivos versionados que cumplen `modes.files` (`.js`, `.mjs`, `.cjs`, `.html`, `.css`, `.json`).
- **Imports.** Se leen `import … from`, `export … from`, `import "…"` e `import("…")` con ruta relativa; la ruta se resuelve y, si cae en `src/modes/<id>/` desde fuera de esa carpeta, solo vale desde `modes.registry` o `modes.allow`. Cuatro módulos importaban directo de un modo (`game.js`, `src/hud.js`, `src/save.js` y `src/render/finishes.js`): ahora pasan por **`src/modes/index.js`, un registro delgado** que reexporta lo que ya usaban (`canal99` como espacio de nombres de `canal.js`, `commercial`, `spots` y `tema` de `cortinillas.js`, `rivals`, `line` y `restack` de `rivals.js`). No hay línea base de imports. La forma `modes = { calle, canal99, club }` de §3.1 llega con M7 y M11; `canal99/match.js` no se reexporta porque solo lo usan `tools/` y `test/`.
- **Línea base** (`modes.baseline`, por archivo y por token, mismo ratchet que `size.baseline`: si un token sube o aparece otro, CI rojo; si baja, CI rojo hasta `--update-baseline`; un archivo borrado o en cero sale). Al 27-dic: `game.js` 17 (`lola` 5, `tito` 5, `memo` 2, `profesor` 2, `chuy`, `gallo` y `tono` 1), `index.html` 73 (las 72 clases `c-<ep>` de las cortinillas y `class="lola"` de las pilas), `src/collection.js` 8 (los rivales de `crew`, `stock` y `offer`), `src/hud.js` 3 (`"chicas"`), y `src/activos.js` y `src/cargador.js` 1 cada uno (el paquete de assets `"calle"`, que con M12 pasa a `mode.assets`). Al mover un archivo de la línea base, su clave se renombra a mano con los mismos valores.

Verificación: `test/check-repo.test.js` (un id solo en su modo, en `test/` y en `tools/`; sin falsos positivos por prosa, comentarios, rutas, identificadores ni regex; la clase `c-<ep>` en HTML, CSS y literales; imports por el registro, incluidos `export … from` e `import()`; ratchet que sube, cambia de token, baja y sale; `main` sobre un repo git). `npm run check:repo` en verde sobre `main`.

### 2026-12-27 · M12: `mode.assets`, como quedó

M12 implementa §3.11 sin cambiar qué se descarga ni cuándo: los paquetes `calle` y `canal` salen byte por byte iguales (mismo hash), en el mismo orden y en el mismo momento. La decisión no cambia; el contrato quedó así:

- **`mode.assets` es un objeto, no un nombre de grupo.** En `src/modes/<id>/index.js`: `grupos` (nombre del paquete → expresión sobre la ruta del WebP: la carpeta decide el paquete), `usa` (los paquetes que el modo necesita para abrir, en orden), `espera` (el texto de su puerta) y, opcional, `llaves` (§3.8: arte que el modo nombra por su ruta sin importarlo; el build mete en su paquete cada WebP de `assets/` que cumple). Canal 99 necesita dos paquetes, `calle` y `canal`: por eso `usa` es una lista. Como un modo no puede nombrar a otro (regla `modes`), lo que Canal 99 toma de la calle lo suma el registro (`tambien(canal, calle)` en `src/modes/index.js`).
- **`ensure` y `ready` reciben el modo**, no el grupo: `ensure(modo) → Promise` y `ready(modo) → bool` en `src/activos.js`. `puerta(modo, abre)` envuelve la pantalla que abre el modo (la espera con avance de UX-1, con `data-modo` para que cada modo vista la suya) y `con.<id>` es la puerta de cada modo del registro: `con.calle` y `con.canal99` reemplazan a `conResto` y `conCanal`. Un paquete vacío no se escribe ni va en el manifiesto, y su modo cuenta como listo.
- **El registro se importa en Node.** `tools/build.js` lee `modes` para armar los paquetes (antes, `GRUPOS` a mano) y escribe en el manifiesto `diferidos`, los paquetes de los modos en el orden del registro, que `src/cargador.js` usa en vez de su lista fija. Esto reemplaza la receta de M12 del ADR 0006 («suma su grupo a `GRUPOS` y a `DIFERIDOS`»): un modo nuevo solo declara. Consecuencia: **un modo no importa arte** (rompería el build y las pruebas en Node); lo nombra por su llave, como ya pedía §3.8.
- **El Club, pendiente.** `club` declara su paquete (`/^assets\/club\//`) con `llaves: null`: `assets/club/**` ya está versionado pero no entra al build. En C4 basta `llaves: /^assets\/club\//` (probado: un paquete `club` de 2.66 MB, fuera del HTML y de la primera descarga, sitio completo dentro del tope, `carga.js` en verde).
- **Precarga en segundo plano:** sin cambio de mecanismo. Tras el primer cuadro se bajan los `diferidos` de a uno y después se registra el service worker, que precachea todo `a/`. Con un guardado, el arranque espera todos los `diferidos`; cuando el Club tenga paquete, también el suyo (decidir en C4 si conviene).

Verificación: `test/modes-assets.test.js` (forma de la declaración, paquetes sin repetir, cada WebP en a lo más un paquete, la calle y Canal 99 igual que con UX-1, el Club fuera de `inicio`, el orden de la precarga) y `test/e2e/carga.js` (los `diferidos` del manifiesto tras el primer cuadro y una sola vez; sin red y sin guardado tras la primera visita, la calle y Canal 99 abren por su puerta desde la caché; la puerta de Canal 99 espera su paquete con su aviso y abre al llegar). La regla `modes` bajó: `src/activos.js` y `src/cargador.js` ya no nombran `"calle"`.

### 2026-12-27 · M5: `game.js` sobre el motor, y las cuatro diferencias

`game.js` ya no tiene `arena`, `rebuild`, su `fire`, `step`, la física de `settle` ni `uncovered`: la partida (calle, Canal 99 y Calentar) corre en `src/match/engine.js`, con las reglas de Canal 99 de `src/modes/canal99/match.js` (por el registro, como `rules99`). `game.js` queda con el render, la cámara, el hitstop, los efectos y la UI, que escuchan los eventos del motor. La decisión no cambia. El contrato cambia en cinco puntos, todos hacia lo que hacía `game.js` (regla del PO: gana lo que siente el jugador y la simulación se alinea):

1. **Reconstruir antes de cada tiro.** `fire(params)` reconstruye el mundo desde `m.positions` cuando hay foto del turno (en una partida, siempre después de `ready()`; Calentar no tiene). Es lo que hacía `game.js`, y además es lo correcto: el tiro en vivo y su `replay()` después de recargar arrancan del mismo mundo, sin contactos ni sueños de Rapier heredados del tiro anterior. La copia no lo hacía. **Mueve el golden y `npm run campaign`** (diff y tabla en el PR de M5).
2. **`tape` de Rebobín.** Se queda en `onAim`, al tirar. No cambia nada: `game.js` grababa en `turnReady`, pero después de usar el comercial volvía a llamar a `turnReady`, así que la mesa del turno en que se usa sí quedaba grabada. El «bug» de la enmienda M4 no pasaba en el juego.
3. **`yaw` en 0.** `fire` aplica el giro siempre (`params.yaw ?? 0`), como `game.js`. En teoría es la identidad, pero volver a escribir la rotación en Rapier cambia la simulación (medido: con solo este cambio, el golden se mueve). Por la misma razón, `fire` siempre crea la pieza en la mano (`hold`, con `params.pos` o, si no viene, a 15 del punto de tiro y 12 de alto, que es donde `game.js` ponía la del rival) y le fija `params.rot ?? FACE_UP`.
4. **Gravedad.** Se fija al tirar, después de reconstruir. Equivale a fijarla al armar el mundo, porque no hay pasos entre una cosa y otra.
5. **`throw` recibe la intención en el marco de la cámara.** Con `intent.yaw`, después del temblor gira `x, z` por `-yaw` y suma `yaw` al ángulo, como hacía `launch`. Tito sigue oyendo lo que quisiste tirar (`onAim`) en ese marco. Sin `yaw` (las herramientas) no cambia nada.

API agregada, sin usuarios nuevos fuera de `game.js`: el evento `capture`/`miss` trae `from` (dónde estaban las piezas volteadas) y `tazos` (cuáles eran), antes de que corran las reglas del show (`onResolve`); `game.js` celebra, las hace volar, toma lo que necesita para mostrar el cierre de manga y deja hablar al anfitrión ahí. `refill(false)` cambia la pila sin reconstruir el mundo, para que `game.js` siga mostrando la pila vieja mientras espera. El motor sigue sin escribir campos en `m`.

Verificación: `test/engine.test.js` agrega tres casos (un tiro en vivo y uno después de reabrir `m` dan lo mismo, aun con un tiro previo en el mundo; el giro por `yaw` en `throw`; `capture` con `from` y `tazos`, y `refill(false)`). Golden regenerado a propósito. E2E `caracterizacion.js` (recarga a mitad de tiro), `mobile.js`, `pausa.js` y `carga.js` en verde.

### 2026-12-27 · M6: el bus de progreso, como quedó

M6 implementa §3.9 sin cambiar el juego: golden, `balance:quick` y las metas, sobres y ediciones de las maestrías quedan igual. La decisión no cambia. El contrato quedó así:

- **`src/progress/bus.js`**: `on(type, fn) → off`, `emit(s, event) → event`, `stat(s, key)`, `inbox(s)` y `grant(s, pieces, key?)`. No hay `grant.js` ni `conditions.js` separados todavía: `conditions.js` llega con C2, que es su primer usuario.
- **El bus cuenta antes que los suscriptores.** `match:end` suma a `matches.won` 1 si `won` más `rounds` (las rondas ganadas dentro de la partida); `run:complete` suma 1 a `runs.<mode>`; `tazo:added` suma a `designs.new` si `first`. `run:fail` no se emite: todavía nadie lo lee.
- **Cada modo arma sus eventos y anota sus logros.** `mode.progress = { ended(m, outcome) → [eventos], logros: { quests, match(a, e, s), run(a, e, s) } }` en `src/modes/<id>/progress.js`. `mastery.settleProgress(s, m, mode, outcome)` es la entrada única: descarta la reta local y lo ya contado (`m.duo`, `m.scored`), emite y deja `m.record` y `m.unlocks` para los resultados. Las maestrías se suscriben a `match:end` y `run:complete`, llaman al `logros` del modo y luego revisan metas, sobres y ediciones; un modo sin `logros` (el Club) no anota nada. Se fue el `if (m.canal)`. **Gancho de logros por modo** (lo que pedía el PR #102): `questsOf(id)` da los logros de un modo; los de cada lanzador no son de ningún modo. `recordShot` no pasó al bus: acumula el tiro en la partida (`m.skill`) y el bus solo oye el resultado.
- **Canal 99 avisa también al rendirse.** Antes, rendirse no llamaba a `settleProgress` (no había nada que contar). Ahora `signOff` emite siempre, porque las mangas de Tito ganadas cuentan aunque el programa se pierda.
- **`grant` es el camino al álbum.** Sobres, sobres de logro, la reta, las ediciones de maestría, el premio de Canal 99 y la despedida pasan por él. Da los uid en el mismo orden y con los campos en el mismo orden que antes (el hash del golden no se mueve). Con `key`, entrega una vez: las llaves van a `s.granted` (`mastery:edition:<i>`, `canal99:tour:<id>`, `canal99:memento`) y repetir no agrega nada ni gasta uid, aunque se repita después de recargar. Las guardas de cada recompensa (la edición en el álbum, `c.prize`, `c.memento`) se quedan.
- **La capa genérica no crea campos** (el hallazgo del spike): sin `s.stats`, `s.designs` o `s.granted` (las cuentas de `tools/campaign.js`, una prueba con `fresh()` a secas), el bus no cuenta ni anota.
- **Guardado v3 → v4 en M6, no en M8f.** El paso que introduce `stats` es este (§3.10 lo dejaba para el que introdujera `progress`). v4 agrega `stats`, `designs` (los diseños que alguna vez entraron al álbum), `inbox` y `granted`. El paso `3` no escribe nada: `normalize()` los completa desde el historial después de reparar la colección, igual en una cuenta nueva, y reemplaza con aviso lo que tenga otra forma. **Decisión del PO (§6, A7):** `matches.won` empieza en 0 para todos (ronda ganada = partida de calle ganada contra la CPU, programa de Canal 99 ganado o manga de Tito ganada); `designs.new` cuenta los diseños del álbum, sin variantes ni acabados (los exclusivos sí), **menos los de la colección inicial** (`STARTER`: 0, 1, 2, 4 y 9), también en los perfiles viejos: una cuenta nueva empieza en 0 y un perfil viejo con N diseños cuenta N menos los iniciales que tenga (no se resta de más por un inicial perdido). Los iniciales cuentan como vistos en toda cuenta (`designs` los incluye), así que recuperar uno nunca es nuevo. `runs.canal99` (§3.9, la tercera condición de la invitación; el PO aprobó tomar el historial) sale de lo verificable: `canal.wins`, o la maestría `tours` si es mayor. Consecuencia: M8f y M11 suben a v5.

Verificación: `test/progress.test.js` (conteo antes de suscriptores, bajas, sin campos en una cuenta sin progreso, `grant` con uid y orden de siempre, diseños sin variantes ni acabados ni repetidos al perder y recuperar, idempotencia tras recargar, rondas por modo, ganchos por modo, edición y premio una vez); `test/saves.test.js` con el fixture `v3-m5-maestrias.json` (3→4, y en v4 ya no se reinterpreta) y el progreso dañado; `test/mastery.test.js` igual; golden y `balance:quick` idénticos; e2e `caracterizacion.js` (12 fixtures, recarga a mitad de tiro) y `mobile.js`.

### 2026-12-27 · M7: Encounter, Format y Opponent, como quedaron

M7 implementa §3.2, §3.3 y el `createMatch` de §3.5 sin cambiar un número ni la forma del guardado (golden idéntico con el hash de estado, `npm run campaign` y `balance:quick` iguales a `main`). La decisión no cambia; el contrato quedó así:

- **`createMatch` vive en `src/match/encounter.js`, no en `engine.js`** (que lo reexporta): es puro, y el registro lo usa sin traer Rapier. Firma: `createMatch(encounter, { seed, first, table, real, mods, ...ctx })`. El volado es siempre una extracción de la caja del partido (`seed ^ 0x5bd1e995`), aunque el encuentro diga quién abre; `first` lo fuerza (la revancha). La pila la pone quien llama (`table`, una apuesta) o un mod con `init(m, ctx)` (Canal 99: `dress` y `m.canal`). `stake` y `extraMods` de la firma de §3.5 quedan para C1 y M8d: hoy nadie los pasa.
- **Format.** `makeFormat(encounter.format, { mods, pile })`, con `init`, `after`, `throws`, `reach`, `points`, `settled`, `tally`, `result` y `hud(m) → { count, score, over, duel }` (no `{ turn, score, chips }`: el letrero y la etiqueta siguen siendo del modo hasta el hook `hud` de M8). `budget` acepta `side`, `run`, `tiebreak`, `early` y `leftover`; `mangas`, `mangas`, `side`, `tiebreak` y `early`. **Dos valores nuevos**, para el Club por configuración: `tiebreak: "sudden"` (el desempate de uno y uno sobre la mesa como está, no sobre una pila nueva; mesa vacía con el marcador empatado es empate: `winner: null`, `draw`) y `leftover: "owner" | "winner" | null`, que con piezas que traen `owner` (0 o 1) llena `result().hands` (`kept`, `gained`, `lost`, del lado del jugador). Hasta M8f los contadores viven en `m.canal` (`slot(m) = m.canal ?? m.fmt`); una partida nueva sin `m.canal` los lleva en `m.fmt`, con su caja.
- **Hooks del formato** (§3.4 los listaba como `onResolve` y `reach`; reproducir el orden de `canal.js resolve` pidió partirlos): `shot(m, { who, n }) → n` (lo que vale el tiro: el doble de Rocco en la manga de Tito), `house(m, { who, free, emit }) → bool` (el turno no se gasta: Relámpago), `counted(m, { who, n, uncovered, emit })` (la contabilidad del show una vez contado el tiro: Mugre y Pelusa, la ronda del Profesor, el bono de Rocco), `points(m, i)`, `reach(m, i) → { add, mult }` y `holdsOpen(m)` (Vicky). En el motor, `onResolve` corre antes del formato (Rebobín se lleva el tiro) y un hook nuevo, `onNext(m, next, ctx, emit)`, después (la copia del Profesor busca lugar solo si la mesa sigue: `"rebuild"`). El `ctx` del motor trae `radius(k)` y `ring` para que las reglas no importen `physics.js`.
- **Eventos.** `round-end`: en `budget`, al cerrar un turno de cada lado (`{ round }`) o un par del desempate (`{ tiebreak, got }`); en `mangas`, al cerrar una manga (`{ manga, winner }`, que reemplaza al evento `manga` del modo). `early`: `{ lead }`, la partida o la manga se cierra antes de su último tiro. `gift` sale del hook `house`, en el momento en que se decide, no después.
- **Opponent** (`src/match/opponent.js`): `{ name, team?, hosts?, tag?, quote?, launcher: { id, k }, style: { aim, power, tilt, spread? }, lines, restack? }`, con `problems(o)` para el test de contrato y `speak(lines, event, rand, real)` como la única voz. Los rivales de la calle pasaron su puntería a `style`; `tv.host(m)` devuelve la misma forma.
- **`engine.cpu({ yaw, rand })`.** El rival lee la mesa girada por `yaw` (como la ve la cámara) y su intención llega en ese marco, con `yaw`, igual que la del jugador. Tira un mod (`cpu`) o, si ninguno, el `style` del `Opponent` con el `rand` de quien llama (la calle: `Math.random`, como antes). Así el tiro del rival bajó de `game.js` al motor.
- **Registro.** `modes.<id>` suma `encounters`, `rules` (los hooks del modo para el motor; `null` en la calle) y `of(m)` (el encuentro de una partida guardada, mientras el estado no diga su modo); Canal 99, además, `episode` y `themes`. `play(m) → { encounter, mods, format }`. Ya no reexporta `rules99`, y nada de lo que importa toca Rapier.
- **La calle** tiene encuentros (uno por rival, formato `street`, `stake` descrito, `theme: null`), pero `game.js` sigue armando su mesa con `round()`: `createMatch` da lo mismo (`test/modes.test.js`).

Verificación: `test/modes.test.js` (forma de cada encuentro, formato conocido, `Opponent` completo, `play(m)` para cada partida, cada encuentro jugado sin render con tres semillas hasta `"end"`, `createMatch` igual a `round()`, el Club por configuración: abre el aspirante, contadores en `m.fmt`, manos, muerte súbita, cierre anticipado y HUD). `test/engine.test.js`, `test/physics.test.js` y `test/hud.test.js` pasan sin cambiar lo que afirman (solo cambian de dónde importan `episode` y que la puntería está en `style`). Golden idéntico; e2e `caracterizacion.js`, `mobile.js`, `pausa.js` y `carga.js` en verde.

### 2026-12-27 · M10: las pantallas parametrizables, como quedaron

M10 implementa §3.8 para el fin de partida y deja `runSheet` y `rewardReveal` listos para C3. Sin cambio visual: el HTML de las pantallas de fin de la calle y de Canal 99 es idéntico byte a byte al de `main` (se comparó el `innerHTML` del panel en 16 pantallas, a 320×568 y 390×844). La decisión no cambia; el contrato quedó así:

- **Una pantalla devuelve una página, no pinta.** `src/ui/screens.js`: `matchEndScreen(view, kit)`, `runSheet(view, kit)` y `rewardReveal(view, kit)` → `{ title, body, actions, tone, cue, pick, once }`, puras (se prueban en Node). `game.js` las pinta con `paint(page, on)`, que llama al `screen(title, body, actions)` de siempre (el esqueleto común no se movió: limpia el HUD, el háptico y los temporizadores de `game.js`), pone `tone` como clase del panel y ata `pick`. Lo que depende del arte lo pone un **`kit`** que da `game.js`: `url(d)`, `token(d, note)`, `lenti(id, cls)`, `icon({ medal } | { sponsor })` y `art(llave)`. Una vista nunca importa arte (§3.11).
- **Las acciones son datos.** `[texto, id, clase]`; `bind(actions, on)` las ata a funciones de `game.js` (un id sin función es una etiqueta, como en `ui.action`). Así la vista no conoce `nextUp`, `bumper` ni `home`.
- **`matchEndScreen`** tiene un orden fijo: `star` (el tazo grande `{ tazo, name, note }` o un lenticular `{ lenti, cls }`, la tele apagada), `badges` (récord, logro), `score` (`{ mine, theirs, label, mangas }`) con `tiebreak` aparte, `note`, `haul` (`[{ label, items: [{ tazo, note }], tone }]`, vacío no se pinta), `lines`, `guide` (nodos `{ hour, name, state }`) y `foot`. Cada línea es `{ text, cls?, icon? }`. Además de los campos de §3.8: `badges`, `guide`, `foot`, `tone` (la clase del panel: `envivo`), `cue` (el háptico) y `cheer` (la ovación del sábado). Rendirse, la revancha y la señal cortada son vistas de la misma pantalla.
- **Las vistas viven en el modo y van en el registro.** `src/modes/calle/view.js` (`matchEnd(m, r, owned, { who, foe, finishName, rand })`) y `src/modes/canal99/view.js` (`matchEnd(m, outcome, { slot, quit, rand })`, `closing(m)`, `guide(t)`, `prizeBag()`, `prizeOpen(d, { first, fresh, farewell })` y `keepsake(d, { fresh })`), expuestas como `modes.<id>.view`. `closing()` salió de `game.js` con ellas. La frase del rival se pide aunque no se diga, para gastar el mismo azar que antes.
- **`runSheet`** pinta `{ theme: { css }, folio, title, stamp: "REPROBADO" | "APROBADO" | null, rows: [[k, v]], rules: { title, items } | null, pool: { label, items } | null, next: { name, portrait, note } | null, credential: { number, rank, since } | null, once, actions }`. Las dos decisiones del Club entran como datos: **la primera hoja explica las reglas** (`rules`, que el modo pone mientras su slot no tenga la llave `once`; quien pinta guarda `once` antes de mostrarla, así una recarga no la repite) y **al aprobar el saldo marca el rango** (el modo lo calcula y lo escribe en `credential.rank` y en `rows`; la hoja no decide nada).
- **`rewardReveal`** tiene dos estados: con `container` (`{ kind: "bolsa" | "credencial", brand, label, hint }`) es el empaque cerrado, que abre `tear(root, open, torn)` (la tira de la bolsa de Canal 99, que salió de `game.js`); sin él, los tazos abiertos. **Elegir 1 tazo del saldo final** es `pick: id`: cada tazo es un botón `data-pick` y `wire` llama a `on[pick](i)`. El sobre no usa `rewardReveal` (su revelado es 3D, `pour` y `spot`).
- **Sin CSS nuevo.** `runSheet` (`.hoja`, `.folio`, `.reglas`, `dl.filas`, `.proximo`, `.credencial-socio`, `.sello`), el `pick` (`button.premio`) y el contenedor `credencial` todavía no tienen estilos: los pone el CSS del Club en C3 (F10), con su tema.

### 2026-12-27 · M8a: el registro de modificadores, como quedó

M8a implementa el registro de §3.4 y pasa a él los escudos de Mandíbula y Pegatodo, sin cambiar un número (golden idéntico con el hash de estado, `npm run campaign` y `balance:quick` iguales a `main`). La decisión no cambia; el contrato quedó así:

- **`src/match/modifiers.js`** (puro): `HOOKS` (la lista de §3.4 con lo que dejaron las enmiendas M4 y M7), `problems(mod)`, `parse(ref)`, `use(ref, registry)`, `stack(encounter, { registry, rules, extraMods })` y `emitted(mods)`. Un modificador es `{ id, emits?, ...hooks }`. Una entrada del registro es el modificador o, si lleva opciones, una fábrica `(opts) → modificador`. Una referencia (en `encounter.modifiers` o en `extraMods`) es el id o `{ id, ...opts }`, así que un encuentro sigue siendo JSON. Un id que el modo no registra lanza al crear o reabrir la partida. Hasta M8f los hooks reciben `(m, …args, emit)`, sin `st`.
- **La lista de hooks.** Son los de §3.4 menos `onStep`, que la enmienda M4 partió en `onWall` y `pull`. Se suman `onAim`, `steady`, `launcher`, `offers`, `refill` y `result` (M4) y `shot`, `house`, `counted`, `points` y `onNext` (M7). Además de los hooks, solo se aceptan las llaves `id` y `emits`. `setup`, `lines` y `hud` están en la lista, pero todavía nadie los llama: el primer modificador que los use conecta a quien los llama, en el mismo PR. `test/modes.test.js` rechaza cualquier otra llave, en cada modificador registrado y en las reglas que todavía no son modificadores (`mode.rules`).
- **Orden.** Primero van las reglas del modo que todavía no son modificadores (`mode.rules`, porque su `init` arma `m.canal`), luego `encounter.modifiers` y al final `extraMods`. `createMatch` corre los `init` en ese orden, y `play(m)` del registro arma la misma pila para el motor. Una regla que sale de `rules` queda después de lo que se queda ahí. Si eso mueve una extracción o una escritura, el golden lo detecta.
- **Cómo se combinan los hooks del formato.** Hasta M7, con un solo objeto de reglas, ganaba la primera respuesta. Con varios modificadores, eso habría dejado mudo al segundo. Ahora `shot` se encadena (cada uno recibe el `n` del anterior), `house` corre en todos y basta un `true` (tiene efectos: Relámpago se gasta), `reach` suma los `add` y multiplica los `mult`, y `counted` y `holdsOpen` siguen igual (todos, y basta uno). `points` sigue siendo la primera respuesta. Dentro de `format.after`, el orden es siempre `shot` → `house` → `counted`, y cada hook corre en el orden de los mods (hay prueba). Con un solo objeto da lo mismo que antes. Los hooks del motor no cambian: `onSettle` encadena, `onContact` en `hit` se queda con la última explosión, y `onResolve`, `onNext`, `cpu`, `launcher`, `refill`, `result` y `pull` toman la primera respuesta.
- **`createMatch(encounter, { seed, first, table, stake, real, mods, registry, extraMods, ...ctx })`.** `stake = { player: [tazos], rival: [tazos] }`: si la pila es `from: "stake"` y nadie pasa `table`, la mesa es la de los dos lados intercalada (como `round()`), con una copia de cada pieza que lleva `owner` (0 o 1), que es lo que necesitan las `hands` del formato. Si quien llama pasa `table`, esa gana. Una pila `"borrowed"` no usa la apuesta. `extraMods` son referencias y corren después de las del encuentro. **Ni la apuesta ni los `extraMods` se guardan en `m`**, así que `m` conserva su forma. Al reabrir la partida, el modo los vuelve a dar con `mode.extras(m) → referencias` (nuevo en el registro). M8f puede guardarlos en `m.mods` si el Club lo necesita.
- **Escudos** (`src/modes/canal99/mods/shields.js`): `onContact` en `strike` (`struck`) y `onSettle` (`spare`, más el evento `shield`). **Está en los ocho programas, no solo en Mandíbula y en Tito**: `struck` y `spare` escriben `canal.hit` y `canal.broke` en todos los programas, y el golden calcula el hash de `m` entero. M8f, que mueve su estado a `m.mods.shields`, lo deja solo donde hay escudos. `setup` espera a que se parta `dress`, que marca la pila desde `shows.<ep>.shields`.
- **Pegatodo** (`mods/pegatodo.js`): un comercial y, por lo tanto, un `extraMod`. Lo inyecta la programación con `commercials(ep)` (`encounters.js`): **cada comercial que cabe en el programa**, no solo el que traes. La razón es que el comercial se usa en cualquier turno, y una partida guardada después ya no lo tiene en `tour.ad`. Cada uno espera a que `m.canal.ad` sea el suyo. `episode(t)` y `extras(m)` dan la misma lista. M8d agrega los otros cuatro a `COMMERCIALS` (`mods/index.js`).
- **Registro.** `modes.canal99` suma `modifiers` (`{ shields, pegatodo }`) y `extras(m)`. Las reglas (`match.js`) ya no rompen escudos ni pegan tazos, y declaran sus `emits` (`act`, `rewind`, `gift`, `spawn` y `charge-blast`). El test del contrato acepta los eventos del motor (`EVENTS`) más los `emits` de los mods de la partida, en lugar de una lista fija.

Verificación: `test/modes.test.js` agrega cinco casos: ningún modificador tiene hooks fuera de la lista; el registro por id, con fábrica y en orden, y un id sin registrar; `createMatch` con `stake` y `extraMods`; el formato con dos mods (`shot` → `house` → `counted`, encadenado, todos y suma y producto); y escudos y Pegatodo en Canal 99. `test/engine.test.js` abre el motor con `play(m)`. Golden idéntico (si se quita cualquiera de los dos modificadores, falla), `npm run campaign` y `balance:quick` iguales a `main` salvo el tiempo, y e2e `mobile.js`, `caracterizacion.js`, `carga.js` y `pausa.js` en verde.

### 2026-12-27 · M9: Theme y el escenario, como quedaron

M9 implementa §3.7 sin cambiar lo que se ve: las capturas de las ocho cortinillas (con y sin movimiento), su corte y la mesa, a 320×568 y 390×844, son idénticas byte por byte a las de `main`. La decisión no cambia; el contrato quedó así:

- **`src/modes/canal99/themes.js`** (era `cortinillas.js`) exporta `themes`, `{ [ep]: Theme }`. También conserva los sonidos de los comerciales (`commercial`, `spots`), que no son temas: se mudan cuando M8d parta los comerciales. `modes.<id>.themes` es ese objeto (antes, la lista de ids); `problems(encounter, { themes })` de `encounter.js` sigue recibiendo ids.
- **La forma `Theme`** la valida `problems(theme, { feels })` de `src/present/stage.js`. Todas las llaves son opcionales: `css`, `palette`, `floor`, `portrait`, `border`, `mark`, `intro`, `cut`, `sting`, `feel`, `motif` y `outro`; una llave desconocida es un error. Cinco ajustes a §3.7:
  1. **Las llaves de arte son la ruta completa del WebP** (`"assets/canal99/floors/pancho.webp"`), la misma llave que el build da a un `import` y que `imagen(llave)` usa desde M12. No es la forma corta del ejemplo (`"club/floors/coleccionista"`).
  2. **`intro` lleva `words` y `frame`.** Es lo que `dress` hacía a mano para Canal 99 (el título partido en palabras y la capa `.tele` con EN VIVO y el 99), ahora como dato. El Club no usa el marco de tele.
  3. **La firma por evento.** `motif.on[evento]` es un cue (una cadena) o `{ cue, sting?, feel? }`. Con la forma larga, el evento también hace sonar o vibrar algo (ADR 0002: un patrón que ya exista).
  4. **`palette`** se aplica como variables `--tema-<llave>` donde se viste (la cortinilla y el corte).
  5. **Los techos `ENTRADA` (800 ms) y `CORTE` (450 ms) pasan a `stage.js`**: son del contrato y ya no de Canal 99. `largo(sting)` también.
- **`motif.on` solo acepta `MOTIF_EVENTS`** (`turn`, `round-end`, `early` y `end`). Lo comprueban `problems` y el test de contrato (`test/modes.test.js`, para cada tema de cada modo del registro).
- **El escenario.** `createStage({ floor, sting, feel, mount, doc })` devuelve `{ intro, cut, cover, clear, play, on }`:
  - `intro(panel, theme)` viste la cortinilla con la clase `cortinilla <css>`, el piso (`--piso`), la paleta, el título y el marco, y suena el `sting` y el `feel` con `ui: true`. Si el tema no tiene `intro`, no hace nada (la cortinilla de siempre).
  - `cut(el, theme, panel)` le quita el vestuario a la cortinilla y muestra el corte. `cover(el, css, ms)` muestra otra capa en el mismo lugar (el regreso del corte comercial) y **comparte el reloj**: un corte nuevo la reemplaza, como pasaba con `corteTimer`.
  - `clear(el)` lo llama `screen()` en cada pantalla.
  - `play(theme)` monta, al armar cada mesa (`reset()`), un `i.motivo-mesa.<css>` antes de `#tv`: sobre la mesa, bajo el encabezado, `aria-hidden` y con `pointer-events: none` en línea. Si el tema no tiene `motif` ni `outro`, lo quita.
  - `on(type, data)` recibe **todos** los eventos del motor (`heard` en `game.js` los reenvía) y solo reacciona a los de `motif.on`. Pone `data-cue` y lo reinicia para que la animación vuelva a correr. Al `end` pone `data-outro`: `win` si `winner` es 0, `lose` si es 1, y nada si hay empate.
  - `look(themes, id)` busca el tema sin heredar de `Object.prototype`. `styles(modes, doc)` agrega una vez, al final del body, el CSS que declara cada modo.
- **`play(m)` del registro devuelve también `theme`**: el `Theme` que nombra el encuentro, o `null`. **El piso de la mesa sale de `theme.floor`** para cualquier modo (antes, solo si había `m.canal`). `floors` de `art.js` va por llave, y el estudio de Tito sigue en `game.js`. **Tito tiene tema, solo con su piso**: su encuentro ahora dice `theme: "tito"` (antes, `null`). Como el tema no tiene `intro` ni `cut`, su cortinilla sigue siendo el show en vivo.
- **El CSS de un modo: `mode.css`**, una cadena en su `src/modes/<id>/`. La regla `modes` permite `c-<id>` dentro de la carpeta de su modo, así que **el Club no toca `index.html` ni su línea base**. Canal 99 no lo usa: su CSS sigue en `index.html`, y moverlo es trabajo de F10.
- **Un tema del Club en C4, solo con datos y su CSS:** `src/modes/club/themes.js` con `{ coleccionista: { css: "c-coleccionista", floor: "assets/club/floors/coleccionista.webp", intro, cut, motif: { on: { turn: "barrido", "round-end": "pulso" } }, sting, feel, outro }, … }`. En `src/modes/club/index.js` van `themes` y `css` (los selectores `section.c-<id>`, `#corte.c-<id>` y `.motivo-mesa.c-<id>[data-cue="…"]`), y cada encuentro nombra su `theme`. Lo de M12 sigue igual: `llaves: /^assets\/club\//` para que el piso entre al paquete. El piso ya se resuelve por su llave: `ground(llave)` de `game.js` toma los de Canal 99 de `art.js` y crea los demás con `imagen(llave)` la primera vez. Por eso la llave tiene que estar en un paquete: una llave que no está en ninguno hace fallar `imagen`.

Verificación: `test/themes.test.js` (era `cortinillas.test.js`: las mismas afirmaciones sobre la forma nueva, más cada tema sin `problems`, la clase, el marco, el piso por llave con su archivo en disco y Tito solo con piso); `test/stage.test.js` (un examinador de mentira, con la forma de §3.7, pasa solo con datos; los errores se nombran; el motivo rechaza `contact`, `capture`, `throw`, `miss` y `blast`, y cada `MOTIF_EVENTS` es un evento del motor; `intro`, `cut`/`cover` con su reloj, `play`/`on` con cue, firma y remate, y `styles`, sobre DOM falso); `test/modes.test.js` (cada tema de cada modo y `play(m).theme`). Capturas antes y después idénticas (96, fuera del repo); e2e `mobile.js` (la cortinilla y el corte de Pancho, movimiento reducido), `caracterizacion.js`, `pausa.js` y `carga.js` en verde.

### 2026-12-27 · C1: el Club sin pantalla, como quedó

C1 implementa el Club como datos más sus módulos (`src/modes/club/`), sin pantalla ni cambio visible: nada lo abre desde el juego (la invitación es C2 y el expediente C3). Golden de calle y Canal 99 idéntico, `balance:quick` igual a `main` y ningún guardado cambia de forma. Las decisiones A y B de §6 las cerró el PO el 27-dic (apuesta total con un tazo del examen, `budget` de 6 tiros con `leftover: "owner"`, lanzador de la casa, el rival pone el doble con mínimo 2, cuatro examinadores en orden fijo, elegir un tazo del saldo al aprobar más membresía y Eclipse, salir y continuar, reintento inmediato con semilla nueva, sin poderes, muerte súbita y una hoja entre pruebas). El contrato quedó así:

- **Módulos.** `config.js` (todo lo ajustable: orden, formato, tazo inicial, lanzador de la casa, apuesta, rareza, estilo y lanzador de cada examinador, sus reglas con opciones y las recompensas), `encounters.js` (los cuatro `Encounter`, con su regla en una frase en `opponent.tag` y en `rules`), `mods/` (una regla por examinador), `match.js` (las reglas de la casa, `of`, `trial`, `setup` y `outcome`), `run.js` (el intento) y `save.js` (el slot). `mode.save = { version, init, steps, fill }`; `fill` completa un slot viejo campo por campo (es la `normalize` del modo).
- **La marca de modo.** Una prueba del Club lleva `m.mode` (el id del Club) y `m.enc` (su examinador): la forma que §3.10 da a `active` al final de M8f, pero solo en partidas nuevas del Club. Las escribe el `init` de las reglas de la casa (`mode.rules`, que corre primero). **El `of` de la calle ahora descarta toda partida con `mode`**, además de las que traen `m.canal`; las partidas de la calle y de Canal 99 no traen ese campo (revisado en los fixtures), así que su forma no cambia. Se descartó un campo `m.club` (otro nombre por modo, como `m.canal`) porque `mode` es el destino de M8f. **La partida no vive en `state.active`**: va dentro del intento (`state.progress.club.run.match`). Así `game.js`, que retoma `state.active` como calle o Canal 99, nunca ve una prueba del Club.
- **Lo que la partida necesita del run está en ella.** La apuesta va en la mesa (cada pieza con `owner`), y la regla de cada examinador guarda su estado en `m.mods.<id>` (la forma de M8f) con el azar sembrado por `createMatch` (el volado de Fortuna lleva su propio cursor). El Club no inyecta `extraMods` (el aspirante no tiene poderes), así que no define `extras(m)`.
- **Las reglas de los examinadores**, una frase cada una, con hooks de la lista: El Coleccionista, `fundas` (`init`, `onContact` en `strike`, `onSettle`): sus tazos raros (holo, jumbo o metálico) vienen en funda y el primer golpe directo solo rompe la funda. Madame Fortuna, `volado` (`house`): cada turno que se gastaría se echa a la suerte y, si sale ala, no se gasta (para los dos lados). Don Quebranto, `quiebre` (`onNext`): cada tiro tuyo en blanco le da tu tazo más alto de la mesa (nunca el último tazo de la mesa: la mesa vacía la cierra el formato). El Número Cero, `vacio` (`result`): si Cero gana la prueba, te vas en cero; si ganas o empatan, se liquida como siempre. Esta regla es la que permite el gate: con `leftover: "owner"` y pools grandes, conservar al menos un tazo es casi seguro, así que la última prueba pide ganarle.
- **El run** (`run.js`, la forma de §3.6 con el estado `s` en lugar de `p`, porque `grant` y `emit` necesitan el estado completo): `begin` (o el intento en curso), `between` (la hoja entre pruebas: saldo, próximo examinador, su regla y `rules` hasta que `seen(s, "rules")` la marque en `once`), `encounter`, `rivalStake` (el doble, al menos 2, de `rollAs` del catálogo de sobres con los pesos de rareza del examinador, de la semilla del intento), `match` (la prueba a medias o una nueva), `commit` (→ `"next" | "fail" | "complete"`, o `null` si no hay qué liquidar: llamarlo dos veces no hace nada), `rewards`, `choose`, `quit` (rendirse es reprobar) y `nodes`. El pool es `[{ id, k, holo?, play: true, tid }]`, sin `uid`.
- **Recompensas.** Al aprobar: `run:complete` al bus (cuenta `runs.club`), la membresía una sola vez (`member`, con número = folio y fecha del primer aprobado; en aprobados posteriores se conservan), el rango por el récord (`best`, el saldo final más grande; umbrales en `REWARD.ranks`) y `REWARD.pick` tazos del saldo por `grant` con llave `club:pick:<folio>`. **El tazo Eclipse queda como deuda** (`member.eclipse = { from, finish, paid: false }`), no como `grant`: M3 ya permite la toma B en la llave de arte, pero el catálogo (`collection.js names`) no tiene diseños del Club, y una pieza con un id fuera de `names` la borra `normalize()` como «tazo ilegible». C5 agrega los diseños, entrega la deuda con `grant(s, [tazo], "club:eclipse")` y marca `paid`.
- **Guardado.** El slot del Club (`state.progress.club`, v1) **nace al entrar al Club**, no en la carga: mientras nadie lo juegue, ningún guardado cambia de forma ni pide respaldo. `src/save.js` (`slots`, después de `progress`) migra con `steps` y completa con `fill` los slots que ya existen, conserva intacto uno del futuro o de un modo que el código no conoce, y quita y avisa uno ilegible. No sube la versión global: v4 sigue, y v5 queda libre para M8f y M11. M11 puede decidir crear los slots en la carga.
- **Simulador y gate.** `npm run club` (`tools/club.js`) juega intentos completos sobre el motor con las manos de `tools/campaign.js`, apuntando al borde del tazo más alto; al aprobar, el aspirante se lleva su tazo más raro. El gate pide la aprobación del Club por perfil en los rangos del PO (novato 5–15 %, aprendiz 30–50 %, experto 75–90 %) y que cada prueba sea superable. Es determinista y lento (las mesas del experto llegan a 57 tazos), así que corre en CI solo en push a `main`, con 100 intentos por perfil. `package.json` nombra `"club"` (el script): excepción en `modes.baseline`.

Verificación: `test/club.test.js` (el invariante del álbum en un intento reprobado, uno rendido y uno aprobado, sin física y en la física real; membresía, récord, Eclipse y premio una vez aunque se recargue o se repita la elección; la recarga después de cada tiro da la misma partida y el mismo intento que jugar de corrido; la marca de modo; la apuesta; la hoja con reglas una vez; el slot con `init`, `fill`, migración, dañado y del futuro; cada regla; y el golden del Club, `test/fixtures/golden/club.json`). `test/modes.test.js` con el Club registrado (cada encuentro con tres semillas; una muerte súbita sin mesa es empate, y una mesa chica puede cerrar antes de su primera ronda) y el contrato de `save`. Golden de calle y Canal 99 idéntico, `balance:quick` igual a `main`, e2e `mobile.js`, `caracterizacion.js`, `carga.js` y `pausa.js` en verde.

### 2026-12-27 · M8b–c: los modificadores de los programas, como quedaron

M8b y M8c pasan a modificadores el rebote de Rocco (`bank`), la gravedad de Itzel (`gravity`), el imán de Nina (`magnet`), Vicky (`vicky`), las torres de Mugre (`towers`), las copias del Profesor (`copies`) y la carga de Gallo (`charge`), sin cambiar un número (golden idéntico con el hash, `npm run campaign` y `balance:quick` iguales a `main`). La decisión no cambia. Lo que precisa el contrato:

- **`setup(table, { ep, seed, rule })`**, no `(table, opts, rng)`. Lo llama `canal.js dress()` con la pila nueva de cada partida y de cada recarga, y cada mod de la partida la marca. `rule` es la regla que la marca (la de la manga, en Tito). Un mod que sortea abre su propia caja desde `seed`: los escudos usan la de siempre (`seed ^ 0x2545f491`), así que una recarga da la misma pila.
- **El tiro del anfitrión es un modificador, `host`, el último de cada encuentro.** `cpu` toma la primera respuesta, y las reglas del modo corren antes que todos. Así, una regla que le gasta el turno al anfitrión (la carga de Gallo: `false`) contesta antes de que el anfitrión tire.
- **El reloj del programa** (`canal.turns`, el de las Chicas y el Profesor) se queda en las reglas (`match.js`, `counted`). Las reglas corren primero, así que los mods que lo leen (la chica que manda, la ronda del Profesor) lo ven ya movido.
- **Orden de escrituras:** en Tito, `charge` va antes de `bank`. En un `hit` y en el `shot` corren como siempre: se gasta la carga y luego se dobla y se reinicia la pared. Las llaves de `m.canal` que crea `start` (`turns`, `used`, `undo`, `bonus`, `charge`, `armed`, `mp`, `copies`) se quedan en `start` hasta M8f: moverlas a un `init` por mod cambiaría el orden de las llaves y el hash.
- **Los delegados de `canal.js`** (`resolve`, `throws`, `reach`, `settled`, `tally`) y `dress` usan la pila entera del programa, que instala `encounters.js` (`install(ep → mods)`). Importarla desde `canal.js` sería un ciclo.

### 2026-12-27 · M8d: los comerciales, como quedaron

M8d pasa a modificadores a Dinamita, Rayos X, Relámpago y Rebobín, que se suman a Pegatodo como `extraMods` que inyecta la programación. No cambia ningún número: el golden da idéntico con el hash, y `npm run campaign` y `balance:quick` dan iguales a `main`. La decisión no cambia. El contrato se ajusta en un punto:

- **`onThrow(m, who, intent)`**, con la intención del tiro. Los `extraMods` corren después de todo lo demás, y la cinta de Rebobín (`onAim`) tiene que guardar la mesa de antes de que Tito anote tu tiro. Por eso lo que oye Tito pasó de `onAim` a `onThrow`, después del temblor. `remember` no usa el azar, así que no se mueve ninguna extracción.

### 2026-12-27 · M8e: Tito y las líneas, como quedaron

M8e pasa a un modificador (`tito`) las mangas de Tito con el plan del sábado y sus comentarios, y conecta `lines`. No cambia ningún número: el golden da idéntico con el hash, y `npm run campaign` y `balance:quick` dan iguales a `main`. La decisión no cambia. Así quedó el contrato:

- **`lines(m, event, rng) → línea | null`.** `say()` es uno solo (§3.3): pregunta a los mods del encuentro en su orden, y la primera línea gana. Si ninguno contesta, habla el `Opponent` (`speak`). Tito comenta tu lado y cada chica habla con su voz desde su mod.
- **El plan viaja en el `ctx` de `createMatch`** (`review`). El `init` del mod lo guarda en el estado de la partida, y la regla de cada manga la lee cualquier mod con `rule(m)`. El formato `mangas` sigue siendo de Tito solo (§3.3).

### 2026-12-27 · C3: el expediente y la mesa del Club, como quedaron

C3 abre el Club en el navegador: el expediente, las hojas y las cuatro pruebas sobre la mesa de siempre, detrás de `?club` en la URL hasta la invitación (C2). Golden de calle y Canal 99 idéntico y `balance:quick` igual a `main`. La decisión no cambia; el contrato se amplía así:

- **`introScreen(view, kit)`** se suma a `src/ui/screens.js`: la ficha de una prueba antes de entrar, `{ title, kicker, portrait, quote, rule, how, stake: [{ label, items, tone }], cta, actions, tone | theme }`. `cta` va primero, en dorado. Como las otras pantallas, es pura y la pinta `paint`.
- **El shell de un modo con partidas propias** (`mode.shell(host)`, el del Club en `src/modes/club/hub.js`). `game.js` le da `state`, `save`, `paint`, `panel`, `kit`, `turnReady`, `say`, `feel`, `home`, `table(m)` (pone o quita la partida de la mesa), `notice` y `back`, y le pregunta en cada punto: `foe(m)`, `launcher(m)`, `line(m, evento)`, `hud(m, named)`, `heard(tipo, d)`, `settled(res, silent)`, `pause()` (`null`: ya no hay pausa, la hoja sale de una vez), `owns(m)`, `live()`, `resume()`, `open()` y `visible()`. Cada respuesta es `null` para una partida que no es del modo, así que la calle y Canal 99 siguen por su camino. Es un puente hasta M8f, que debería absorberlo cuando `play(m)` traiga el modo.
- **`run.live`** (en el intento, no en la partida): la prueba estaba en la mesa. El arranque la retoma (`home()` → la puerta del Club → `resume`); salir y seguir después la pone en `false`. La partida se guarda en `turnReady` (después de `ready()`) y nunca entre que un tiro se asienta y el turno siguiente.
- **`assets.arranque: false`** (opcional en `mode.assets`): el paquete del modo no lo espera el arranque con guardado. `tools/build.js` escribe en el manifiesto `arranque` (los diferidos que sí espera) y el cargador lo usa en lugar de `diferidos`. El Club activa `llaves: /^assets\/club\//`, y su `usa` es la calle y el Club (`tambien`), porque sus fichas y el saldo muestran tazos del catálogo.
- **El tema base del Club** (`themes.js`, `admision`: solo el piso). Los cuatro encuentros lo nombran hasta C4. `ground(llave)` repinta la mesa cuando un piso de un paquete tardío termina de llegar.
- **`STAKE.rivalMax`** (`config.js`): la apuesta del examinador es el doble de la tuya, al menos `min` y a lo más `rivalMax` (5). Medido en Playwright a 390×844 con la CPU a 4x: la mesa de 57 del experto daba p95 166.7 ms y la torre tapaba el HUD; con el tope, la mayor del gate es de 16, a p95 16.8 ms. Para que el gate siga en rango, el estilo de Cero pasa a `0.2 · 0.4–1 · 0.5–1` (gate: 8 % · 31 % · 87 %). El PO lo aprobó el 27-dic. Con saldos más chicos, los rangos se recalibran (`REWARD.ranks`: suplente 1, titular 5, vitalicio 10, de honor 12): de los expertos que aprueban, ~12 % de honor y ~38 % vitalicio.

Verificación: `test/club-view.test.js`, `test/club.test.js` (golden del Club regenerado con el tope), `test/e2e/club.js` (semilla fija: un intento aprobado y uno reprobado, la recarga en pleno vuelo, salir y seguir, rendirse y reintentar), `carga.js` (con guardado el arranque no espera el Club y su puerta sí), e2e `mobile.js`, `caracterizacion.js` y `pausa.js` en verde, y capturas de cada pantalla a 320×568 y 390×844.

### 2026-12-27 · C5: la iniciación, la credencial y el Eclipse, como quedaron

C5 paga la deuda de C1: aprobar el Club entrega su tazo especial con el acabado Eclipse, una sola vez por cuenta. Golden de calle y Canal 99 idéntico; el del Club cambia solo en lo esperado (`paid`, el tazo en `added` y el hash del slot). La decisión no cambia; el contrato se precisa así:

- **El tazo del socio es del catálogo, no del modo.** `collection.js` agrega `names[57]` (`MEMBER`, «El Número Cero») en una familia propia, «El Club» (`roster[7] = [57]`), siguiendo la convención de los exclusivos (≥ `PACKED`: ningún sorteo lo alcanza, ni sobres ni rivales ni la apuesta de un examinador) y la de las ediciones (una pieza `safe` que no se arriesga, como el recuerdo de Canal 99). Así `normalize()` lo respeta sin excepciones. Se descartó un id fuera de `names` con una lista blanca en `save.js`: el catálogo es el único lugar donde vive un diseño. Un solo id, y no uno por examinador, porque hoy hay un solo premio (`member.eclipse.from` es el último examinador); los otros tres son append-only cuando el PO decida recompensas de repetición (§6 B8). Hasta tenerlo, el diseño y su familia no salen en el álbum (`albumSlots`, `catalog`, `shownFamilies`): el Club sigue siendo secreto.
- **El acabado es del diseño; la toma, de la llave.** `twoTake(id)` → `"lenticular" | "eclipse" | null`. Eclipse usa la toma B de M3 (`c57@b`), la misma que el lenticular, como pedía §4 («se comparte la toma B»): no hizo falta otra entrada en `TAKES`. El render se distingue por el diseño: `discs.js` pone el uniforme `eclipse` y `finishes.js` dibuja, con la misma fracción (`slide`), una sombra redonda que cruza la cara con borde de tinta, corona amarilla y penumbra, en lugar de franjas. El control es de cada acabado (§4): en la mesa, la inclinación (`updateLens`, como el lenticular); en la vitrina, arrastrar (CSS `.lent.eclipse`, sin giroscopio); en las hojas del Club, tocar o arrastrar, y con movimiento reducido, tocar sin barrido. El prototipo se validó en #acabados (fila propia junto al lenticular) antes de las pantallas.
- **Arte fuera del paquete del Club.** Las dos tomas y el reverso de la familia los importa `art.js` y van en `inicio`: el álbum los muestra sin la puerta del Club (`arranque: false`). El `PAQUETE` del Club los excluye de `grupos` y `llaves`, con las caras de los otros examinadores (sin tazo, fuera de todo paquete). La toma A entra a `fronts` después de la lista que lee `tools/masks.py`: un tazo de plástico no necesita máscara y el atlas no se regenera.
- **`grant` una vez, desde dos lugares.** `run.pay(s, p)` entrega con la llave `club:eclipse` y marca `member.eclipse.paid`. Lo llama `approve` (en `commit`, guardado antes de pintar) y `slot(s)`, que corre al entrar al Club: un perfil con `paid: false` (aprobó antes de C5) cobra ahí, con la fecha de su aprobado. La llave del ledger cubre una pestaña que guardó el tazo sin `paid`; `paid` cubre un estado sin ledger (las cuentas de `tools/club.js`). **No se cobra en la carga:** `save.js` no llama a `grant` (emitiría `tazo:added` a mitad de `normalize`). El slot no cambia de forma (`paid` ya existía), así que no hay paso de guardado ni toca la versión global (v5 sigue libre para M8f).
- **La iniciación es la hoja de C3 más CSS** (`src/modes/club/socio.js`): APROBADO perfora la credencial, imprime el número y la mete a la carpeta; luego se revela el tazo (`rewardReveal` con `lenti`) y se elige el del saldo. La credencial se consulta desde el expediente (una página del modo, como el hub, §3.8). Nadie firma: quien expide está tachado.
- **`finishName`** pasó de `game.js` a `src/ui.js` (lo usan la calle, el álbum y el Club con `takeNames`). `game.js` bajó 3 líneas.

Verificación: `test/club.test.js` (Eclipse al aprobar, una vez; la deuda al entrar y no al cargar, recargando y aprobando otra vez; la llave sin `paid`; el catálogo, ninguna otra fuente y el secreto del álbum; golden), `test/club-view.test.js` (la escena y la credencial), `test/artkeys.test.js` (`c57@b`), `test/finishes.test.js` (#acabados con el Eclipse), `test/modes-assets.test.js` y `test/e2e/club.js` (aprobado completo con el Eclipse en el álbum y su arrastre, recargar sin duplicar, y la deuda que se cobra al entrar). Golden de calle y Canal 99 idéntico; `check:repo -- --bundle` dentro del tope.

### 2026-12-27 · M8f: el estado de la partida, como quedó

M8f saca la partida de Canal 99 de `m.canal`. Los resultados no cambian: el golden da idéntico en ganador, tiros, volteos, comerciales, mangas y tazos ganados. Solo cambia el hash de estado, a propósito (el diff va en el PR). La decisión no cambia. Así quedó el contrato:

- **La forma de `active` y de `canal.parked`** es la de §3.10: `{ mode: "canal99", enc, fmt, mods, table, won, turn, … }`. `m.fmt` lleva los contadores del formato y la caja (`box`, `shots`, `free`, `run`, `runner`, `capped`, `duel`, `tied`, `tb`, `early`, `winner`) y, en `mangas`, la serie (`series`: manga, tiros, puntos y mangas). `slot(m)` es `m.fmt` siempre. `m.mods[id]` es el estado de cada mod, que crea su `init`: `canal99` (las reglas: `tour`, `seed`, el comercial al aire `ad` y el reloj `turns`), `shields`, `towers`, `bank`, `charge`, `copies`, `vicky`, `tito` (el `plan`, `sides` y `gesture`), `refresco` y `rebobin`. Los demás no tienen estado.
- **Los escudos van solo donde hay escudos** (Mandíbula y Tito), como pedía M8a: ya no escriben en una llave común.
- **Guardado v4 → v5**, no 3→4: M6 tomó la v4 y C1 no subió la versión. El paso es el `reshape(m)` de cada modo (`src/modes/canal99/reshape.js`), que corre sobre `active` y `canal.parked`. Lleva cada campo de `m.canal` a su lugar, solo para los mods que trae el programa, y lo mismo dentro de las copias que guardan Vicky y Rebobín (también son partidas). Una partida que no es de Canal 99 (la calle, el Club) no cambia. `upgradeTito` lee la forma nueva.
- **Fixtures:** `test/fixtures/saves/v4-a-medias-*.json` traen un programa a medias de cada show y Tito en cada manga, en la mesa o en `parked`, jugados sobre M8e. El test los migra y compara contra la misma partida jugada hoy hasta el mismo tiro: tiene que dar igual, campo por campo.
- **El Club no cambia:** ya tenía esta forma. La calle reconoce su partida porque no trae `mode`.

### 2026-12-27 · M11: la progresión de Canal 99, como quedó

M11 lleva la cuenta del canal a su slot y la programación a un `RunDefinition`. No cambia ningún resultado: el golden de los programas da idéntico con el hash, el del sábado da idéntico en programas, bitácora y premio, y `npm run campaign` y `balance:quick` dan iguales a `main`. Solo cambia el hash de la cuenta del sábado, a propósito (la cuenta tiene otra forma). La decisión no cambia. Así quedó el contrato:

- **`state.progress.canal99`** es el `state.canal` de antes, tal cual, con `v: 1` y `flags` (`told`, la tarjeta que enseña el primer programa: el tutorial del canal, que antes era `canal.told`). `mode.save` (`src/modes/canal99/save.js`) trae `version`, `init`, `steps` (ninguno todavía), `fill(p, s)` y `adopt(d)`. El slot nace al sintonizar (`canalOf`), como antes `state.canal`. `slotOf` solo lee.
- **Guardado v5 → v6, global.** Mover `state.canal` de lugar no cabe en los pasos del slot: un código de antes leería un v5 sin `state.canal` como una cuenta sin Canal 99 y lo pisaría. Con v6, ese código lo ve como un guardado del futuro y no lo toca (§3.10, riesgo de revertir M8f o M11). El paso 5 llama al `adopt` de cada modo. Desde aquí, lo del canal cambia por `steps` del slot, sin subir la versión global.
- **`upgradeTito`** pasa a `canal99/save.js` y corre en `fill(p, s)` (`slots` ahora le pasa el guardado entero, porque la partida en la mesa está en `state.active`). `src/save.js` ya no importa `canal.js`.
- **`RunDefinition`** (`src/modes/canal99/run.js`, `modes.canal99.run`): `start`, `nodes`, `encounter`, `between` y `choose` (el corte comercial), `commit` (`"next" | "retry" | "fail" | "complete"`), `rewards` y `view`. Delega en `tune`, `episode`, `due`/`offer`/`tuneIn`, `advance`, `lose` y `award`. Las funciones del canal necesitan el guardado entero (el álbum: `grant`), así que llega en `ctx.s`. `tools/campaign.js saturday` juega el sábado sobre él. `game.js` todavía llama a `canal.js` directo: pasarlo al shell es trabajo del hub.

### 2026-12-27 · C4: `onNext` reconstruye sin cambiar el cierre (Quebranto)

Bug de `main` (PR #147): si el último tiro de la prueba de Don Quebranto salía en blanco, `quiebre` sacaba un tazo de `m.table` en `onNext` sin que el mundo se armara de nuevo (el formato ya había dicho `"end"` y `"rebuild"` habría reabierto la prueba). `game.js` dibuja `m.table[i]` por cada `world.pieces[i]` y tronaba en `artKey`. La decisión no cambia; el contrato se precisa así:

- **`"rebuild"` desde `onNext` arma el mundo desde `m.positions` y respeta lo que dijo el formato** (`"go"`, `"refill"` o `"end"`). Desde `onResolve` sigue como en M4: se lleva el tiro y la mesa sigue (`"go"`). En los dos casos no hay ofertas. La copia del Profesor solo responde con `"go"`, así que Canal 99 no cambia.
- **Invariante:** después de `settle()`, cada pieza del mundo tiene su tazo (`world.pieces.length === m.table.length`). Un mod que toca `m.table` deja `m.positions` y pide `"rebuild"`. `tools/club.js` lo revisa en cada tiro (el golden y el gate del Club pasan por ahí) y `test/engine.test.js` en los ocho programas de Canal 99, con sus comerciales y Vicky.
- **`quiebre` en dos tiempos:** en `onResolve` (devuelve `null`, el tiro sigue su curso) el tazo cambia de montón y `m.positions` queda sin él, así que el formato decide el cierre anticipado, el último tiro y el desempate con el quiebre ya contado; en `onNext`, `"rebuild"`. Antes se contaba después de decidir: un 1–0 en el último tiro cerraba como victoria y la hoja quedaba 1–1. Ahora ese 1–1 va a muerte súbita, y el cierre anticipado llega en el mismo tiro del quiebre (antes, el examinador ya ganador tiraba una vez más y a veces volteaba otro tuyo). Golden del Club idéntico (ningún caso pasa por ahí). En `npm run club`, 29 de 300 intentos cambian en Quebranto: el ganador es el mismo en todos, con un tiro menos del examinador y a veces un tazo más de saldo; el azar compartido mueve lo que sigue (novato 8 → 5 %, aprendiz 31 → 30 %, experto 87 %, los tres en rango).

### 2026-12-27 · C2: la invitación, como quedó

C2 implementa §3.9 para el Club y lo abre a los jugadores. Golden de calle, Canal 99 y el Club idéntico y `balance:quick` igual a `main`; **no cambia la forma del guardado** ni su versión: el buzón (`s.inbox`) existe desde M6. La decisión no cambia; el contrato quedó así:

- **`src/progress/conditions.js`** (el que M6 dejó para C2): `met`, `entry`, `status`, `check(s, cond, now)`, `deliver`, `open` y `watch(conds)`. Una condición es `{ id, any: [{ stat, gte }], unless?(s), deliver }`; `unless` es nuevo (el Club: un socio no se invita). `watch` se suscribe a los tres eventos que mueven un contador (`EVENTS`) y lo llama el registro (`src/modes/index.js`) con el `unlock` de cada modo: el bus ya contó, así que se lee el dato definitivo. Como el bus, no crea campos: sin `s.stats` o `s.inbox` no encola. La entrada lleva además `delivered` y `opened` (las fechas); un estado desconocido cuenta como `pending`.
- **`mode.unlock`** del Club (`unlock.js`): los umbrales en `config.js` (`INVITE`: `runs.canal99` 1, `matches.won` 10, `designs.new` 10; decisión del PO), la primera basta y varias dan una sola entrada. `deliver: "after-result"` lo cumple el shell, no el bus.
- **El punto seguro es el inicio.** `game.js home()` pregunta al shell (`club.mail()`) después de retomar la mesa, una prueba del Club y el premio de Canal 99 sin abrir; nada más llama a `mail`. `mail` también evalúa (un perfil de antes de C2 que ya cumplía no recibe nada en la carga, `save.js` no emite ni encola, sino en su primer inicio, con la pantalla de carga ya fuera) y solo pinta con `ready` del Club (§3.11). Se guarda `delivered` antes de pintar y `opened` antes de animar; recargar en cualquier punto no la pierde ni la repite. Entregada sin abrir, sale sola una vez por sesión y queda en «Jugar».
- **La carta** es de su modo (§3.8, §4: «no hay un gesto genérico de apertura»): `src/modes/club/carta.js`, una página pura (`page(kit, { open })`), el gesto sobre el DOM (`wire`) y su CSS. Comparte con el sobre la sensación y el sonido, no el código: el arrastre con umbral y retorno no se extrajo, porque `tear` es horizontal, por proporción y sin estado de tensión.
- **Acceso:** `shell.menu()` (la entrada de «Jugar») y `shell.visible()` = carta abierta o `?club` (flag de desarrollo y e2e, documentado en el HANDOFF). El host suma `con` (las puertas de `src/activos.js`, que ahora traen `ready()` y `precarga()`) y `sound`.
- **§3.11, ajuste: un paquete puede no precargarse para todos.** `mode.assets.precarga: false` (el Club). `tools/build.js` escribe en el manifiesto `aPedido` (el cargador no los baja tras el primer cuadro) y en `sw.js` `OPCIONALES` (no se precachean al instalar; se guardan cuando el juego los pide y pasan de una caché vieja a la nueva sin bajarse). `con.<id>.precarga()` los suma al final de la precarga: el Club lo pide con una carta pendiente o entregada, o siendo socio. Así el Club sigue funcionando sin red después de pedirse una vez, como pedía §3.11, sin que todos bajen 2.27 MB.

Verificación: `test/invitacion.test.js`, `test/e2e/invitacion.js` (nuevo en `test:e2e`) y `test/e2e/carga.js` (sección 5); golden de calle, Canal 99 y el Club idéntico; `balance:quick` igual a `main`; e2e `mobile.js`, `caracterizacion.js`, `pausa.js`, `carga.js` y `club.js` en verde; capturas de la carta (cerrada, gesto y abierta) a 320×568 y 390×844 fuera del repo. Con C2 se retiró la guía temporal `docs/preproduccion/club-integracion.md` (ADR 0003, `markdown.temporary`); lo vigente pasó al HANDOFF (§4.1).

### 2026-12-28 · Canal 99 tiene su shell

La decisión no cambia; se completa lo que M11 dejó al hub. `modes.canal99.shell(host)` (`hub.js`) lleva sus pantallas sobre `run`, y `modes.canal99.live(host)` (`live.js`), el programa en la mesa. `modes.calle.shell(host)` (`calle/hub.js`), las de la calle. game.js busca qué shell es dueño de la partida (`owns(m)`) y le pregunta en los mismos puntos: `foe`, `line`, `heard`, `settled(res, silent, m)`, `pause(m)`. Un modo no importa `src/mastery.js` ni `src/ui.js` (leen el registro): recibe `ended(m, outcome)` en su `host`.

### 2026-12-28 · La entrada de cada modo al inicio

La decisión no cambia; `shell.menu()` pasa a `shell.entry()`, igual en los tres modos: `{ group, ongoing, card?, rows }`, o `null` si el modo todavía no se muestra (el contrato completo, en `src/ui/home.js`). El inicio ordena por `ongoing` y pinta; no conoce modos. Canal 99 declara `css` con su identidad en el inicio. §3.11: el Club pide su paquete en segundo plano también con un intento en curso, para el retrato de su tarjeta.

Verificación: `test/home-screen.test.js` (con un tercer modo de prueba), `test/e2e/inicio.js` y `test/e2e/carga.js` (4d).

### 2026-12-29 · `onAim` puede corregir el tiro

La decisión no cambia. `onAim(m, intent, who, pieces)` recibe también las chapas como están en la mesa y puede cambiar el `intent` (`x`, `z`, `tilt`, en el marco de la cámara) antes del temblor. Lo usa Rayos X (`mods/rayos.js`): si el tiro va cerca de la marca lo lleva a ella, y solo entonces `steady` quita el temblor. Lo que se guarda en `pending` ya va corregido, así que un tiro repetido al recargar cae igual. La mesa y el tiro piden la marca a la misma función pura (`marca.js`).

## Enmienda · Examen del Club v2 (27 dic 2026)

La liquidación en `run.commit` exige saldo positivo y al menos un volteo del aspirante por mesa. Se suman marcador y desempate. En las primeras tres mesas se admite perder por puntos. Ante Cero solo se admite la victoria. El saldo de un intento reprobado puede ser positivo y queda en el historial. La colección permanente permanece intacta.

Cero fija la precisión al iniciar la prueba. Con siete piezas propias o más se guarda `fullStake` en la partida y se aplica la variante de puntería precisa. Con menos piezas se emplea la variante normal. Las partidas antiguas sin esa marca usan la variante normal. Las pruebas liquidadas no se vuelven a evaluar. En la muestra determinista de 100 intentos por perfil, las aprobaciones fueron 9, 34 y 78 para novato, aprendiz y experto. El simulador registra el veredicto del motor para cada mesa.

El sello de primera iniciación se guarda en `once` antes de pintar la ceremonia. La entrega del Eclipse conserva su llave independiente. Una recarga deja disponible la elección y las victorias siguientes omiten el revelado. Las animaciones carecen de autoridad sobre el inventario.

## Enmienda · Una Eclipse por victoria (29 dic 2026)

C5 entregaba la chapa Eclipse una sola vez por cuenta y dejaba las recompensas de repetición para el PO (§6 B8). Desde el #218, cada victoria en el Club entrega una:

- **Orden.** La primera es la credencial (57, El Número Cero). Después, los examinadores que falten en el álbum (98, 99 y 100), todos con `safe`. Con los cuatro, copias sin protección, en rotación: se pueden apostar y perder.
- **Catálogo.** Los ids 98–100 se agregan al final de `names` y `eclipses` los reúne con el 57 en la familia «El Club». Son exclusivos: ni sobres ni rivales los sortean, y la familia sigue oculta hasta tener la credencial.
- **Una sola vez por victoria.** `run.pay` usa la llave `club:eclipse` para la primera y `club:eclipse:<n>` para la victoria `n`. `member.eclipse.through` dice hasta cuál está pagada y `latest`, qué chapa se revela. Las victorias anteriores al #218 se cobran al entrar al Club.
- **Un contador dañado no regala ni congela.** `src/modes/club/repara.js` baja `passed` a los intentos empezados, nunca por debajo de las llaves ya entregadas. Un `through` imposible se vuelve a contar de esas llaves. Además se cobran a lo más `REWARD.atrasadas` (12) por entrada; las demás quedan para la siguiente, así que ningún socio pierde una.

El slot no cambia de versión: `through` y `latest` son opcionales. Verificación: `test/club.test.js` y `test/saves-danados.test.js`.
