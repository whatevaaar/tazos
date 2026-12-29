# ADR 0012 · Tipos sin migrar a TypeScript

Estado: aceptada (2026-12-29)

## Contexto

Los contratos del juego (la partida, el guardado, un encuentro, un modificador, un modo) se definen en el [ADR 0005](0005-modos-de-progresion.md) y en comentarios. Las pruebas los comprueban al correr; nada avisa mientras se escribe de que `m.fmt.shots` puede ser un número en un guardado viejo o de que un hook no se llama así. El repo tampoco tenía ni un `@ts-check` ni una anotación JSDoc.

Medición sobre `main` (`aaa77f4`), con TypeScript 5.9.3, sin `strict`, sobre `game.js`, `art.js`, `install.js` y `src/`:

| Paso | Errores |
|---|---|
| `tsc --allowJs --checkJs --noEmit` | 200 |
| … con las imágenes declaradas (`import url from "x.webp"`) | 112, en 36 archivos |

Los 112, revisados uno por uno, no contienen ningún bug del juego. Son cosas que TypeScript no puede deducir sin una anotación:

| Clase | Errores | Ejemplo |
|---|---|---|
| Parámetros desestructurados: un default deja fuera un campo o vuelve obligatorio uno opcional | 32 | `artKey({ holo, aqua })` no admite `id`; `on = () => {}` no admite argumentos |
| Objetos que se arman por partes, o uniones de formas distintas | 27 | `b.kind` sobre un cuerpo de Rapier; `res.hands` |
| Tuplas que se leen como arreglos sueltos | 23 | `[["stats", isObject, h.stats], …]` en `save.js` |
| El DOM: `querySelector` devuelve `Element`, y APIs que no están en la librería | 20 | `.onclick`, `navigator.standalone` |
| Conversiones a propósito | 10 | restar booleanos en un `sort`; `aria-pressed` con un booleano |

## Decisión

### El código sigue en JavaScript

Sin paso de compilación: los tipos van en JSDoc y TypeScript solo revisa (`noEmit`), como `devDependency`. Lo que se escribe es lo que corre en Node (pruebas, `tools/`) y lo que empaqueta esbuild. Un archivo `.ts` con código falla en `npm run types`; solo se admiten declaraciones (`.d.ts`).

No se migra a TypeScript porque:

- **El beneficio está en los contratos, y JSDoc los expresa.** `src/contratos.d.ts` se escribe en TypeScript; el resto solo lo cita.
- **El costo es alto y no se ve en el juego.** Renombrar casi 180 archivos rompe el `git blame`, choca con toda rama abierta y obliga a que las pruebas, `tools/` y Sonar entiendan `.ts`. Hoy `node --test` y las herramientas de balance importan `src/` tal cual.
- **Los 112 errores no escondían bugs.** No hay una deuda de tipos que pague esa migración. El golden, los e2e y el balance cubren el comportamiento.
- **Es reversible.** Un archivo anotado se puede pasar a `.ts` más adelante casi sin trabajo. El camino contrario cuesta más.

### Dónde viven los contratos

| Contrato | Dónde |
|---|---|
| `Tazo`, `Match` (la partida), `Counters` (`m.fmt`), `Format` y su configuración, `Opponent`, `Encounter`, `Modifier`, eventos del motor (`EngineEvents`), eventos del bus, `Condition`, `Save` (el estado, versión 6), `Slot`, `ModeSave` y `Mode` | `src/contratos.d.ts` |
| El slot de cada modo (`CanalSlot`, `ClubSlot`) | `src/modes/<id>/save.js` (en Canal 99, `slot.js`), con `@typedef`: nada fuera de su carpeta nombra un modo (ADR 0005) |
| Los tipos de un solo módulo | Ese módulo, con `@typedef` (`Engine` y `World` en `engine.js`) |
| Imports que no son código (imágenes) | `src/modulos.d.ts` |

Se citan con `/** @import { Match } from "../contratos.d.ts" */`, no con `import("…")`: `test/ios-proyecto.test.js` busca ese texto para asegurar que el juego no carga nada de fuera. Las formas salen del código y del ADR 0005 con sus enmiendas. Dos cosas evitan que se separen: el registro `modes` se revisa contra `Mode` (`@satisfies` en `src/modes/index.js`, que alcanza a los encuentros y modificadores de los tres modos), y una prueba compara los nombres de `Modifier` y `EngineEvents` con las listas `HOOKS` y `EVENTS`.

Una anotación no cambia código. Si para anotar hace falta un refactor, es otro PR.

### Ratchet: errores contados por archivo

`npm run types` (`tools/check-types.js`) compila en memoria con `tsconfig.json`, cuenta los errores de cada archivo y los compara con `tools/types-baseline.json`:

- Si un archivo suma errores, falla y enseña todos los suyos.
- Un archivo que no está en la línea base tiene que estar en cero. Vale para los nuevos y para los ya limpios.
- Si un archivo baja, falla hasta fijar la marca con `npm run types -- --update-baseline`, que se sube en el mismo PR. El comando nunca sube una cuenta ni agrega un archivo.
- `@ts-ignore` y `@ts-nocheck` no se admiten, y `@ts-expect-error` lleva motivo.

Es el mismo mecanismo de los ADR 0003 y 0007, así que no hay reglas nuevas que aprender. La alternativa, una lista de archivos limpios, es un poco más corta, pero no cuida a los demás: `game.js` podría pasar de 14 errores a 40 sin que nada avisara.

Dos límites conocidos. La cuenta no distingue un error de otro: arreglar uno y agregar otro en el mismo archivo pasa. Y anotar un módulo puede hacer aparecer errores en quien lo usa: se arreglan en el mismo PR (casi siempre es otra anotación), no se congelan.

`npm run lint` corre `types` y después ESLint, así que el CI lo ejecuta sin cambiar `ci.yml`.

### Configuración

- `tsconfig.json` vive en la raíz porque ahí lo buscan los editores para `game.js` y `src/`. Entra a `root.allowed` (ADR 0003).
- Incluye por defecto todo `*.js` de la raíz y todo `src/`, para que un archivo nuevo no quede fuera por olvido. Se excluyen `sw.js` (corre en un service worker, con otra librería) y `eslint.config.js`. `tools/` y `test/` quedan fuera por ahora: corren en Node y necesitan otros tipos.
- `types: []`: los paquetes `@types/*` que traiga una dependencia no cambian el resultado.
- `skipLibCheck` queda apagado: encendido, tampoco revisaría nuestros `.d.ts`.
- TypeScript va con `~5.9`, y el lock fija la versión exacta: cambiar de versión puede mover las cuentas y es su propio PR.

### Adopción inicial

Quedan en cero y con sus contratos anotados `src/save.js`, `src/match/engine.js`, `src/match/format.js` y `src/progress/`; también `src/match/encounter.js` y los `save.js` de los modos. El total baja de 112 a **94 errores en 30 archivos**, que son la línea base. Solo hay anotaciones: el build es idéntico byte por byte.

### Cuándo se sube a `strict`

Medido hoy, con los mismos archivos:

| Opción | Errores |
|---|---|
| Sin `strict` (lo que se adopta) | 94 |
| `strictNullChecks` | 332 |
| `noImplicitAny` | 3566 |
| `strict` | 3641 |

TypeScript no permite encenderlo por archivo, así que se sube por opción, cada una en su PR, con la línea base regenerada y explicada:

1. **`strictNullChecks`**, cuando la línea base de hoy llegue a cero. Es la que más bugs reales puede encontrar (un `null` donde se espera una partida). Hasta entonces, el `| null` de los contratos es documentación.
2. **`noImplicitAny` y el resto de `strict`**, cuando los módulos compartidos (`src/match/`, `src/progress/`, `src/save.js`, `src/collection.js`) estén anotados. Antes obligaría a anotar miles de parámetros sin aprender nada.

Un archivo nuevo se escribe ya anotado, aunque todavía no se exija.

## Cómo pedir una excepción

1. Intenta antes anotar: el tipo del parámetro, un `@typedef`, o una conversión `/** @type {X} */ (valor)` cuando sabes algo que TypeScript no.
2. Para una línea que no tiene arreglo (una API que falta en la librería): `// @ts-expect-error -- motivo`, con el motivo obligatorio. Si el error desaparece, TypeScript avisa.
3. Subir la cuenta de un archivo es una edición a mano de `tools/types-baseline.json`; dilo en la descripción del PR con el motivo. La aprueba el dueño al revisar.
4. Sacar un archivo de `tsconfig.json`, o cambiar una opción, cambia la regla para todos: es un ADR que enmiende a este.

## Consecuencias

- El editor completa y revisa los contratos sin instalar nada más.
- `npm run lint` tarda unos segundos más.
- Cambiar la forma de algo compartido (un hook, un campo del guardado, un evento) incluye cambiar `src/contratos.d.ts` en el mismo PR.
- Dos PRs en paralelo que bajan el mismo archivo chocan en esa línea del JSON: el segundo rebasea y vuelve a correr el comando. Un archivo que se mueve lleva su clave a mano, con la misma cuenta.
- `any` sigue siendo posible: el guardado sin migrar (`steps` y `normalize`, en `src/save.js`) lo es a propósito, porque ahí todavía no se sabe qué forma trae. Esa frontera la cuidan las comprobaciones en tiempo de ejecución, no los tipos.
- Siguiente paso barato: anotar `artKey` (`src/artkeys.js`) quita diez errores en seis archivos.

## Alternativas descartadas

- **Migrar a TypeScript**, de golpe o archivo por archivo: lo de arriba.
- **`// @ts-check` archivo por archivo, sin `checkJs`:** un archivo nuevo nace sin revisar, y quitar el comentario no se nota.
- **Tipos en comentarios sin herramienta:** es lo que había. Lo que no se verifica se desactualiza (ADR 0003).
- **Contar los errores dentro de `tools/check-repo.js`:** ese checker no tiene dependencias y tarda menos de un segundo; compilar rompe las dos cosas.

## Verificación

- `npm run types` (`tools/check-types.js`), dentro de `npm run lint` y por lo tanto en el CI.
- `test/check-types.test.js`: el ratchet (sumar, bajar, archivo nuevo, borrado, actualizar solo hacia abajo), los comentarios prohibidos, un recorrido de punta a punta, que `tsconfig.json` incluya todo `src/`, y que `Modifier` y `EngineEvents` digan lo mismo que `HOOKS` y `EVENTS`.
- `tools/check-repo.js` solo cuida la raíz (`tsconfig.json` en `root.allowed`) y la forma de este ADR.
