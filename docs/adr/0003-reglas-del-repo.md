# ADR 0003 · Reglas del repo: documentos, raíz y tamaño de archivo

Estado: aceptada (2026-12-26).

## Contexto

La auditoría de calidad de código (26-dic) encontró un repo difícil de recorrer: `game.js` con más de 5000 líneas, `index.html` con ~4900 líneas de CSS, `canal.js` y `physics.test.js` mezclando responsabilidades, una raíz plana de 40 archivos y documentos sueltos (`PLAN-MAESTRIAS.md`, guías dentro de `assets/`) que nadie actualizaba. F2 ordenó herramientas y pruebas, pero nada impedía que volviera a pasar: cada fase nueva tendía a crecer el archivo más grande y a dejar otro `.md`.

Las reglas que no se verifican se olvidan. Por eso cada regla de este ADR la revisa una herramienta en CI.

## Decisión

### 1. Markdown

En `main` hay cinco clases de `.md`:

- `README.md`: qué es el juego y cómo correrlo.
- `HANDOFF.md`: la referencia viva (estado, guías, pendientes).
- `docs/adr/NNNN-titulo.md`: decisiones (ver ADR 0004).
- `docs/Lore/universo.md` conserva el canon narrativo de cada mundo.
- `assets/canal99/GUIA-ESTETICA.md`: la fuente de verdad estética, que se entrega a quien genera arte fuera del repo. (Desde la enmienda del 2026-12-26 es `docs/estetica/canal99.md`; ver «Enmiendas».)

Cualquier otro `.md` (planes, notas de integración, READMEs de carpeta) se fusiona en el HANDOFF o en un ADR. Al adoptar esta regla se fusionaron y borraron `PLAN-MAESTRIAS.md` (HANDOFF §6), `assets/canal99/INTEGRACION-ASSETS.md`, `assets/gen1/README.md` y `assets/gen2/README.md` (HANDOFF §4.1, «Integrar arte»).

### 2. Raíz

En la raíz solo vive lo que tiene que estar ahí: `index.html`, `sw.js` (su ubicación fija el scope del service worker), `manifest.webmanifest`, `package.json` y su lock, las configuraciones que las herramientas buscan en la raíz (ESLint, Prettier, git, Vercel, Sonar), `README.md` y `HANDOFF.md`. Es la lista `root.allowed`.

Las carpetas de primer nivel también están listadas (`root.dirs`): `.github`, `assets`, `docs`, `icons`, `src`, `test` y `tools`.

Los 26 módulos y datos del juego que hoy están en la raíz (`game.js`, `canal.js`, `clips.json`, `masks.js`…) quedan en `root.exceptions`, una lista que solo se achica. Moverlos a `src/` es una fase posterior. Desde ahora, un módulo nuevo del juego va en `src/`.

### 3. Tamaño de archivo, con ratchet

| Qué | Límite | Por qué |
|---|---|---|
| Código (`.js`, `.mjs`, `.cjs`, `.css`, `.html`, `.py`) | 600 líneas | Es el módulo más grande que hoy se considera sano (`physics.js`, 591) y cabe en una lectura de revisión. La meta de la auditoría para F7 (ningún archivo de más de 1000) es el techo de una fase de partición, no el tamaño al que se diseña un módulo nuevo. |
| Pruebas (`test/**/*.js`) | 800 líneas | Las pruebas repiten preparación y son más lineales: algo más de margen, pero un archivo por dominio (F10 parte `physics.test.js`). |
| Cualquier archivo versionado | 600 KB (614 400 bytes) | Todo el arte acaba dentro del HTML y en la historia de git. Un PNG fuente de 1024 px bien comprimido pesa 400–600 KB; los WebP del juego, 100–300 KB. Los bytes de texto se cuentan con LF, para que `core.autocrlf` no cambie la medida en Windows. |
| Build `dist/index.html` | 14 MiB (14 680 064 bytes) | Es la primera descarga de la PWA (hoy 11 602 536 bytes, ~11.1 MiB). Un tope fijo con ~3 MB de margen, cerca de una generación más de arte: al alcanzarlo hay que decidir (comprimir, cargar arte bajo demanda), no seguir sumando. No es ratchet, porque el arte nuevo es contenido legítimo. **Enmendada por el [ADR 0006](0006-carga-inicial.md):** desde UX-1 el HTML ya no es la primera descarga; el tope cuenta el HTML, la primera descarga y el sitio completo (este, 20 MiB desde el 2026-12-29). |

Las líneas se cuentan como `wc -l`, más la última si no termina en salto. Un archivo binario (NUL en los primeros 8000 bytes, igual que git) solo se mide en bytes.

Los archivos que hoy rompen un límite quedan en `size.baseline` con su tamaño actual (la línea base). Para ellos:

- Si crecen, el CI falla.
- Si bajan, el CI también falla hasta fijar la marca nueva con `npm run check:repo -- --update-baseline`, que reescribe el JSON y se sube en el mismo PR. Así lo ganado no se vuelve a perder en silencio.
- Si ya cumplen o dejaron de existir, salen de la línea base con el mismo comando.
- El comando nunca sube un valor ni agrega un archivo. Subir es una edición a mano de `tools/repo-rules.json`, visible en el diff del PR.

Línea base inicial (26-dic-2026):

| Archivo | Medida |
|---|---|
| `index.html` | 5220 líneas |
| `game.js` | 5090 líneas |
| `canal.js` | 1257 líneas |
| `tools/campaign.js` | 896 líneas |
| `tools/balance.js` | 693 líneas |
| `test/physics.test.js` | 2774 líneas |
| `test/e2e/mobile.js` | 1524 líneas |
| `assets/canal99/escenarios/gallo.png` | 2 241 699 bytes |
| `assets/canal99/escenarios/mandibula.png` | 639 152 bytes |
| `assets/canal99/escenarios/profesor.png` | 632 879 bytes |
| `assets/canal99/escenarios/mugre.png` | 624 561 bytes |
| `assets/canal99/escenarios/rocco.png` | 617 231 bytes |

## Consecuencias

- Una fase que adelgaza un archivo de la línea base (F3, F4, F7…) corre `--update-baseline` y sube `tools/repo-rules.json` en su PR. Dos PRs en paralelo que bajan el mismo archivo chocan en esa línea del JSON: el segundo rebasea y vuelve a correr el comando.
- Una función nueva no cabe en `game.js`: va a un módulo en `src/`. Es lo que se busca, aunque al principio cueste más.
- Al mover un archivo de la línea base (por ejemplo, `game.js` a `src/`), su clave se renombra a mano con el mismo valor. El diff lo hace visible.
- `tools/repo-rules.json` lo escribe la herramienta y no pasa por Prettier (está en `.prettierignore`).
- Solo cuentan los archivos versionados (`git ls-files`). Las capturas, `dist/`, `artifacts/` o un `.md` sin agregar no rompen nada hasta que se agregan.

## Cómo pedir una excepción

1. Intenta antes cumplir: partir el archivo, ubicarlo en `src/`, `tools/`, `test/` o `assets/`, comprimir la imagen, o mover el texto al HANDOFF o a un ADR.
2. Si no se puede, edita a mano `tools/repo-rules.json` en el mismo PR: `markdown.allowed`, `root.allowed`, `root.dirs`, `root.exceptions` o un valor de `size.baseline` (o el tope de `bundle`).
3. En la descripción del PR, di qué regla se exceptúa, por qué no se puede cumplir y, si es temporal, qué fase lo resuelve. La excepción la aprueba el dueño al revisar.
4. Si la excepción cambia la regla para todos (un límite distinto, una clase de archivo nueva), escribe un ADR que reemplace o enmiende a este.

## Verificación

`tools/check-repo.js` (`npm run check:repo`), con las reglas en `tools/repo-rules.json` y pruebas en `test/check-repo.test.js`. Corre como primer paso del CI y dentro de `npm test`. `npm run check:repo -- --bundle` revisa el build y corre en CI después de `npm run build`. Cada error nombra la regla, este ADR y cómo arreglarlo.

## Enmiendas

### 2026-12-26 · Guías estéticas en `docs/estetica/` y excepciones temporales de Markdown

Amplía la regla 1 sin cambiar su intención: pocos `.md`, cada uno en un lugar fijo y con un motivo.

- **Guías estéticas.** Con la segunda campaña («El Club del Último Tazo») hay más de una guía estética, y tenerlas dentro de `assets/` mezcla documentos con arte. Las guías viven en `docs/estetica/`, una por campaña: `assets/canal99/GUIA-ESTETICA.md` pasó a `docs/estetica/canal99.md` y la del Club es `docs/estetica/club.md`. La allowlist queda en `README.md`, `HANDOFF.md`, `docs/adr/NNNN-*.md` y `docs/estetica/*.md` (kebab-case, sin subcarpetas): `markdown.allowed` y `markdown.patterns` en `tools/repo-rules.json`.
- **Excepciones temporales.** Un `.md` que solo hace falta mientras dura algo (por ejemplo, una guía de implementación hasta que la función esté en `main`) va en `markdown.temporary` con tres campos obligatorios: `path`, `motivo` y `retirar_cuando`. Sin motivo o sin condición de retiro, la excepción no vale y el CI falla. El checker imprime cada excepción temporal como recordatorio en cada corrida, falla si el archivo ya no existe o si la allowlist ya lo cubre, y `--update-baseline` retira las entradas de archivos borrados. La primera es `docs/preproduccion/club-integracion.md` (antes `assets/club/CLUB-ARTE-E-INTEGRACION.md`), que se borra cuando el Club esté implementado. Vive fuera de `docs/estetica/` a propósito: ahí la allowlist la volvería permanente.
- **Cómo pedir una excepción**, paso 2: un `.md` permanente va en `markdown.allowed` (o en `docs/estetica/` si es guía estética); uno temporal, en `markdown.temporary` con motivo y condición de retiro.

Verificación: `tools/check-repo.js` y `test/check-repo.test.js`, con casos para `docs/estetica/` y para excepciones temporales con y sin motivo.

### Enmienda del 2026-12-28 · Canon narrativo

Las familias y campañas pueden compartir mundo. Para conservar nombres, relaciones y reglas de ficción entre entregas, se admite una ficha permanente por universo en `docs/Lore/`. El nombre usa minúsculas ASCII, dígitos y guiones con extensión `.md`. La regla solo cubre archivos directos. Las guías visuales siguen en `docs/estetica/` y los planes de trabajo quedan fuera del canon.

Verificación con `npm run check:repo` y `test/check-repo.test.js`.

### 2026-12-29 · El HANDOFF dice solo lo vigente, y las esperas fijas solo bajan

Amplía las reglas 1 y 3 sin cambiarlas.

- **El HANDOFF.** Llegó a 289 KB y 1474 líneas porque cada fase agregaba su sección y ninguna salía: lo vigente quedaba entre fases terminadas, PRs integrados y mediciones de antes y después. La regla 1 ya lo define como la referencia viva. Desde ahora se actualiza reemplazando:
  - **se queda** el estado, el roadmap, las reglas de diseño, la arquitectura de hoy, cómo desarrollar, cómo pedir arte, los pendientes reales y el porqué de lo que alguien podría querer revertir;
  - **sale** lo que se cumplió, lo que dejó de ser cierto y lo que cuenta cómo se hizo: eso va en el PR y git lo guarda;
  - una decisión de arquitectura va en su ADR, y el HANDOFF la enlaza.
- **Su tope** es de 60 KB (61 440 bytes), en `size.bytes` de `tools/repo-rules.json`. Quedó en unos 51 KB, así que caben unas cuantas fases antes de tener que podar. No es ratchet: puede crecer hasta ahí.
- **Esperas fijas en los recorridos.** `waitForTimeout` espera un tiempo y no una condición: falla en una máquina lenta y sobra en una rápida. Había 50 en diez archivos de `test/e2e/`. Quedan en `size.baseline` como una medida más, `waits`, con el ratchet de siempre: por archivo solo bajan, y un recorrido nuevo empieza en cero. Quitar las que hay no corre prisa; se hace al tocar cada recorrido.
- **Cómo pedir una excepción:** igual que las demás. El tope del HANDOFF se sube en `size.bytes`; una espera fija imprescindible, en `size.baseline`, con el motivo en el PR.

Verificación: `tools/check-repo.js` y `test/check-repo.test.js`, con casos para el tope del HANDOFF y para las esperas que suben, bajan o llegan en un archivo nuevo.
