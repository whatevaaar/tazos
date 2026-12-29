# ADR 0014 · CSS por componente y colores con nombre

Estado: aceptada (2026-12-29).

## Contexto

Medido en `aaa77f4`:

- `index.html` tiene 4313 líneas, casi todas CSS en seis bloques `<style>`. Es de los archivos que más cambian: dos ramas que tocan pantallas distintas chocan ahí.
- El resto del CSS vive en cadenas de JS: trece hojas (`src/ui-css.js`, `src/hud-css.js`, `src/ui/*-css.js`, `src/modes/**/*css.js`) y trozos en los temas del Club. Cada una se agrega al final del `body` al cargar el JS. Prettier no las formatea y el editor no las lee como CSS.
- `index.html` nombraba 72 veces a los anfitriones de Canal 99 (`c-pancho`, `c-mugre`…). El ADR 0005 pide que eso viva en `src/modes/canal99/`.
- Los colores están a mano. El ADR 0007 dejó fuera el CSS en cadenas.

Censo de colores (`index.html`, `game.js` y `src/`; sin contar `#0000` ni las máscaras):

| Medida | Valor |
| --- | --- |
| Valores distintos | 718 (502 opacos; los demás llevan alfa) |
| Aparecen una sola vez | 567 |
| Literales sin nombre | 1052 en 48 archivos; 412 en `index.html` |
| Literales con nombre | 145 |
| Pares de opacos casi iguales (distancia OKLab < 0.02) | 614 |

La mayoría de los valores pertenece a un dibujo o a un rival. Los que se repiten en muchos archivos son pocos: `#ffd34d` (58 veces en 16 archivos), `#fff`, `#000`, `#16130f`, `#fff4d5`, `#0d1818`, `#32504b`, `#be5925`.

Restricciones: el CSS crítico de la carga sigue en el HTML y `dist/index.html` no pasa de 400 KB (ADR 0006); los módulos de `src/modes/` se importan en Node, para las pruebas y el balance (ADR 0005, §3.8); y ordenar no cambia un solo pixel.

## Decisión

### 1. El CSS vive en archivos `.css`, junto a su dueño

| Qué | Dónde |
| --- | --- |
| Colores compartidos | `src/ui/colores.css` |
| El loader | `src/carga.css` (como hasta ahora) |
| Un componente que usan varios modos o pantallas | `src/ui/<componente>.css`, en la lista de `src/ui/estilos.css` |
| Lo de un modo | `src/modes/<id>/…css`, en la lista de `src/modes/<id>/estilos.css` |
| Un rival o un programa | su propio archivo dentro del modo (`cortinillas/pancho.css`) |

Los `estilos.css` solo tienen `@import`, en orden de cascada. Un `.css` que nadie importa hace fallar una prueba.

### 2. El build las junta y las deja en el HTML

`tools/build.js` pasa las listas por esbuild, que resuelve los `@import` y quita espacios y comentarios (`minifyWhitespace`). No se usa `minifySyntax`: reescribe valores y fusiona reglas, y entonces ya no se puede comparar regla por regla.

El resultado va en `<style>` dentro de `index.html`. No es un archivo aparte ni entra en el JS.

- **Primera descarga.** El HTML y `juego.js` ya son parte de ella, así que mover CSS del JS al HTML no suma peso y quita su paso por el analizador de JS. Con esta adopción `dist/index.html` baja de 229 558 a 218 179 bytes (con brotli queda igual: 89 263 y 89 243).
- **Tope.** Las trece hojas en cadenas suman 87 KB de fuente, y otros 85 KB de módulos del Club mezclan CSS con código. Sin espacios ni comentarios, y quitándolos también de lo que hoy está en `index.html`, todo cabe en los 400 KB del ADR 0006, pero sin mucho margen: cada fase revisa el número.
- **Costo.** El CSS que hoy está en `juego.<hash>.js` pasaría a un archivo que no es inmutable. En la práctica los dos cambian en casi todos los deploys.

### 3. Orden de cascada

1. `src/ui/colores.css`
2. `src/carga.css`
3. Lo que queda en `index.html`
4. `src/ui/estilos.css`
5. `src/modes/<id>/estilos.css`, en el orden del registro
6. Mientras duren, las cadenas de JS, al final del `body`: las de `src/ui*`, y luego `mode.css`

Lo compartido va antes que lo de cada modo, y un modo gana a igual especificidad. Hoy la marca `/*ESTILOS_CSS*/` parte en dos el último bloque de `index.html`, justo donde estaba lo que se mudó. Después de ella solo queda la guía de Canal 99, que es la siguiente en salir.

No se usa `@layer`: una regla sin capa le gana a cualquiera con capa, así que mezclarlas con el CSS viejo cambiaría la cascada.

### 4. Colores con nombre

Un color se escribe una vez, en una propiedad CSS con nombre, y se usa con `var()`. Hay tres niveles:

1. **Compartidos**, en `:root` de `src/ui/colores.css`. Entra un color solo si cumple la misma función en más de un componente. Son doce: `--ink`, `--paper`, `--sun`, `--chili`, `--chili-text` y `--deep`, que ya existían, más `--crema`, `--noche`, `--vidrio`, `--oro-sombra`, `--brillo` y `--sombra`. Nadie más puede volver a definir esos nombres.
2. **Del modo**, en `:root` de `src/modes/<id>/colores.css`, con prefijo: `--canal-amarillo`, `--canal-crema`.
3. **Locales**, en la primera regla de la hoja, sobre el selector de su dueño y con su prefijo: `.c-pancho { --pancho-cielo: #1d4fc4; }`. Aquí viven los de una ilustración o un rival.

El nombre dice para qué sirve o qué es en el dibujo, no su valor. Una variante con alfa es otro color y lleva su nombre: `color-mix()` podría redondear distinto. Que dos colores tengan el mismo valor no obliga a unirlos si su función es otra.

**Los tonos parecidos no se fusionan.** Eso cambia el arte y lo decide el dueño (ver «Tonos por decidir»).

### 5. Colores en canvas, SVG y WebGL

- **Canvas 2D y SVG en cadenas de JS cuentan**, con la misma regla: `const TINTA = "#17211e"` o una tabla `{ tinta: "#17211e" }`. El canvas no lee `var()`, y pedir el estilo calculado en cada cuadro cuesta: por eso el nombre es una constante del módulo.
- `ctx.fillStyle = "#333"` y `{ color: "#333" }` cuentan como sueltos: dicen dónde va el color, no qué es.
- **WebGL no cuenta aquí.** Un `0xRRGGBB` es un número y ya lo cubre el ADR 0007. Los `vec3` de un shader quedan fuera de las dos reglas.

### 6. Ratchet

La regla `colores` de `tools/repo-rules.json` congela los literales sin nombre por archivo (`colores.baseline`). Un archivo nuevo empieza en cero, uno viejo no sube, y si baja hay que fijar la marca con `npm run check:repo -- --update-baseline`. Línea base al adoptarla: 919 literales en 48 archivos, 287 en `index.html` (915 de esta adopción, más cuatro que trajo el #211 a `src/ui/minis-css.js`).

- `index.html` solo encoge: ya lo garantiza `size.baseline` (ADR 0003), que baja de 4313 a 3340 líneas. Con esta regla tampoco suma colores.
- No nacen más hojas en cadenas de JS: las trece que hay están en `colores.cadenas`, y la lista solo se achica. Se reconocen por el nombre (`css.js`, `*-css.js`); una con otro nombre se ve en la revisión.

## Adopción inicial

- Los doce colores compartidos. Los cuatro nuevos con un valor muy repetido (`--crema`, `--noche`, `--vidrio`, `--oro-sombra`) se usan ya donde el valor era idéntico, en `index.html` y en el loader.
- Las cortinillas por programa, con los 72 usos de `c-<id>` de Canal 99, salen de `index.html`: 968 líneas. Lo propio de cada anfitrión va a `src/modes/canal99/cortinillas/`. La forma de la cortinilla y del corte va a `src/ui/cortinilla.css`, porque también la usa el Club.
- Queda en `index.html` un solo id de encuentro (`class="lola"`, de las pilas).

Sin cambio visual, comprobado de dos formas contra `aaa77f4`:

1. **Regla por regla.** Con los nombres resueltos, las 1557 reglas de la página son las mismas. Solo cambiaron de lugar seis (las dos del corte base, las dos de movimiento reducido, `c-funde` y `c-pop`), y una de ellas, que agrupaba el corte de todos con el de Pancho, se partió en dos. Ninguna compite a igual especificidad con lo que ahora tiene al lado.
2. **En pantalla.** Playwright a 320×568, 390×844 y 430×932, con y sin movimiento reducido: guía, las ocho cortinillas (asentadas y a media entrada), los siete cortes, la ficha y el corte del Club, inicio, menú de juego, mesa y loader. En 162 pantallas y 18 125 elementos y pseudoelementos, ningún estilo calculado cambió. De las 162 capturas, 160 son idénticas; en las otras dos difieren 11 y 5 pixeles, por 1 y 5 niveles de 255, el mismo ruido que hay entre dos capturas de `main`.

## Plan del resto

Cada fase es un PR sin cambio visual, con la misma comparación.

| Fase | Qué | Cuidado |
| --- | --- | --- |
| **1** | En `index.html`, cambiar por su nombre los literales idénticos a un color compartido (`#ffd34d` y otros) | Solo valores exactos |
| **2** | El resto de Canal 99 en `index.html` (guía, tele, show de Tito, bolsa, marcador) a su carpeta | `.regla` y `.lenti` también los usan otros: van a `src/ui/` |
| **3** | Las hojas de `src/ui-css.js`, `src/hud-css.js` y `src/ui/*-css.js` a `src/ui/*.css` | Pasan a ir antes que las de los modos. Hoy van después de las cortinillas: hay que comparar justo esas pantallas |
| **4** | Las cadenas de Canal 99 y de la calle (`mode.css`) a sus `estilos.css` | Mismo orden dentro del modo |
| **5** | El Club, un tema por PR | Sus temas arman selectores con `${C}` y URLs de arte: primero hay que separar lo fijo de lo calculado |
| **6** | Lo que quede en `index.html`, por componente: álbum, sobre, inicio, resultados, mesa | `index.html` termina con marcado y marcas del build, y sale de la línea base de tamaño |
| **7** | Nombres en canvas 2D (`ambiente.js`, `ritual.js`, `mesa.js`, `sparks.js`) y los tonos que decida el dueño | Lo segundo sí cambia el arte: PR aparte, con antes y después |

### Tonos por decidir

Cuántas veces aparece cada uno, entre paréntesis. Juntarlos cambia el arte; dejarlos también es una respuesta válida.

| Función probable | Tono principal | Casi iguales |
| --- | --- | --- |
| Oro | `#ffd34d` (58) | `#ffd04e` (1), `#ffdb48` (2), `#ffcc55` (2) |
| Amarillo de rótulo | `#ffd400` (11) | `#ffd21a` (8, insignia del Club), `#ffdc29` (1) |
| Amarillo eléctrico | `#ffe748` (7) | `#ffe852` (2), `#ffe14d` (2), `#ffe45c` (2) |
| Ámbar | `#ffc21a` (5) | `#ffc400` (3), `#ffc138` (2), `#ffbe21` (1), `#ffbd13` (1) |
| Texto claro | `#fff4d5` (10) | `#fff4dc` (3), `#fff7dc` (2), `#fff4d7`, `#fff5da`, `#fff5dc`, `#fff5cf`, `#fff2cd` (1 cada uno) |
| Papel | `#f6ead0` (4) | `#f5e7ca` (5, marfil del Club), `#f6ead2`, `#f5ebcf`, `#f6e9cb`, `#f8e9c6` (1 cada uno) |
| Papel blanco | `#fffaf0` (13) | `#fffdf1`, `#fff9e8`, `#fffef0`, `#fff8e4` (1 cada uno) |
| Tinta verdosa de botones y globos | `#17211e` (7) | `#142524` (4), `#141915` (5), `#0c1413` (4), `#101c1c` (4), `#0c1816` (3), `#16211e` (1). ¿O todos `--ink`? |
| Tinta morada | `#191722` (37, la del Club) | `#191128` (3), `#19161c`, `#17151b` (1 cada uno) |
| Fondo hondo | `#0d1818` (10) | `#0f1a19` (2), `#101917` (1), `#0b141a` (1) |
| Noche del canal | `#07091d` (22) | `#080829` (2), `#050829`, `#040624` (1 cada uno) |
| Cian de la tele | `#67eeff` (6) | `#65efff`, `#69edff`, `#77efff` (1 cada uno) |
| Rosa Pelusa | `#ff8fc8` (8) | `#ff8fc6` (1) |
| Chile | `#e2552b` (5) | `#e0582c` (1) |
| Canto del oro | `#be5925` (7) | `#bf6229` (1) |

## Consecuencias

- Un cambio en la cortinilla de un programa toca un archivo de unas 130 líneas, con formato de Prettier. Dos ramas de pantallas distintas dejan de chocar.
- Tocar un archivo de la línea base no obliga a limpiarlo, pero sí a no empeorarlo. Dos PR que bajan la misma cuenta chocan en `repo-rules.json`: el segundo rebasa y corre `--update-baseline`.
- Mover un archivo de la línea base es renombrar su clave a mano con el mismo valor.
- Las variables se heredan. Un nombre local sin prefijo puede pisar a otro: al adoptar esto, `--luz` ya era de los comerciales de Canal 99, y por eso el compartido se llama `--brillo`.

## Cómo pedir una excepción

1. Intenta antes cumplir: usa un nombre compartido o define uno local en la primera regla de la hoja.
2. Para un literal que no puede llevar nombre (un `<meta name="theme-color">`, un formato externo), sube a mano su cuenta en `colores.baseline`.
3. Una hoja que tiene que armarse en JS se agrega a mano a `colores.cadenas`.
4. En la descripción del PR, di cuál es y por qué. La aprueba el dueño al revisar.
5. Un color compartido nuevo no es una excepción, pero el PR dice qué componentes lo usan. Cambiar la regla para todos es un ADR que enmiende a este.

## Alternativas descartadas

- **Seguir con `*-css.js`.** No pide nada al build, pero el CSS llega con el JS, sin formato ni ayuda del editor, y cada módulo tiene que revisar si hay `document` para que Node lo pueda importar.
- **`import "./x.css"` desde el JS.** Node no importa `.css`: habría que poner un cargador en todas las pruebas y herramientas. Además, el orden de cascada saldría del orden de los imports.
- **Un `.css` aparte, con hash.** Suma una petición que bloquea la primera pintura y otra entrada al service worker y al manifiesto, para unos 100 KB de CSS.
- **CSS Modules, Sass o Tailwind.** Resuelven choques de nombres que aquí no hay, con una dependencia más y reescribiendo los selectores que leen las pruebas.
- **Nombrar los 718 valores.** 567 aparecen una sola vez: sería una lista de sinónimos del código hexadecimal.
- **Fusionar los casi iguales de paso.** Cambia el arte sin que nadie lo haya decidido.
- **Stylelint.** Cubre los `.css`, pero no el CSS en cadenas ni el canvas, que son más de la mitad de los literales.
- **Mudar todo en un PR.** Más de 5000 líneas que nadie puede revisar.

## Verificación

- `tools/check-repo.js` (`npm run check:repo`, regla `colores`; el código está en `tools/check-colores.js`): colores sin nombre por archivo, nombres compartidos que nadie pisa y hojas en cadenas de JS que no crecen.
- `test/check-colores.test.js`: qué cuenta y qué no en CSS, HTML, JS y canvas; el ratchet; que cada `.css` llegue al build y que cada `var()` de una hoja tenga quien la defina.
- `test/themes.test.js`: cada programa tiene su hoja y sus animaciones caben en los tiempos de su tema.
- `npm run check:repo -- --bundle`: el tope del HTML (ADR 0006).
- Al mudar CSS, comparar antes y después los estilos calculados y las capturas. Es una revisión del PR, no del CI.
