# ADR 0007 · Sin números mágicos

Estado: aceptada (2026-12-27).

## Contexto

El juego vive de su tuning: la velocidad del lanzamiento, la ventana de borde que voltea, la probabilidad de un holográfico, cuánto dura un aviso. Buena parte de ese tuning está escrito como literal en medio de una expresión: `(20 + 26 * p) / types[type][1] ** 0.28` en `shoot`, `r < 0.1 ? 2 : r < 0.3 ? 1 : 0` en `roll`. Así no se puede buscar, no se puede comparar con el HANDOFF, y cambiarlo en un lugar no lo cambia en el otro: la probabilidad del Yeti holográfico estaba escrita dos veces, como `0.008` en `roll` y como `0.07` de supervivencia en `rollAs` (0.11 × 0.07 ≈ 0.008), sin que nada las uniera.

Censo del 27-dic-2026 sobre `origin/main` (`e2ff53f`), con la regla `no-magic-numbers` de ESLint sobre los 158 `.js`/`.mjs` versionados:

| Paso | Literales marcados | Archivos |
|---|---|---|
| Todo número fuera de una declaración, una propiedad de objeto, un índice de arreglo o un valor por defecto (sin lista `ignore`) | 6866 | 127 |
| … de los cuales en `test/` (pruebas y fixtures) | 3403 | 38 |
| … fuera de `test/` | 3463 | 89 |
| Fuera de `test/`, eximiendo además `-1, 0, 1, 2, 100` | 1879 | 59 |
| … y además tablas con nombre y ángulos con π (ver «Decisión») | 1552 | 56 |
| Tras extraer los dos ejemplos de este PR | 1536 | 56 |
| Línea base inicial, sobre `main` con el Club por supervivencia (#165) y la prueba de audio (#167), `0157c59`: el código del Club que entró se congela tal cual | 1593 | 59 |

Los 1593 de la línea base, por dominio:

| Dominio | Literales | Archivos | Qué son, sobre todo |
|---|---|---|---|
| `game.js` | 612 | 1 | Dibujo en canvas 2D (texturas, flechas, HUD del tiro), tiempos de animación y CSS armado en JS. |
| Física (`src/match/physics.js`, `gesture.js`, `impact.js`, `camera.js`, `flight.js`) | 196 | 5 | Fricción, restitución, amortiguamiento, tamaños de colisionador, curvas del gesto. El tuning más sensible del juego. |
| Render (`src/render/`, `src/present/`) | 131 | 7 | Materiales, geometría de discos y sobres, comparaciones de color. |
| Modos (`src/modes/`) | 164 | 20 | Canal 99 (28 en `canal.js`) y el Club (46 en `mesa.js`, 20 en `examen.js`; hub, temas, tratos). |
| Audio y hápticos (`src/fx/`) | 74 | 3 | Frecuencias, envolventes y duraciones de los sonidos sintetizados (66 en `effects.js`). |
| Reglas y economía (`src/match/` sin física, `collection.js`, `mastery.js`, `rng.js`) | 58 | 7 | Probabilidades, umbrales de maestría, constantes del generador. |
| Carga y UI (`src/ui/`, `hud.js`, `cargador.js`…) | 9 | 5 | Umbrales de texto y de avance. |
| Herramientas (`tools/`) | 349 | 11 | Tamaños de muestra y umbrales de los gates de balance (160 en `balance.js`, 63 en `campaign.js`). |

Legítimos que el censo ya descuenta: 0, 1, -1 y 2 en aritmética obvia (`/ 2`, `i + 1`, `x * x`), 100 en porcentajes, índices de arreglo (`types[k][1]`), valores por defecto de parámetros, números dentro de tablas con nombre (`export const BANK = { square: [0.1, 0.35], … }`, `src/fx/haptic-patterns.js`, `src/modes/club/config.js`) y enteros en ángulos con π (`Math.PI / 4`, `(a * Math.PI) / 180`). El CSS que vive en cadenas (`"12px"`, `src/*-css.js`) no es un literal numérico y queda fuera; también el JS en línea de `index.html`, que ESLint no lee.

No todos los 1593 son igual de dañinos: una coordenada de un dibujo en canvas molesta menos que una fricción. Pero el contador no los distingue, y la regla no tiene que hacerlo: el ratchet solo pide que no aparezcan nuevos y que los que se van no vuelvan.

## Decisión

### Qué cuenta como número mágico

Un literal numérico en una expresión cuyo significado no dice el código que lo rodea. Lo decide la regla `tazos/no-magic-numbers` (`tools/eslint-numeros.js`): la `no-magic-numbers` de serie de ESLint con estas opciones y dos exenciones propias.

No cuentan:

1. `-1, 0, 1, 2, 100` (opción `ignore`). Ni uno más: `0.5`, `1000` o `60` suenan a conversión obvia, pero en el censo `0.5` aparece 81 veces y casi siempre es tuning (`0.5 + 0.25 * power`). Un número en esta lista queda exento en cualquier contexto, así que la lista no crece.
2. Índices de arreglo (`a[3]`), valores por defecto (`p = 0.7`) y valores iniciales de campos de clase (opciones de serie).
3. El valor de una declaración o de una propiedad de objeto: `const RING = 3.1`, `{ q: 0.6 }` (comportamiento de serie). El nombre es la documentación.
4. **Tablas con nombre** (propia): un número dentro de arreglos u objetos anidados que cuelgan de una propiedad o de una declaración: `const LIP = [0.5, 0.74, 1, 1.24]`, `{ power: [0.45, 0.85] }`. La de serie las marca, y marcaría justo el patrón que pedimos.
5. **Ángulos con π** (propia): un entero en una cadena de `*` y `/` donde aparece `Math.PI`. Una fracción de π (`1.15 * Math.PI`) sí cuenta: eso es tuning.
6. Archivos de `test/` (pruebas y fixtures: sus números son entradas y valores esperados, nombrarlos no los aclara) y `src/render/masks.js` (generado por `tools/masks.py`).

### Dónde viven las constantes

- **Una constante usada en un solo módulo:** constante nombrada en ese módulo, arriba, con un comentario que diga la unidad y qué controla (`export const WALL = 3.7`).
- **Tuning de un sistema** (varias perillas que se ajustan juntas): una tabla con nombre en el módulo del sistema, con un comentario que explique la fórmula. Los ejemplos de este PR: `LAUNCH` en `src/match/physics.js` y `ODDS` en `src/collection.js`.
- **Tuning que se lee desde fuera** (balance, herramientas, otro modo): exportado desde el módulo dueño, como ya hacen `src/match/rules.js`, `src/modes/club/config.js` o `src/fx/haptic-patterns.js`. No se crea un archivo global de tuning: cada tabla vive con el sistema que la usa (ADR 0005: lo de un modo, en su carpeta).

### Enforcement: ESLint con supresiones como ratchet

- La regla corre en `npm run lint` (ya en CI) sobre todo `.js`/`.mjs` fuera de `test/`.
- Lo que ya había queda congelado **por archivo** en `eslint-suppressions.json` (supresiones masivas de ESLint, nativas desde 9.24): `{ "game.js": { "tazos/no-magic-numbers": { "count": 612 } } }`.
- Si un archivo de la línea base suma un número mágico, ESLint reporta todos los de ese archivo y falla. Un archivo nuevo no tiene entrada: cero números mágicos desde el primer commit.
- Si un archivo baja, ESLint también falla («suppressions left that do not occur anymore») hasta que se corre `npm run lint:prune` (`eslint . --prune-suppressions`) y se sube el JSON en el mismo PR. Igual que `size.baseline` del ADR 0003: lo ganado no se pierde en silencio. Lo mismo para un archivo borrado.
- `lint:prune` nunca sube una cuenta ni agrega un archivo. Subir es `eslint --suppress-rule` o una edición a mano, visible en el diff.
- `tools/check-repo.js` (regla `numeros`, en `tools/check-numeros.js`) cuida el archivo de supresiones: que esté versionado y sea JSON válido, que solo congele `tazos/no-magic-numbers` (ningún otro error de lint se esconde ahí) y que cada clave sea un archivo que existe (un archivo movido no hereda su cuenta sin que se vea).

Línea base inicial: 1593 literales en 59 archivos (tabla de «Contexto»).

### Por qué así

Se buscó la opción más simple que use un parser real:

- **ESLint y no un lexer propio en `check-repo.js`.** `tools/check-modes.js` ya tiene un lexer mínimo, pero decidir si un número es un índice, un valor por defecto o el valor de una declaración necesita el AST. La regla de serie ya lo hace; la propia solo filtra sus reportes (unas 80 líneas, con pruebas).
- **Supresiones nativas y no una cuenta en `tools/repo-rules.json`.** ESLint ya implementa el ratchet completo (falla si sube, falla si baja sin podar, poda solo hacia abajo), con el mismo comportamiento que `size.baseline`. Duplicarlo en `check-repo.js` obligaría a correr ESLint desde ahí (hoy no tiene dependencias) o a contar dos veces. `check-repo.js` solo vigila lo que ESLint no: qué se puede congelar.

## Cómo pedir una excepción

1. Intenta antes cumplir: nombra la constante en el módulo o súmala a la tabla del sistema.
2. Para un literal puntual que se entiende solo y nombrarlo lo oscurece (una fórmula conocida, un formato externo): `// eslint-disable-next-line tazos/no-magic-numbers -- motivo`, con el motivo obligatorio. La revisión lo ve en el diff.
3. Para un archivo entero (por ejemplo, un archivo de datos nuevo que no cabe en una tabla con nombre): agrégalo a `ignores` del bloque ADR 0007 en `eslint.config.js` y explícalo en el PR.
4. Subir la cuenta de un archivo de la línea base es una edición a mano de `eslint-suppressions.json`; dilo en la descripción del PR con el motivo. La aprueba el dueño al revisar.
5. Si la excepción cambia la regla para todos (otro número en `ignore`, otra exención de la regla), es un ADR que enmiende a este.

## Consecuencias

- Código nuevo y archivos nuevos: cero números mágicos. Un sistema nuevo nace con su tabla de tuning.
- Tocar un archivo de la línea base no obliga a limpiarlo, pero sí a no empeorarlo; y quien nombra constantes baja la cuenta con `npm run lint:prune` en el mismo PR. Dos PRs en paralelo que bajan el mismo archivo chocan en esa línea del JSON: el segundo rebasea y vuelve a podar.
- Mover o renombrar un archivo de la línea base: renombra su clave en `eslint-suppressions.json` a mano con la misma cuenta (si no, `check:repo` falla por la clave vieja y lint por el archivo nuevo).
- En el editor, la extensión de ESLint puede mostrar como error los números congelados de la línea base: las supresiones se aplican en la CLI. Lo que decide es `npm run lint`.
- `eslint-suppressions.json` vive en la raíz (es donde ESLint lo busca; está en `root.allowed`) y no pasa por Prettier.
- Ejemplos de este PR, sin cambio de comportamiento (`npm run balance:quick` idéntico byte a byte y el golden sin cambios; `roll`/`rollAs` dan la misma secuencia en 200 000 tiradas con semilla fija):
  - `LAUNCH` en `src/match/physics.js`: velocidad de salida, inclinación por defecto, punto de partida y tiempo de vuelo del lanzamiento, que estaban como literales dentro de `shoot`.
  - `ODDS` en `src/collection.js`: probabilidades de metálico, jumbo y holográfico de un sobre, y las del Yeti holográfico, que estaban repartidas entre `roll` y `rollAs`.
- Siguiente paso natural, fuera de este ADR: las fases que parten `game.js` (ADR 0003) bajan también esta cuenta, y la física (196) merece una tabla propia cuando se vuelva a tunear.

## Alternativas descartadas

- **Refactor masivo** a cero de una vez: 1593 cambios sobre el tuning del juego, imposibles de revisar y con riesgo de cambiar el comportamiento sin que el golden lo vea (audio, render).
- **`no-magic-numbers` de serie sin cambios:** marca los números de una tabla con nombre (`const LIP = [0.5, …]`), 327 casos legítimos del censo (con los ángulos con π), y obligaría a reescribir el patrón correcto.
- **Regla como advertencia (`warn`):** no falla en CI, así que no detiene números nuevos.
- **Cuenta por archivo en `tools/repo-rules.json` con un contador propio en `check-repo.js`:** reimplementa lo que ESLint ya hace, sin AST o con ESLint como dependencia del checker.
- **Una cuenta global en vez de por archivo:** dejaría que bajar un archivo pague por subir otro.
- **Lista larga en `ignore` (`0.5`, `1000`, `60`, `255`…):** cada número de la lista queda exento en cualquier contexto, también cuando es tuning.

## Verificación

- `npm run lint` (en CI): la regla `tazos/no-magic-numbers` (`tools/eslint-numeros.js`) con la línea base `eslint-suppressions.json`. Falla si un archivo suma un número mágico o si bajó y no se podó.
- `tools/check-repo.js` (`npm run check:repo`, regla `numeros` en `tools/repo-rules.json`, lógica en `tools/check-numeros.js`): el archivo de supresiones está versionado, es JSON válido, solo congela `tazos/no-magic-numbers` y cada clave existe.
- `test/eslint-numeros.test.js`: qué marca y qué exime la regla (tablas con nombre, ángulos con π, negativos, opciones de serie).
- `test/check-repo.test.js`: los casos de la regla `numeros`.
