# HANDOFF — VOLTEAZO (antes TAZOS)

> **Para cualquier asistente (Claude, ChatGPT u otro) que lea esto:** es la referencia viva del proyecto y dice solo lo vigente. Lee §1 (estado), §2.1 (qué sigue), §7 (pendientes) y §8 (cómo se trabaja); de §5 y §6, la parte que vas a tocar. Si vas a generar o pedir imágenes, §4.1 y la guía estética que toca en [`docs/estetica/`](docs/estetica/). El porqué de cada decisión de arquitectura está en su ADR ([`docs/adr/`](docs/adr/)). La historia (fases, PRs integrados, mediciones de antes y después, auditorías) está en git: `git log --follow -p HANDOFF.md`; la última versión larga es la de `1c034c6`.

> **El nombre (28 dic 2026).** El juego se llama **Volteazo** y la pieza, **chapa**; TeleTazos es TeleChapas y el Club, El Club de la Última Chapa. Lo escrito antes de esa fecha dice «tazo» y se queda así: es la misma pieza. Por dentro tampoco cambia nada (`tazos.v1`, `tazo:added`, `Tazos.html`, el repo, la dirección web). Ver «Volteazo» en §6.

## 1. Estado

- Repositorio: https://github.com/whatevaaar/tazos · rama principal: `main`.
- Producción: https://tazos-sooty.vercel.app/ (Vercel publica `main`). Instalable como PWA y jugable sin red.
- App de iOS: el flujo Codemagic → TestFlight ya está listo ([ADR 0010](docs/adr/0010-app-de-ios.md)).
- El juego de hoy: partidas de calle (de a mentís, de a devis y reta local), Calentar, dos campañas (Canal 99 y El Club), álbum, sobres, logros y maestrías.
- Catálogo: 101 personajes. Gen I (0–23), Gen II (24–47), Canal 99 (48–56), los cuatro examinadores del Club (57 y 98–100), Refrescos Radioactivos (58–65, [ADR 0008](docs/adr/0008-aqua.md), [guía](docs/estetica/refrescos.md)) y Mazmorra Infinita (66–97). `PACKED` sigue en 48 para campañas y tomas alternativas; los sorteos generales usan el catálogo elegible.
- Actualizado: 2026-12-29.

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

Lo que queremos hacer, en orden. Al terminar algo, se borra de aquí; si deja algo que cuidar, queda en §6. «Propuesta» marca lo que el dueño aún no decide.

1. **Release en la App Store**: privacidad, clasificación por edad, capturas y el contacto del responsable, que sigue marcado con `CONTACTO` en `src/privacidad.html`. La compilación y su paso a TestFlight ya funcionan (ver «La app de iOS» en §6).
2. **Android en la prueba interna de Google Play.** El proyecto y el flujo ya están (ver «La app de Android» en §6). Falta la primera compilación en Codemagic, subir ese `.aab` a mano a Play Console, probar en un teléfono y sumar a Google en `privacidad.html`, que solo nombra a iCloud.

### Después: pulir el Club

- **Cambista**: menos tratos y más fuertes. Pagar siempre duele, pero con una posible gran ventaja. Cada trato se explica en una frase y su efecto se nota en la mesa. La presentación ya está aprobada: dos tratos con miniatura, lo que recibes y las chapas que pierdes a la vista, y «No, gracias» con el mismo peso; faltan tratos y precios. Se simulan en `tools/club.js`: ninguno conviene siempre ni nunca.
- **Logros del Club**, visibles tras abrir la carta. Cambia el total de logros y sus sobres.
- Propuesta: filtro propio para el Eclipse en el álbum y bajar su paquete también con la carta abierta: hoy, sin intento ni membresía, se espera en «Abriendo el expediente…» (2.2 MB).

### Más adelante

- **Campaña de Mazmorra Infinita.** Empieza después del release y de terminar de pulir el Club. La Cofradía de la Última Luz desciende por la mazmorra hasta el corazón de Malgrath. El canon está en `docs/Lore/mazmorra-infinita.md` y las 32 piezas con sus dos caras ya existen. Falta diseñarla: qué la distingue de Canal 99 y del Club, reglas, premio y cómo se descubre.
- **Ícono a elegir**: usar una chapa de tu colección como ícono de la app.

### Ideas por decidir

- **Mesa de ocho** como modo especial: cuatro por lado y máximo dos tiros por turno. Es la variante más pareja que se midió, pero alarga las partidas de 5.5 a 9 tiros.
- **Apertura**: con la regla actual, entre expertos quien abre gana cerca del 3%. Retomarla si se nota al jugar.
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
Lo ganado y lo perdido afecta la colección para siempre. Cinco rivales, del más fácil al más difícil: Memo, Lola, Toño, Rebe y Chuy; cada uno acepta ciertos acabados y trae pocas nuevas al día (§6). Los primeros cinco ejemplares genéricos están protegidos, para que nadie se quede sin poder jugar.

**Reta**: dos personas en el mismo teléfono. **Calentar**: torre de práctica.

**Canal 99** y **El Club**: campañas con chapas prestadas; el álbum no se arriesga. Ver §6.

### Materiales

- Plástico regular.
- Plástico holográfico.
- Jumbo.
- Metálico.

Todos pueden utilizarse como lanzadores. El holográfico es una variante visual del plástico.

### Control

Un solo gesto táctil que permite controlar origen, inclinación, dirección y fuerza.

El mismo gesto da tres tiros, según de dónde se agarra la chapa (§6, «Los tres tiros»): **precisión** (la mitad de abajo), **martillazo** (arriba) y **barrido** (debajo de la chapa).

La zona superior permite girar la cámara. La inferior permite preparar y ejecutar el lanzamiento.

Buscamos un skill ceiling alto sin llenar la pantalla de sliders, botones y controles artificiales.

## 4. Identidad visual y colección

La dirección artística de los personajes ya está aprobada. Preservarla.

Ilustraciones retro, colores intensos, contornos gruesos, personalidad noventera, tipografía integrada en cada tazo. Deben sentirse como objetos físicos coleccionables.

### Personajes

- **Gen I.** Críptidos: Yeti, Chupacabra, Hombre Polilla, Pie Grande. Invasores extraterrestres: El Gris, Marciano, Reptiliano, Parásito. Mitología griega: Minotauro, Medusa, Cíclope, Cerbero. Después llegaron dos familias de ocho con reverso propio en cada generación (`roster` en `src/collection.js`).
- Las rarezas existen por dentro. Preferimos que se descubran jugando, sin etiquetas de rareza.
- El Yeti holográfico debe ser excepcionalmente raro.
- Un sobre gratis de tres cada 24 horas. `?prueba` en la URL se salta la espera, para pruebas y playtesting.
- Por ahora no queremos niveles, experiencia, monedas ni progresión artificial.

### 4.1 Arte generado y cómo pedir imágenes nuevas

Las imágenes nuevas se generan con ChatGPT y se integran aquí. Las guías estéticas viven en `docs/estetica/`, una por campaña. **La fuente de verdad estética de Canal 99 es [`docs/estetica/canal99.md`](docs/estetica/canal99.md)**: tabla de poses A/B por programa, construcción del frente, reglas de la segunda toma lenticular y checklist de entrega. Consérvala y actualízala cuando se apruebe un estilo nuevo; no la reemplaces.

**El Club.** Dirección de arte en [`docs/estetica/club.md`](docs/estetica/club.md).

- **El arte entregado** (`assets/club/`, 30 archivos, todos bajo 600 KB; el mayor, `fichas/fortuna.webp`, 301 KB). Medidas de la spec, que `test/club-themes.test.js` comprueba: `floors/{id}` y `floors/admision` 1024×1024 sin alfa, repetibles y con el centro de bajo contraste; `bordes/{id}` atlas RGBA 1024×1024 de cuatro esquinas; `fichas/{id}` 1024×1280 con alfa (busto fuera del círculo); `fronts/{id}` y `eclipse/{id}` 320×320 RGBA, mismo pivote y contorno; `papel/{marfil,carpeta,forro}` muestras repetibles 512×512; `carta/lacre` 512×512 con alfa, sin sombra proyectada (`carta-lacre.css` lo parte en dos mitades y nueve esquirlas con recortes); `marcas/{id}.svg` y `identidad/cerradura.svg` como grupos editables (copiados a `arte.js`). **Sin usar todavía:** `fronts/`/`eclipse/` de Coleccionista, Fortuna y Quebranto (solo Cero tiene tazo, C5).
- **Cómo pedir arte nuevo del Club:** ilustraciones maestras por capas de al menos 1536×1536, con aire alrededor del busto, y dos PNG RGBA de 412×412 por pareja A/B antes de convertir (como Canal 99). El mismo dibujo en ficha y tazo; no regenerar al personaje por separado. Texto, cifras, sellos, folios, pliegues, sombras y campos de credencial se dibujan en ejecución: ninguna pantalla completa se entrega aplanada ni lleva datos personales. Para cada entrega, registrar ruta, medidas, alfa, revisión visual y peso en el paquete del Club.
- **Propuestas que siguen abiertas** (decide el PO): los rangos más allá de los cuatro de `REWARD.ranks`, el escenario desbloqueable y dos pruebas de aspirantes en la sala de admisión antes de los examinadores (si se hacen, en la misma sala, con fichas anónimas de distinto folio).
- **Revisión pendiente de la spec:** las mesas sin costuras en una cuadrícula 2×2, ninguna región opaca fuera de los discos de `fronts/` y `eclipse/`, y una pasada a tamaño móvil con sonido, hápticos y animaciones desactivados de punta a punta (carta → expediente → cuatro pruebas → iniciación).

Reglas que valen para cualquier pedido:

- Siempre adjuntar un tazo existente como referencia de estilo: caricatura retro de finales de los 90, contornos negros gruesos, colores saturados, sombreado plano con semitono.
- **Tazos y lenticulares:** PNG RGBA de 412 × 412, círculo centrado y exterior transparente. La toma B se pide en el mismo chat, adjuntando la A: mismo círculo, aro, título y centro; solo cambian la pose y el entorno. Nunca hornear franjas ni las dos poses juntas, porque el juego alterna las tomas. En el juego se convierten a WebP de 320 px (`fronts/` = A, `flips/` = B, mismo nombre).
- **Pisos o escenarios:** PNG de 1024 × 1024, vista cenital estricta, repetible sin costuras, centro tranquilo y de bajo contraste (ahí van los tazos), detalle hacia los bordes, nada con volumen, sin personajes, texto ni logos. Son solo imagen: nunca geometría ni colisiones.
- **Marcas o logos:** PNG RGBA de 512 × 512, fondo transparente y la tipografía integrada al dibujo.
- **Repo:** `.gitignore` ignora `*.png`, pero `assets/**` tiene excepción, así que el arte nuevo se sube normal.

Inventario de Canal 99:

| Carpeta | Contenido | Sí |
|---|---|---|
| `assets/canal99/fronts`, `flips`, `backs` | Lenticulares A/B de los ocho exclusivos y reverso compartido (WebP) | En el juego |
| `assets/canal99/escenarios/` | Originales PNG de 1024 px de los ocho pisos (pancho, mugre, chicas, mandibula, rocco, profesor, gallo, tito) | No: se conservan como fuente |
| `assets/canal99/floors/` | Los mismos pisos en WebP de 768 px (~100–190 KB c/u), importados en `art.js` como `floors` | Sí: mosaico de 10 unidades centrado en la pila, que gira con la cámara (`src/render/table.js`). Si una imagen falta, sale la banqueta |
| `assets/canal99/marcas/` → `ads/` | Las cinco marcas: PNG de 512 px como fuente y WebP de 256 px en `ads/`, importadas en `art.js` como `brands` | Sí: el regalo al ganar |
| `assets/canal99/conmemorativo/` | `canal-99-A.png` (foto del elenco, también logo del canal) y `canal-99-B.png` (estalla la señal), PNG de 412 px como fuente | Sí, como ID 56 «Elenco de Canal 99»: WebP de 320 px en `fronts/canal-99.webp` y `flips/canal-99.webp` |

Decisión de arte: la banqueta y el círculo de gis son de las retas de barrio. Cada programa de Canal 99 tiene su propio escenario.

#### Integrar arte

- **Pisos de Canal 99:** el archivo se llama como el id del programa (`canal.js`): `escenarios/<ep>.png` como fuente y `floors/<ep>.webp` en el juego. Solo imagen, nunca geometría ni colisiones; el área de juego queda legible y las marcas de reglas van encima del piso.
- **Marcas ficticias:** se dibujan con *contain*, conservando proporciones y transparencia. No cambian mecánicas.
- **Logo de Canal 99:** es la toma A del conmemorativo (`conmemorativo/canal-99-A.png`), tal cual; no se duplica ni se redibuja. La toma B es solo para el lenticular.
- **Gen I (IDs 12–23) y Gen II (IDs 24–47):** frentes WebP RGBA de 294 × 294, recorte circular centrado, y un reverso por familia (`assets/gen1/backs`, `assets/gen2/backs`) que comparten sus ocho integrantes y no revela criatura, material ni rareza. Los acabados se aplican encima del arte: nunca una textura por material. `assets/gen*/manifest.json` (rutas relativas a su carpeta) es la metadata de la entrega; el juego no lo lee, importa los WebP en `art.js`.
- **IDs:** solo se agregan al final. La familia de cada ID sale de la tabla fija `roster` de `collection.js`, nunca de una fórmula, para que una generación nueva no mueva un tazo guardado de página.
- **QA al integrar:** carga y sin costuras con repetición 2 × 2 (pisos); contraste de tazos y controles en móvil (Pancho y Chicas tienen marcas centrales fuertes); halos de recorte de las marcas sobre fondo claro y oscuro; alpha y encuadre sobre el cilindro; el fallback de un asset ausente sigue funcionando; sobres, álbum, inspección, render 2D/3D y colecciones guardadas; `npm test` y el recorrido móvil.
- **Paquete de carga (ADR 0006):** la carpeta decide cuándo baja cada WebP (`assets.grupos` en `src/modes/<id>/index.js`): `assets/canal99/` y `editions.webp` van a `canal` (Canal 99); los frentes de cualquier `assets/genN/` y los reversos de Gen II en adelante, a `calle` (la calle); `assets/club/`, a `club`, menos la chapa del socio y su reverso, que van a `inicio`; lo demás (banqueta, atlas, reversos de Gen I), a `inicio`, lo único que espera un jugador nuevo. Una pantalla nueva que muestre tazos que el jugador no tiene o arte de Canal 99 se envuelve en la puerta de su modo, `con.calle`/`con.canal99` (`src/activos.js`).
- **Tamaño:** ninguna imagen versionada pasa de 600 KB (ADR 0003). Los PNG fuente de 1024 px se guardan optimizados (paleta o `oxipng`/`pngquant`). `gallo.png` es la única excepción: está en la línea base y solo puede bajar.

## 5. Arquitectura técnica

- JavaScript ES Modules, sin framework. Three.js para el render 3D, Canvas 2D como respaldo, Rapier 3D para la física, Web Audio para los efectos.
- `localStorage` para la persistencia versionada; en las apps, el guardado nativo. Sin backend ni sincronización.
- esbuild: `Tazos.html` autocontenido (pruebas, se abre sin servidor) y `dist/`, el sitio, un HTML liviano con el juego, Rapier y el arte en archivos con hash ([ADR 0006](docs/adr/0006-carga-inicial.md)).
- PWA con manifest, íconos y service worker. Apps de iOS y Android con Capacitor ([ADR 0010](docs/adr/0010-app-de-ios.md) y [0015](docs/adr/0015-app-de-android-y-etiquetas.md)).
- Playwright para los recorridos móviles. GitHub Actions y Vercel.

### Dónde va cada cosa

```
/              solo lo que tiene que estar ahí (root.allowed en tools/repo-rules.json)
               y root.exceptions, que solo se achica: game.js, art.js, editions.webp
               e install.js
src/           módulos del juego: colección, maestrías, guardado, carga, HUD
src/match/     la partida: motor headless, formatos, reglas, física, gesto y cámara
src/modes/     el registro (index.js) y un directorio por modo: calle/, canal99/, club/
src/progress/  el bus de progreso, las condiciones y el buzón
src/present/   stage.js: aplica el Theme de un encuentro
src/render/    chapas, acabados, mesa, guía, chispas, sobres y #acabados
src/ui/        pantallas: inicio, álbum, sobre, logros, ajustes, ayuda
src/fx/        sonido y hápticos
src/nativo/    lo que solo usan las apps de iOS y Android
assets/        arte, por generación y por modo
test/          *.test.js (node --test), test/fixtures/ y test/e2e/ (Playwright)
tools/         herramientas de desarrollo y del CI; nunca van al bundle
docs/adr/      decisiones; docs/estetica/ y docs/Lore/, arte e historia
```

Un módulo que importa el juego va en `src/`; lo que solo corre un desarrollador o el CI, en `tools/`; una prueba, en `test/`. Cada archivo dice en su encabezado qué hace.

### Por dónde empezar

| Para tocar… | Empieza en |
|---|---|
| La mesa: orden del dibujo, turnos, el dedo y qué pantalla sigue | `game.js` |
| Un tiro: física, gesto, cámara, reposo | `src/match/physics.js`, `gesture.js`, `camera.js`, `flight.js` |
| El motor de partida (sin DOM, three.js ni reloj) | `src/match/engine.js` |
| Cómo se cuentan tiros y puntos, y cuándo cierra | `src/match/format.js` |
| La forma de un encuentro, un rival o un modificador | `src/match/encounter.js`, `opponent.js`, `modifiers.js` |
| Rivales de la calle y sus pantallas | `src/modes/calle/` |
| Programas de Canal 99, sus reglas, temas y pantallas | `src/modes/canal99/` (`canal.js`, `mods/`, `themes.js`, `hub.js`, `live.js`) |
| El Club: lo ajustable, examinadores, tratos, pantallas | `src/modes/club/` (`config.js`, `encounters.js`, `cambista.js`, `hub.js`) |
| Inventario, sobres y rarezas | `src/collection.js` |
| Maestrías y logros | `src/mastery.js`, `src/ui/logros.js` |
| El guardado | `src/save.js` |
| El encabezado de la mesa y el globo del poder | `src/hud.js` |
| Fin de partida, hojas y premios (vistas puras) | `src/ui/screens.js` |
| Qué cara lleva una chapa | `src/artkeys.js`, `src/render/faces.js` |
| El trabajo de cada cuadro | `src/cuadro.js` |
| El CSS por componente y los colores con nombre ([ADR 0014](docs/adr/0014-css-y-colores.md)) | `src/ui/colores.css`, `src/ui/estilos.css`, `src/modes/<id>/estilos.css` |
| Descarga, loader y puertas de cada modo | `src/cargador.js`, `src/activos.js`, `sw.js`, `tools/build.js` |

### Desarrollo local

```bash
npm ci
npx playwright install chromium
npm test              # check:repo + test:unit + build + test:e2e
npm run check:repo    # reglas del repo, <1 s
npm run build         # Tazos.html y dist/
npm run lint
npm run format:check  # npm run format para aplicarlo
npm run test:e2e -- --parte a   # una parte del CI, o scripts por nombre; sin --parte, todo
npm run balance:quick # ~1 min, solo local
npm run balance       # la corrida completa, la del CI; -- --parte aire corre un bloque
npm run club          # el gate del Club, 400 intentos por perfil; -- --runs N
npm run campaign      # el informe de programaciones de Canal 99, ~20 min
```

- `dist/` es lo que publica Vercel. `npm run build:ios` y `build:android` escriben ahí la versión de la app: no se publica después de correrlos.
- `npm run icons` regenera los íconos a partir de la chapa de Nessie.
- Banderas en la URL, a propósito en producción: `?prueba` (sin espera de sobres) y `#acabados` (revisión de acabados, ver README). `?club` abre el Club sin invitación, para desarrollo y e2e.
- `game.js` no se puede importar en Node: su equivalente es la recarga a medio tiro de `test/e2e/caracterizacion.js`.
- `test/e2e/carga.js` falla en Windows («calle se pide después del primer cuadro»): es del entorno; en el CI pasa.
- **Goldens:** `UPDATE_GOLDEN=1 node --test test/golden.test.js` (campaña; el del Club, igual con `test/club.test.js`) y `node test/e2e/dibujo.js --update` (lo que se pinta). Solo cuando el cambio es a propósito, con el diff del JSON en el PR.

### Consideraciones técnicas

- La simulación usa un timestep de 1/240, con impulsos adicionales calibrados sobre los contactos de Rapier para favorecer el volteo. La física todavía requiere evaluación crítica.
- PWA: `fullscreen`, vertical, `#0d1818`. El service worker solo se registra en https o localhost.
- La caché del service worker lleva el hash del HTML compilado: cada deploy instala una nueva y borra la vieja, copiando sin bajar lo que no cambió. Quien ya instaló la app ve la versión nueva en la segunda apertura.
- `vercel.json` sirve `sw.js` con `Cache-Control: no-cache` (no quitarlo: sin eso las actualizaciones se atrasan) y `a/*` como inmutable.
- `vercel.json` solo despliega `main`. Un build cancelado con `ignoreCommand` también consume cuota. La marca `[preview]` no hace nada: para probar, `npm run build` y servir `dist/` por HTTP.
- `.gitignore` ignora `*.png`, menos `icons/` y `assets/`.
- **Ganchos solo de prueba:** se escriben `globalThis.__algo?.…` y se suman a `TEST_HOOKS` en `tools/build.js`, que los quita del sitio y los deja en `Tazos.html`.
- **Máscaras:** `src/render/masks.js` lo genera `tools/masks.py` ([ADR 0001](docs/adr/0001-mascaras-de-impresion.md)). Su huella `source` incluye la ruta de cada insumo y los bytes del script: moverlos la cambia aunque los píxeles sean los mismos.
- **Azar:** `src/rng.js` es la única copia. Al repartir partidas en hilos no basta adelantar un poco la secuencia: los hilos juegan casi lo mismo y el error sale falso. `tools/duels.js` separa cada trabajo cien mil sorteos.

### Herramientas y CI

- **CI ([ADR 0011](docs/adr/0011-main-siempre-en-verde.md)):** PR y `main` corren lo mismo, en trabajos paralelos: `estatico`, `unit`, `build`, `e2e` y `balance` en partes (`tools/ci-partes.json`), `club`, `mascaras` y `sonar`. `regression` los junta y es el check que exige `main`. Un script nuevo de `test/e2e/` o un bloque nuevo de balance se asigna a una parte, o el CI falla. Una prueba `test/*.test.js` entra sola.
- **Balance:** cada control vive en `tools/balance-bloques.js` con su límite y su margen; `-- --parte <bloque> --muestras N` mide cuánto se mueve por azar. La salida es determinista: compararla antes y después de un refactor dice si cambió algún número.
- **Formato:** Prettier; `.prettierignore` deja fuera `index.html`, los `.md`, `assets/` y los datos. El commit que formateó el repo está en `.git-blame-ignore-revs`: integrar con merge commit, no squash, para que el hash siga valiendo.
- **Lint:** ESLint, `eslint.config.js`. Los hallazgos viejos que tocan lógica llevan `eslint-disable-next-line` con «Deuda F0».
- **SonarCloud** exige 80 % de cobertura en código nuevo y mide `test/*.test.js`. Lo que corre solo en el navegador va en `sonar.coverage.exclusions`; los arneses viejos de `tools/` quedan fuera del análisis.
- **Vercel** instala `devDependencies` (ahí está esbuild) mientras el proyecto no defina `NODE_ENV=production`.

### Reglas del repo y ADRs

Las reglas verificables están en `tools/repo-rules.json` y las revisa `npm run check:repo`; cada error dice la regla, el ADR y cómo arreglarlo. Solo mira archivos versionados.

- **Markdown, raíz y tamaños ([ADR 0003](docs/adr/0003-reglas-del-repo.md)):** `.md` solo en su lugar; un módulo nuevo, en `src/`; código ≤ 600 líneas, pruebas ≤ 800, cualquier archivo ≤ 600 KB. Lo que ya no cumplía está congelado: solo puede bajar, y al bajar se fija con `npm run check:repo -- --update-baseline`. Al mover un archivo de la línea base, su clave se renombra a mano. También congela las esperas fijas (`waitForTimeout`) de `test/e2e/` y pone tope a este HANDOFF.
- **Build ([ADR 0006](docs/adr/0006-carga-inicial.md)):** `npm run check:repo -- --bundle`: topes de `dist/index.html`, de la primera descarga y del sitio completo. Al tope hay que decidir, no subirlo por costumbre: el de la primera descarga es lo que siente quien entra.
- **ADR ([ADR 0004](docs/adr/0004-como-escribimos-adrs.md)):** nombre, título, estado y que cada regla cite el suyo.
- **Modos ([ADR 0005](docs/adr/0005-modos-de-progresion.md)):** los ids de un modo y de sus encuentros solo se escriben en `src/modes/<id>/`, `test/` y `tools/`; de un modo solo importa el registro `src/modes/index.js`.
- **Sin números mágicos ([ADR 0007](docs/adr/0007-sin-numeros-magicos.md)):** el tuning va en una constante o tabla con nombre. Lo viejo está congelado en `eslint-suppressions.json`; si baja, `npm run lint:prune`.
- **Tipos ([ADR 0012](docs/adr/0012-tipos-sin-migrar.md)):** JSDoc y `src/contratos.d.ts`; `npm run lint` los revisa. Lo viejo está congelado por archivo en `tools/types-baseline.json`; si baja, `npm run types -- --update-baseline`.
- **Capas ([ADR 0013](docs/adr/0013-capas-y-estado.md)):** qué capa importa de cuál, cero ciclos, quién escribe `state` y qué módulos son puros. Lo revisan `check:repo` (`tools/check-capas.js`) y `lint`; lo viejo está congelado en `capas` de `tools/repo-rules.json`.

### Un solo pulso y el primer tiro (ADR 0009)

Un pulso para todo el juego y sin doble turno en el primer tiro de la partida; casos y porqué, en el [ADR 0009](docs/adr/0009-un-pulso-y-primer-tiro.md).

- `PULSE` (`src/match/rules.js`) lo comparten el jugador y los rivales. **No se toca para ajustar un modo:** se mueve la puntería, la fuerza o la apuesta de sus rivales (`rivals.js`, `canal.js`, `src/modes/club/config.js`).
- **Lola vive entre dos controles que se oponen:** con menos rachas contra el novato, pierde más contra quien desliza recto sin mirar. Su inclinación (0.43 a 1.025) está a medio camino. Mover además su fuerza no abrió más margen. Los límites (31 % y 43 %) son lo que daba el juego antes del ADR 0009 más el error de 600 partidas.
- **Rebe, entre Toño y Chuy:** hoy le gana 28 % el aprendiz, 79 % el experto y 10 % el novato (bloque `rebe`). Con menos fuerza el experto sube a 85 % sin que el aprendiz mejore: lo que lo frena es que ella voltea de a varias.
- **Toño martillea, Rebe barre y Chuy elige;** Memo y Lola, lo clásico. Es dato (`style.tecnicas` en `rivals.js`), con su propia puntería, y lo elige `src/match/tecnica.js`. Los anfitriones de Canal 99 y los examinadores del Club no llevan `tecnicas`: tiran como siempre.
- **Conocido:** entre manos buenas gana casi siempre quien va segundo. Es el precio de una regla sin excepciones; el volado reparte quién abre.

### Llaves de arte (M3)

La cara de una chapa se pide con una llave de texto (`src/artkeys.js`): `c<id>` o `e<edición>`, más `+holo`, `+m<marca>` y `@<toma>`; por ejemplo `c7+holo+m4@b`. Se arma con `variant(key, {…})`, nunca con aritmética. Una toma nueva es una entrada en `TAKES`; una marca nueva, subir `MARKS`. La hoja `editions.webp` es 2×2: una quinta edición pide otra hoja. Las llaves solo viven en memoria: el guardado no las lleva.

### Guardado robusto (refactor F4)

`src/save.js` lee, migra, repara y respalda; es lógica pura y se prueba en Node. La clave es `tazos.v1` (nombre histórico) y el esquema va en `version` (`VERSION`). Cada modo guarda lo suyo en `state.progress[<id>]`, con versión propia.

- **Nunca se pierde un guardado.** Antes de migrar, reparar o empezar de nuevo, el texto crudo se copia a `tazos.backup.<fecha ISO>` (los 5 más nuevos). Si no se puede respaldar, no se toca y la sesión corre en memoria.
- **Un guardado del futuro no se pisa:** se juega una cuenta nueva en memoria y se avisa. `loadSave` no lanza nunca.
- Una versión nueva es un paso en `steps` y un fixture en `test/fixtures/saves/`. Después de los pasos, `normalize()` completa y repara campo por campo, también por dentro (`src/cuenta/repara.js` y el `repara.js` de cada modo); una partida a medias que no se puede jugar se quita y se avisa.
- **Recuperar un respaldo a mano:** en la consola, `localStorage.setItem("tazos.v1", localStorage.getItem("tazos.backup.<fecha>"))` y recargar.
- **Riesgo de un rollback:** el código viejo no lee una versión más nueva; no la pisa, pero el jugador ve su cuenta vacía. Un rollback conserva el lector de la versión actual. Uno a antes de C5 borra además la chapa 57 al cargar (queda en el respaldo).

### Modos de progresión (ADR 0005)

El [ADR 0005](docs/adr/0005-modos-de-progresion.md) dice cómo entra un modo: datos más sus módulos en `src/modes/<id>/`. Los contratos vigentes están en sus enmiendas, una por fase. Lo que hay que saber para no romperlos:

- **Motor (M4 y M5):** una sola implementación de la partida para el juego y las simulaciones. `m` es JSON entre turnos, y reabrirlo juega igual. Las reglas de un modo entran como hooks y no escriben fuera de `m`.
- **Encuentros y formatos (M7):** un programa, un rival o un examinador es dato; `street`, `budget` y `mangas` cuentan los tiros. `createMatch` siempre saca una extracción del volado.
- **Modificadores (M8):** cada regla y cada comercial es un módulo de `mods/` con hooks de una lista cerrada (`HOOKS`).
- **Temas (M9):** `Theme` es dato: piso, entrada, corte, motivo, remate, sonido y háptico. El CSS de un modo va en su `css`. Los `@keyframes` llevan el prefijo de su archivo: los nombres son globales.
- **Pantallas (M10):** las vistas de `src/ui/screens.js` son puras y no importan arte; `game.js` les da el `kit`.
- **Bus de progreso (M6):** cada modo avisa y anota lo suyo en `progress.js`. Nada entra al álbum si no es por `grant`, con llave para que se entregue una sola vez. Se guarda antes de mostrar.
- **Assets por modo (M12):** cada modo declara sus paquetes en su `index.js`. **El código de un modo no importa arte:** lo nombra por su llave, o el build y las pruebas en Node se rompen.
- **Todo lo que otorga, cobra o cierra es idempotente:** recargar en cualquier punto no lo repite.

### Carga inicial (UX-1)

El porqué y los topes, en el [ADR 0006](docs/adr/0006-carga-inicial.md); para medir, `npm run build && node tools/medir-carga.mjs`.

- Un jugador nuevo espera solo wasm, juego e `inicio` (2.1 MB con brotli hasta el primer tiro, contra 6.4 antes de UX-1); `calle` y luego `canal` bajan tras el primer cuadro, y después se registra el service worker. Con un guardado, el arranque espera a los paquetes de la calle y de Canal 99. El del Club baja solo con carta o membresía.
- **Una pantalla con chapas que el jugador no tiene, o con arte de un modo, va envuelta en la puerta de ese modo** (`con.calle`, `con.canal99`, `con.club`): si lo suyo no llegó, espera con avance, y sin señal ofrece reintentar. La carpeta del arte decide el paquete (§4.1, «Integrar arte»).
- El loader dice «Solo la primera vez», sin cifra de MB: decisión del PO.
- Una página abierta durante un deploy que todavía no bajó un paquete encuentra los archivos viejos borrados: el aviso recarga a la versión nueva.
- El build falla si no encuentra el wasm de Rapier exactamente una vez: revisarlo al actualizar Rapier.

### Rendimiento en iPhone

Reporte del dueño en TestFlight: «se siente como 20 fps». El teléfono estaba en ahorro de batería; en modo normal va muy bien.

- **iOS pone un tope de 30 con el ahorro de batería** (y con calor extremo): WebKit reduce `requestAnimationFrame` a la mitad ([`AnimationFrameRate.cpp`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp), [bug 215745](https://bugs.webkit.org/show_bug.cgi?id=215745)). No encontramos cómo quitarlo desde la página ni desde la app.
- **Lo que mantiene el juego fluido con ese tope** (`src/cuadro.js`): el mundo del próximo tiro se arma por partes desde que te toca (`engine.prepare`); hay un dibujo por cuadro, con la última posición del dedo; una capa que no cambió no se rehace (`firma`); la pausa, la cámara lenta y el sobre duran lo mismo a 30 que a 60 (`reparte`, `compas`).
- **Código nuevo que dibuje pide `redraw()`, no `render()`, desde un evento.** `test/e2e/cuadros.js` cuenta dibujos y llamadas a WebGL por cuadro.
- **El medidor:** Ajustes, cinco toques al título. Deja la mesa quieta dos segundos, juega unos tiros y toca «Copiar informe». «Tope 30» es el ahorro de batería o el calor; «El juego tarda de más» señala código y dice qué etapa; «no es el código del juego» señala la GPU o el sistema. Nada sale del teléfono.
- Para medir en la máquina: `tools/cuadros.mjs` (Chromium, 393×852 a 3x). El WebKit de Playwright en Windows dibuja sin GPU: sirve para comparar, no representa a un iPhone.
- **Supuesto, sin medir:** que CPU a 4x–6x se parezca a un iPhone 8 o X en ahorro de batería. **Queda:** al caer la mesa se puede perder un cuadro, con todo ya quieto.

## 6. Cómo funciona hoy

Lo que el código no dice solo: las decisiones del dueño, lo que se probó y no, y lo que hay que cuidar al tocar cada parte. Los números viven en el código.

### Criterios de pantalla

Salen de playtests y son del dueño. Valen para cualquier pantalla nueva.

- **Un dato, un lugar.** Durante el tiro solo es permanente lo esencial: de quién es el turno, el marcador, los tiros que quedan, el poder activo y los botones que se tocan. Lo demás está en la pausa o es efímero (2.6 s).
- **Si el momento ya lo dice, el texto sobra.** Una regla o un poder se ve en una miniatura y se dice en 8 palabras o menos.
- **El juego no narra cada tiro** (zona, inclinación, fuerza y consejo). Se quitó por decisión de producto: volver a ponerlo cambia el juego.
- **Reglas y frases sin tácticas.** La regla dice qué pasa, no qué te conviene. Los anfitriones tienen personalidad, no consejos.
- **Los avisos no estorban el tiro:** no reciben toques, no alargan una espera y duran poco. Una entrada de pantalla dura a lo más 800 ms y un corte 450; se saltan con un toque.
- Movimiento reducido: nada se mueve y todo se entiende. Solo se animan `transform` y `opacity`. El texto chico sobre papel usa `--chili-text`, no `--chili`.
- Se revisa a 320×568 y 390×844. Las acciones quedan a la vista sin bajar.

### La mesa

- **Encabezado** (`src/hud.js`): uno solo para todos los modos: menú, letrero de turno y marcador; debajo, a la derecha, lo que se toca. Cada modo arma su vista y `paint` no sabe de cuál viene. Con menos de 750 px de alto la etiqueta de poder no cabe: queda el ícono y, al tocarlo, un globo. En la reta el letrero dice «Tira Ana» (decisión del PO).
- **Pausa:** una sola para todos los modos, con la regla, «Cómo se gana» y las salidas del modo. En pleno tiro, el menú la deja pedida y abre al caer. Abrir cualquier pantalla cancela el tiro del rival que aún no sale; al continuar empieza su turno de nuevo, una vez.
- **Una partida terminada ya está liquidada y guardada** antes de mostrar el resultado. El menú en ese momento enseña el resultado.
- `question()` es la única que abre `#ask`; quien pregunta pone siempre su texto y sus dos botones.
- **Resultado:** empieza por la causa (los tiros, la mesa vacía, el desempate o la regla del programa si decidió).
- **Quién es dueño de la partida:** `here()` busca el shell (Canal 99, el Club o la calle, que se queda con lo que nadie reclama). `game.js` no pregunta en qué modo está. Cada pantalla es un `create…(host)` o `shell(host)`; su encabezado lista lo que pide.
- **Qué se queda en `game.js`:** `render()`, `launch()`, `turnReady()`, el turno y el dedo comparten estado; sacarlos solo movería el acoplamiento.
- **El dibujo:** el lienzo de WebGL es una capa entre la mesa y la de efectos. Nada de copiar un lienzo a otro, leer píxeles ni sombras difuminadas por cuadro. Las caras se preparan antes del tiro (`warmUp`). Hornear los acabados en el build se decidió que no: sumaría ~2.8 MB para ahorrar milisegundos una vez por sesión. Si se quieren conservar entre sesiones, el lugar es Cache Storage, con la llave `source` de `masks.js`.

### Los tres tiros

`src/match/stroke.js` (física de cada uno), `tecnica.js` (qué pide la mesa) y `src/render/aim.js` (los medidores). Por alto del agarre, en partes de la mesa:

| Agarre | Qué es | Contra qué rinde |
|---|---|---|
| hasta 0.714 | Martillazo: al centro y fuerte | Torre de tres o más: tres chapas, o nada (un experto falla 1 de 4) |
| 0.754 a 0.819 | Precisión: al borde | Todo; voltea dos de la torre |
| desde 0.837 | Barrido: fuerte, a la primera | Una fila |

- **La precisión tiene toda la zona donde el canto muerde** (`TILT`), y el barrido empieza donde ella termina, bajo la chapa. No mover `GRIP.lower` más arriba: con 0.66 la precisión se quedaba en 17 px y el aprendiz completaba 3 % de las programaciones de Canal 99 (hoy, cerca de 48 %).
- **Entre precisión y martillazo queda el pulgar en reposo** (0.742), que no muerde a propósito: quien desliza sin pensar no voltea. El medidor lo deja en crema. Verde es solo donde muerde.
- **El fallo del martillazo es de la mano:** pide el centro (un cuarto de radio) y fuerza de 0.7 o más, donde el pulso ya pesa. No hay otro azar.
- **Al abrir, el martillazo voltea dos a lo más** (`first` en el tiro guardado, `SLAM.tight`): la torre recién armada aguanta. Vale para el rival y en todos los modos.
- **En la calle el martillazo casi no conviene a quien ya no falla:** si repites al voltear, dos tiros seguros valen más que uno de tres que falla 1 de 4. Le sirve a quien necesita tres de un golpe.
- **Balance:** bloques `tecnicas` y `lectura` (`tools/balance-tecnicas.js`). Todas las manos simuladas, también en campaña, Club y pulso, sacan la técnica del agarre, como el juego.

### Primeros tiros

Sale del primer tester: soltaba la chapa en vez de lanzarla y no sabía del canto.

- **La mano** (`src/ayuda.js` decide, `src/ui/ayuda.js` pinta) hace el gesto real sobre tu chapa, hacia la torre, en el primer tiro de cualquier modo. Se da por aprendido con tres tiros de fuerza 0.5 o más. El canto sale una vez, después. El martillazo se presenta a las 2 victorias (`matches.won`), con una torre de cuatro o más enfrente y nunca en el tiro que abre la partida (ahí voltea dos a lo más), y el barrido a las 4; nunca los dos seguidos. Es una tarjeta sin figura, y `ayuda.tecnicas` (opcional) cuenta las vistas. Antes de eso funcionan igual: su tramo del medidor sale tenue y sin nombre, y Calentar no pregunta por ellos. Una cuenta con rastro de juego no ve ninguna; se piden en Ajustes y en la pausa, «Cómo se lanza».
- **Soltar sin impulso no es un tiro** (`slip`, `src/match/gesture.js`): no gasta nada, lo dice y repite la mano. El corte es fuerza 0.3, donde la física da cero.
- `test/ayuda.test.js` y `test/mano.test.js` hacen en el motor el gesto de la animación: si cambia la física, el gesto o el encuadre, avisan.
- Los e2e que tiran usan `test/e2e/dedo.js`, un dedo con reloj propio: en una máquina lenta, la pausa entre eventos se leería como frenar.

### Inicio, sobres y álbum

- **El inicio** (`src/ui/home.js` pinta, `src/cuenta/etapas.js` decide) no conoce modos: cada shell da su `entry()` (tarjeta, renglones y grupo) y `game.js` las junta.
- **Una sola acción dorada por visita:** «Aprende a tirar» (Calentar) a quien nunca ha tirado, «Seguir · …» si hay una campaña a medias, y si no, «Jugar». La carta sin abrir va arriba, nunca en dorado. Con dos campañas a medias manda el orden de los modos: el guardado no dice cuál fue la última.
- **Se descubre por etapas**, sin guardar nada nuevo. A quien nunca ha tirado (`novato`) solo se le muestran Álbum y Sobre; Canal 99 le espera en «A jugar». Tras entrar a Calentar o tirar en cualquier modo aparece Canal 99 y Calentar se va a «A jugar» → Práctica. Logros, con rastro de una partida (`jugo`); el regalo Aqua, con eso o con el primer sobre. Lo que aparece durante la sesión entra con una animación breve.
- **Las chapas junto a tu lanzador son tuyas** (`acompanan`): a la izquierda la más especial, a la derecha la última que te llegó; si faltan, las iniciales, que ya vienen en la primera descarga.
- **El héroe mide lo que dejan los botones** (`src/ui/inicio.css`, con unidades de contenedor): una opción más o menos no pide medidas nuevas. En el inicio nada se anima sin fin.
- **Sobre gratis:** tres chapas cada 24 h, no se acumulan. Se confirma y se guarda al abrirlo, antes de rasgarlo. Si el reloj retrocede, la espera nunca pasa de 24 h. Los sobres de logros y los de bienvenida son aparte. Un guardado viejo sin `timer` respeta su última apertura.
- **Bienvenida** (`src/welcome.js`): solo una cuenta nueva recibe tres sobres; si en los dos primeros no salió algo especial, el tercero lo asegura. No adelantan la invitación del Club (decisión del PO): sus diseños no suman a `designs.new`.
- **Cupos de De a devis** (`trato` en `rivals.js`, reglas en `src/modes/calle/apuesta.js`; decisión del dueño): cada rival acepta y pone ciertos acabados y trae al día unas cuantas chapas nuevas (personajes que no tienes): Memo, Lola, Toño y Rebe 1, Chuy 2. El código admite un cupo de 0 (siempre repetidas), aunque hoy nadie lo usa.
  - Sin cupo siguen jugando y ponen repetidas. **Nunca hay energía, monedas ni bloqueo por tiempo.** De a mentís no tiene cupo ni acabados.
  - El cupo se gasta al ganar la nueva (`collection.finish`), no al verla. La ventana de 24 h empieza con la primera que ganas y las devuelve todas juntas; usa el reloj del sobre (`packClock`).
  - Lo que un rival te ganó no gasta cupo. Si lo ganó antes de esta regla y ya no lo acepta, pasa al más fácil que sí (`handOver`).
  - Las lenticulares y las Eclipse son de plástico: van con quien acepta plástico. El Yeti holográfico no se surte a los rivales.
  - `node tools/album.js` simula cuánto tarda en llenarse el álbum: correrlo al tocar un cupo, un acabado o la puntería de un rival.
- **Repetidos en De a devis** (`src/modes/calle/repes.js`): el filtro abre en lo que te sobra y siempre conservas una de cada chapa. Una edición de maestría no cuenta como copia.
- **El total del álbum crece con cada pieza nueva:** ninguna meta, sobre de logro ni invitación se mide contra él.
- El álbum esconde la chapa del Club hasta que la tienes: ni hueco, ni cuenta, ni filtro.

### Maestrías, logros y ediciones

- Una pestaña por modo que declara logros en `src/modes/<id>/progress.js`, y al final las maestrías: una ruta por acabado con tres metas (precisión, cantidad y victorias) y una edición ilustrada al completarla. **Nunca mejoras de potencia ni retos diarios.** El Club todavía no declara logros.
- Práctica, reta local y tiros rebobinables no cuentan para récords. Ganar con un lanzador Aqua o Maldito no suma a las maestrías de los otros acabados.
- El aviso de desbloqueo es uno solo y sale de lo que anotan los suscriptores del bus.
- Un modo no importa `src/mastery.js`: lee el registro, y el ciclo cambiaría el orden en que se suscriben al bus.
- **Qué volver a probar si se tocan:** guardado anterior, recarga, entrega única, abandono, cambio de material, sobres y filtros; la portada en 320×568 y 390×844; sin sonido y con movimiento reducido; las ediciones en mesa y en álbum.

### Canal 99 (TeleChapas)

Una programación de sábado de 1999: dos programas sorteados de cada bloque y Tito al cierre. Ganarla completa da un lenticular exclusivo. Se juega con chapas prestadas: el inventario nunca cambia. Diseño original en la rama `design/canal-99-teletazos`.

- **Formato** (decisión del dueño): seis turnos por lado, alternados. Si volteas, el tiro siguiente es libre; la racha topa en tres tiros seguidos (con tres libres, una de Pancho era de cuatro sin que tocaras la mesa). Así cada lado tira sus seis turnos y quien abre no se lleva medio partido con una racha.
- **Cierre anticipado:** termina en cuanto el resultado ya no puede cambiar. Es conservador a propósito: si ni así alcanza para empatar. Mientras manda Vicky no cierra: su repetición puede quitar volteos. En Tito casi nunca se da, porque cada tiro cuenta una pila entera; acotarlo más dejaría de ser seguro.
- **Revancha:** una por programa, la abres tú, con pila y azar nuevos de una semilla propia. La segunda derrota corta la señal; rendirse cuenta como derrota.
- **Premio:** uno de los cinco programas de esa programación, y siempre antes uno que no tengas. Los exclusivos nunca salen en sobres ni con rivales. Al juntar los ocho llega, una sola vez, «Elenco de Canal 99», que no se arriesga.
- **Salir y seguir después** guarda el programa aparte de la partida de la calle y no gasta la revancha.
- **Los programas:** Súper Pancho tira con todo; Mugre y Pelusa se turnan sobre dos torres; las Chicas cambian de poder cada ronda (Itzel, gravedad; Vicky, repetir; Nina, imán); Capitán Mandíbula trae tres chapas con escudo; en Rocco, el rebote en la pared del fondo vale doble; el Profesor copia la marcada que sobrevive; con Gallo cargas un tiro a cambio de otro. La chica de la gravedad es **Itzel** y no Lola: Lola es la rival de la calle.
- **Tito, jefe final** (`mods/tito.js`): al mejor de tres mangas de tres tiros por lado. Las dos primeras repasan reglas de tu sábado y la tercera es Fin de transmisión. Vicky y el Profesor quedan fuera del repaso: su regla no cabe en una manga de uno y uno. Lanzador metálico y la mejor puntería del canal.
- **Rocco** (la CPU) no rebota. A ciegas, rebotar no conviene; con puntería, sí: hay un control de balance para las dos cosas.
- **Dificultad:** se mueve la puntería de cada anfitrión (`style.aim`), no su fuerza ni las reglas. Meta: el aprendiz completa entre 35 % y 60 % de las programaciones, y ningún programa es más difícil que Tito. Hoy `npm run campaign` da 7 % el novato, 52 % el aprendiz y 100 % el experto; el aprendiz junta los ocho en 17.1 programaciones.
- **El regalo al ganar** (`regalo.js`, `comerciales.js`): dos productos caen sobre el piso, un toque y es tuyo. Hay un lugar por programación. El par se decide y se guarda en la misma escritura que la victoria. Se ofrecen los cinco; el par nunca incluye uno que choca con el programa que sigue. Lo que suma cada uno, en puntos de victoria (novato · aprendiz · experto): Pegatodo +13.0 · +11.7 · +0.7, Dinamita +10.7 · +7.5 · +0.3, Rebobín +7.2 · +6.7 · +0.4, Relámpago +5.9 · +5.7 · +0.2, Rayos X +5.8 · +8.1 · +0.6 (margen de 95 %: hasta ±2.9 con novato y aprendiz, ±1.2 con el experto). No valen en desempates ni en la última manga de Tito.
- **Un regalo sin usar al cerrar la programación se pierde**, y se dice. No pasa a la siguiente: cambiaría el sorteo de sus marcas y el balance.
- **Refresco Relámpago:** dos turnos gratis (`TURNS`, `mods/refresco.js`): el primer tiro de tus dos próximos turnos no se descuenta. Un fallo sí pasa el turno; por eso no se confunde con Rebobín. No sale con Tito.
- **Lentes Rayos X:** te marca dónde pegarle (`marca.js`). Si apuntas cerca de la marca, el tiro va a ella, con buena inclinación y sin temblor; si apuntas lejos, sale como cualquier otro y el poder se gasta igual. La fuerza siempre es tuya. Lo que fija cuánto ayuda es `MARCA.holgura`: con 0.3 el novato no gana nada.
- **El poder en la mesa** (`poder.js`, `instantes.js`): vive junto a tu mano; un toque lo pone y otro lo quita mientras no tires.
- **La entrada** (`entrada.js`, `reglas.js`): una regla nueva se detiene en su cortinilla; una que ya jugaste pasa como franja de dos segundos. Cada programa tiene su look, sting, háptico y corte, sin repetirse (`themes.js`). Tito es un show en vivo: su tema solo trae el piso; darle sting y corte pide completar `tito` en `themes.js` y llamarlo desde `live()`.
- **La cámara se reencuadra antes de cada tiro** y así se queda: se midió, y el blanco se mueve menos que sosteniendo el encuadre. Es un control de balance.

### El Club de la Última Chapa

Cuatro examinadores en orden fijo: El Coleccionista, Madame Fortuna, Don Quebranto y El Número Cero. Contrato y enmiendas, en el [ADR 0005](docs/adr/0005-modos-de-progresion.md) (C1 a C5 y «Examen del Club v2»); la guía del segundo examen (revisión 2), en [`docs/estetica/club-examen.md`](docs/estetica/club-examen.md). El reglamento con que empieza un intento nuevo es la revisión 3, y está en `src/modes/club/vidas.js`, `examen.js` y `cambista.js`; lo ajustable, en `config.js`.

- **Cómo se avanza:** se empieza con cuatro chapas de plástico que pone el examen y cada prueba se gana o termina el intento. Entre pruebas, el Cambista ofrece tratos. El álbum no se toca hasta la admisión.
- **Un intento guardado conserva las reglas de su revisión**, incluso entre pruebas. Las pantallas de revisiones anteriores siguen en `view.js`.
- **La invitación** llega con la primera de tres condiciones (`INVITE`): completar Canal 99, 10 rondas ganadas o 10 diseños nuevos. Es una sola carta para siempre, sale solo en el inicio y nunca encima de un premio sin abrir. **Antes de ella, nada en la pantalla nombra al Club.** Su apertura está en `carta.js` (gesto, golpes de sonido) y `carta*.css`: los tiempos van en `carta-abre.css` y se repiten en `ABRE` y `COMPAS`.
- **El premio:** una pieza del saldo y una chapa Eclipse por victoria: primero los cuatro examinadores (57, 98, 99 y 100), protegidos, y después copias que se pueden apostar. Las que se deban se cobran al entrar, hasta 12 por visita.
- **La torre más grande es de 16 chapas** (`STAKE.rivalMax`): con más, baja de 60 fps y ya no se lee en un teléfono. Si algo sube la apuesta, volver a medir con `node tools/medir-club.mjs` (`GPU=1`).
- **Temas** (`themes.js`, `temas/`): cada examinador trae mesa, ficha, corte, motivo y remate; `test/club-themes.test.js` dice qué debe cumplir uno.
- **Gate** (`npm run club`): aprueban 5–15 % los novatos, 30–50 % los aprendices y 75–90 % los expertos. Hoy, 12, 32 y 82 % (600 intentos).
- El aviso de su puerta, «Abriendo el expediente…», está aprobado por el PO.
- **Límites conocidos:** con la carta pendiente y sin red ni caché, no aparece hasta tener señal. Sin WebGL, el Eclipse se pinta con franjas. Al cerrar una prueba se puede perder un cuadro (p95 33 ms). El barrido del Coleccionista pasa por debajo de la pila del rival.

### Mazmorra Infinita: los Malditos

32 personajes (`src/dungeon.js`, ids 66–97) con dos caras: mantener el dedo en la vitrina, o un golpe en la mesa, abre la otra. El canon está en [`docs/Lore/mazmorra-infinita.md`](docs/Lore/mazmorra-infinita.md); el dibujo, en `src/render/curse*.js`.

- **Dónde salen:** 10 % por pieza en el sobre diario y en los de bienvenida. Ni en el regalo Aqua, ni en los sobres de logro, ni en las campañas.
- **Acabado propio, no plástico:** solo se iguala con otro Maldito, y de a devis solo los juega Chuy. El que pierdes queda con él y es lo primero que pone. Contra un protegido nunca sale uno.
- **La segunda cara** va en su propio paquete (`malditos`), que nadie espera: si no ha llegado, se ve la primera.
- **En la mesa, golpe a golpe:** cada golpe abre parte de la segunda cara en la chapa golpeada y en el lanzador, si son Malditos. Un golpe normal (impulso de 20 a 45) abre cerca de un tercio; con tres o cuatro queda entera, y ninguno la completa solo (`HIT`, en `curse-wounds.js`). Dura toda la partida; al recargar empieza limpia, porque no va en el guardado.
- **La grieta la pinta el material de la chapa** (`curse-shader.js`): en cada cuadro solo cambian unos números. La segunda cara sube a la GPU en los ratos libres con la mesa en calma, nunca en pleno tiro. Sin WebGL, y en la chapa que vuela a su pila, la dibuja `paint` (`curse.js`) con la misma forma (`curse-cracks.js`).

### Volteazo: nombre, logo e ícono

- **La pieza es «chapa», en femenino.** Los acabados siguen en masculino («Metálico», «Maldito»): son el nombre del acabado. El doble sentido con la cerradura del Club se queda sin explicar.
- **Lo que no cambia:** `tazos.v1`, la caché, los eventos, los ids, las rutas y la dirección web. `test/marca.test.js` falla si algo que se ve dice «tazo»; las excepciones van una por una.
- **La app instalada conserva su identidad:** el manifiesto no declara `id` y `start_url` no se mueve.
- **Al compartir** (`src/compartir.html`) va la dirección completa: si cambia el dominio, se cambia ahí.
- El logo es SVG (`src/ui/logo.js`); los íconos salen de `assets/marca/yeti.webp` con `npm run icons`.

### La app de iOS

El porqué, en el [ADR 0010](docs/adr/0010-app-de-ios.md). El flujo Codemagic → TestFlight ya está listo; lo que sigue es el release en la App Store (§2.1).

- **Compilar:** `npm run ios` corre en Codemagic, a mano o con una etiqueta `ios-*` o `release-*`.
- **El código nativo** está en `src/nativo/`; `juego.js` es lo único que el juego importa.
- **Ajustes** suma «Pasar mi partida» en la web y en la app, y «Privacidad» solo en la app. El mismo texto (`src/privacidad.js`) sale en `privacidad.html`.
- **Al salir de la app** calla, deja de vibrar, baja el guardado pendiente y abre la pausa. Con una pregunta en la mesa no pausa, porque la pausa la borraría.

### La app de Android

El porqué, en el [ADR 0015](docs/adr/0015-app-de-android-y-etiquetas.md). Es el mismo sitio que la de iOS.

- **Etiquetas:** `ios-*` sube iOS a TestFlight; `android-*`, Android a la prueba interna de Google Play; `release-*`, las dos. Android queda en borrador hasta que alguien lo publica en Play Console. Lo que hay que cargar en Codemagic está en `codemagic.yaml`.
- **Atrás** (`src/nativo/atras.js`) toca la salida de la pantalla por su nombre. **Una pantalla nueva con otra salida se agrega a `SALIDAS`.** Con una pregunta en la mesa no hace nada.
- **El ícono** es copia de `assets/marca/android/res`; la hace `npm run icons`. `play-512.png` es el de la ficha.

### Sonido y hápticos

- **Todo gesto despierta el audio** (`listen`, `src/fx/effects.js`), y volver a la página también lo intenta. iOS deja el contexto en `interrupted` tras una llamada o el bloqueo. Con el contexto dormido no se agendan sonidos: sonarían juntos al despertar.
- El interruptor de silencio de iOS calla el juego (Web Audio es «ambient»); cambiarlo sería decisión de diseño.
- **Hápticos** ([ADR 0002](docs/adr/0002-haptics.md)): `src/fx/haptics.js`, con catálogo y driver por plataforma. Se apagan aparte del sonido y del movimiento reducido. Nacen en efectos confirmados, no en el bucle del motor, y no se repiten al resolver un tiro recargado. Safari de iOS no expone la Vibration API; la app usa su driver nativo.

## 7. Pendientes

El roadmap está en §2.1. Aquí, lo que falta confirmar o decidir de lo ya hecho.

### Probar en teléfonos reales

- **Instalación de la PWA** en un iPhone y un Android.
- **«Traer una partida» en TestFlight:** que «Cambiando…» se vea bien y que «Recuperar la anterior» siga tras cerrar y reabrir la app.
- **Audio en iPhone:** llamada entrante, bloqueo, Siri, otra app con música, audífonos Bluetooth, y volver: el sonido debe regresar al primer toque. Volumen de los stings, los aplausos y los sonidos de los comerciales, que son clips existentes a otro tono: unos jingles propios habría que grabarlos.
- **Hápticos:** calibración.
- **Safari:** confirmar qué dispara el recorte que en Chromium se reprodujo al restablecer la transformación 2D con DPR 2 y 3. Contorno del título de las Chicas, onda del subrayado del Profesor y máscaras de Pancho.
- **Rendimiento:** Tito en un teléfono con el perfilador remoto (la referencia es `tools/perf.mjs`). Si se nota la composición de la GPU, la palanca es apagar los haces durante el vuelo.
- **Legibilidad en Canal 99:** si «Su turno» y el lado amarillo bastan; si 2.6 s alcanzan para leer un aviso y 2.4 s la tarjeta de manga; si se entiende «Manga 2» mientras llega la pila y el turno de regalo de Relámpago; si la estática de Fin de transmisión presiona sin estorbar; si el corte de Pancho o el relámpago de Gallo cansan.

### Balance con personas

Los perfiles novato, aprendiz y experto son modelos de mano.

- La meta de Canal 99, sobre todo con Profesor, Rocco y Tito; el rebote de Rocco; el uso real de los comerciales. La simulación nunca carga con Gallo ni guarda comerciales para Tito.
- Si la revancha de Tito se siente un partido nuevo. Si se quiere más rampa, el lugar es la puntería de Tito por perfil de cuenta.
- Las metas de las maestrías, con jugadores que tengan los cuatro acabados.
- **Club:** el aprendiz aprueba 34 % y su piso es 30 %; el novato, 13 % y su techo es 15 %. Tan cerca del borde, el gate puede salir en rojo por azar.

### Decide el dueño

- **Abrir con los tres tiros:** entre dos que leen la mesa gana casi siempre quien va segundo (ADR 0009), y el tope de dos al abrir lo deja así (abre y gana 1 %). Si el martillazo de dos al abrir repitiera turno, ganaría 72 %: cambia el ADR 0009.
- **Audio:** tras recargar a medio tiro, un sonido puede quedar agendado hasta el primer toque, porque `wake()` abre su ventana de gracia también sin gesto. Arreglo sugerido: abrirla solo con `e.isTrusted` y endurecer `nothingAsleep` en `test/e2e/audio.js`.
- **El sobre de los guardados sin `timer`:** hoy respeta la última apertura. Para dárselo listo, `d.last = null` en el paso 2→3 de `src/save.js`.
- **El aprendiz del Club:** ayudarle o mover su rango (arriba). Más muestra no lo saca del filo.
- Si Rocco debe rebotar a veces, y una palanca propia para Pancho, más allá de que se lea.
- Repetir el Club ya siendo socio solo da la pieza elegida (ADR 0005, §6 B8).
- Ya no hay forma de apagar la ayuda antes de aprender: solo tirar bien tres veces.
- El Club no lleva fichas de tiros, porque ahí se cuentan chapas.
- «Desliza el dedo sobre la tira» del sobre no cambia con mouse.
- Si se quiere la lectura del tiro más corta fuera de Canal 99; hoy enseña en Calentar.

### Deuda conocida

- **Quebranto (reglas de la primera revisión):** si el último tiro de la prueba sale en blanco, `mods/quiebre.js` saca la pieza sin reconstruir la mesa y el dibujo lanza un error; el remate y la hoja llegan igual.
- Con poco espacio, el diálogo del Profesor tapa parte de la pila (nunca la diana). Durante la oferta de Vicky, la pila del rival lleva el nombre de la chica que sigue.
- Si algún día una chapa del Club es holográfica o metálica, hay que regenerar las máscaras.

## 8. Cómo se trabaja

- Cuando se autorice una implementación, trabajar por fases, con una rama y un PR por fase.
- Apilar los PRs para realizar un único merge a `main`.
- Agregar pruebas de regresión para cada funcionalidad, y playtesting y revisión visual móvil después de cada fase. Verificar que el cambio consiga su objetivo.
- **Fusionar únicamente con CI verde.** Si `main` está en rojo, eso se arregla primero ([ADR 0011](docs/adr/0011-main-siempre-en-verde.md)).
- Verificar el despliegue de producción y no gastar builds de Vercel de más.
- Mantener las decisiones artísticas aprobadas.
- **Actualizar este HANDOFF en cada fase, reemplazando:** se cambia lo que dejó de ser cierto y se borra lo que se cumplió. Qué se hizo, cómo se midió y qué archivos tocó van en el PR. Tiene un tope de tamaño que revisa `check:repo` ([ADR 0003](docs/adr/0003-reglas-del-repo.md)).
- Correr `npm run check:repo` antes de empujar.
- No crear `.md` nuevos: el estado va aquí; una decisión de arquitectura o una regla del repo, en un ADR; una guía estética, en `docs/estetica/`. Una regla verificable entra en el mismo PR que su ADR.
