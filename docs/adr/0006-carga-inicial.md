# ADR 0006 · Carga inicial: HTML liviano y paquetes con hash

Estado: aceptada (2026-12-26).

## Contexto

Desde el primer commit con build (`ac38921`, 23-dic), `build.js` mete todo en un solo HTML: el JS, el arte en base64 y, desde que se usa `@dimforge/rapier3d-compat`, el wasm de Rapier también en base64 dentro del JS. La razón era práctica: `Tazos.html` se abre sin servidor (README), las pruebas de Playwright lo abren con `file://` y se puede pasar de mano en mano. La PWA (fase 46) envolvió ese mismo archivo: el service worker guarda `./` y nada más. Ningún ADR lo decidió.

Con Gen II y Canal 99 el HTML llegó a 11.6 MB (6.4 MB con brotli, como lo sirve Vercel): 37 % era el wasm de Rapier, 23 % los frentes de Gen I y II, 19 % Canal 99 y 5 % la hoja de ediciones. La auditoría UI del 26-dic lo marcó como el hallazgo crítico: un loader sin avance y, medido con brotli y la CPU a 4x, 8.5 s hasta el primer tiro en 4G y 34 s en 3G rápido. El tope del build del ADR 0003 (14 MiB sobre `dist/index.html`) ya no mide la primera descarga cuando el HTML deja de serlo.

Restricciones: offline completo tras la primera visita, instalable como PWA, `Tazos.html` autocontenido para pruebas y distribución, y no cambiar la jugabilidad.

## Decisión

1. **Dos salidas del mismo build** (`tools/build.js`):
   - `dist/` (producción): `index.html` liviano (CSS, marcado, fuentes y el cargador; ~230 KB) y `dist/a/` con archivos inmutables con hash en el nombre: `juego.<hash>.js`, `rapier.<hash>.wasm` y tres paquetes de arte `inicio`, `calle` y `canal` (`.bin`: los WebP concatenados tal cual, sin recomprimir; el manifiesto en el HTML da el desplazamiento de cada uno).
   - `Tazos.html`: el mismo cargador con las mismas entradas como `data:` URL y el JS en línea. Sigue abriéndose sin servidor.
2. **Qué se espera para abrir:** `wasm` + `juego` + `inicio` (banqueta, tazos 0–11, reversos de Gen I). Un jugador nuevo no ve otra cosa hasta que abre un sobre, juega contra un rival o entra a Canal 99. `calle` (frentes de Gen I y II, reversos de Gen II) y `canal` (Canal 99 y ediciones) se bajan, en ese orden, tras el primer cuadro. Esas pantallas los esperan con un aviso con avance (`conResto`/`conCanal` en `src/activos.js`). Con un guardado en `localStorage` (cualquier clave `tazos.*`: el guardado o un respaldo de `src/save.js`) el arranque espera todo, como antes: puede haber de todo desde el primer cuadro, y a quien ya jugó le llega de la caché del service worker.
3. **Avance real:** `src/cargador.js` corre en `<head>` antes que el CSS y el juego, baja cada entrada con `fetch` leyendo el stream y mueve la barra con los bytes recibidos (90 %) y las etapas del arranque (10 %: física, imágenes decodificadas, fuentes). Debajo, solo «Solo la primera vez» (sin cifra: los bytes sin comprimir no son lo que se transfiere).
4. **Rapier:** el plugin del build saca el wasm del base64 de `rapier.mjs` (falla el build si no lo encuentra exactamente una vez) y la inicialización recibe los bytes del cargador. En Node (pruebas, balance) Rapier no cambia.
5. **Service worker:** precachea `./`, manifiesto, íconos y todo `a/` (también `canal`, para jugar Canal 99 offline). Se registra después de que llegan `calle` y `canal`, así su precarga sale de la caché HTTP y no compite con la primera descarga. Un archivo con hash que ya está en una caché anterior se copia sin bajarlo. La caché sigue versionada por el hash del HTML y se borran las viejas al activar.
6. **`vercel.json`:** `a/*` con `Cache-Control: public, max-age=31536000, immutable`.
7. **Tope del build (enmienda la fila «Build» del ADR 0003):** `npm run check:repo -- --bundle` revisa tres cosas en `tools/repo-rules.json` (`bundle`):
   - `dist/index.html` ≤ 400 KB: el HTML vuelve a ser un cascarón; si crece, se coló arte o JS en línea.
   - Primera descarga (`index.html` + `juego` + `rapier` + `inicio`) ≤ 6 MiB sin comprimir (hoy ~4.95 MB). Es lo que espera un jugador nuevo; arte nuevo de una generación nueva va a `calle` por la regla del build, no aquí.
   - Sitio completo (todo `dist/`, lo que precachea el service worker) ≤ 20 MiB (eran 14 hasta la enmienda del 2026-12-29): al alcanzarlo hay que decidir, no seguir sumando.

## Consecuencias

- Primer tiro en 4G (CPU 4x): de ~8.9 s a ~4.5 s; en 3G rápido, de ~34 s a ~12 s. Transferido hasta el primer tiro: de 6.4 MB a 2.1 MB (números en el PR de UX-1 y en HANDOFF §5).
- Un deploy que solo cambia código ya no obliga a bajar 6 MB de arte: los paquetes que no cambiaron conservan su hash y se copian de la caché vieja.
- **Modos (ADR 0005, fase M12):** este es el mecanismo de paquetes que usa `mode.assets`. Un modo con arte propio suma su grupo a `GRUPOS` en `tools/build.js` (por ejemplo `club: /^assets\/club\//`) y a `DIFERIDOS` en `src/cargador.js`; el `ensure(group)` y `ready(group)` que pide el ADR 0005 son `diferido(name)` y `listos.has(name)` de `src/activos.js`, que M12 expone. El service worker lo precachea sin cambios (todo `a/`).
- Arte nuevo: la carpeta decide el paquete (`GRUPOS` en `tools/build.js`). Una pantalla nueva que muestre tazos que el jugador no tiene, o arte de Canal 99, tiene que ir envuelta en `conResto`/`conCanal`.
- Riesgo aceptado: si un jugador nuevo pierde la señal antes de que lleguen `calle` o `canal`, esas pantallas muestran «Sin señal · toca para reintentar» (recarga). El resto del juego sigue.
- Riesgo aceptado: una página vieja abierta durante un deploy que todavía no bajó `calle`/`canal` encuentra los archivos viejos borrados; el aviso recarga a la versión nueva.
- `Tazos.html` pesa lo mismo que antes (sigue en base64); no es lo que baja un jugador.

## Enmiendas

### 2026-12-28 · Un paquete puede llegar tarde

Un modo puede declarar en `assets.tarde` paquetes que el arranque con guardado no espera, aunque espere los demás del modo. Tampoco van en `usa`, así que ninguna puerta los espera: se bajan tras el primer cuadro y el service worker los precachea. Es para arte que tiene un sustituto digno mientras llega. El primero es `malditos`, la segunda cara de los Malditos (901 KB).

### 2026-12-29 · El sitio completo sube a 20 MiB

El tope del sitio completo pasa de 14 a 20 MiB (20 971 520 bytes). Ya no cabía arte nuevo: quedaban unos 23 KB. Lo aprobó el dueño. El límite de la primera descarga se queda en 6 MiB y el del HTML en 400 KB.

- **Por qué se puede.** Quien entra siente la primera descarga, y esa no cambia. El resto llega después del primer cuadro. En la app de iOS (ADR 0010) todo viene incluido.
- **Qué cuesta.** El service worker precachea el sitio completo: en la web, un arte nuevo también se baja en segundo plano y ocupa espacio en el teléfono. Por eso sigue habiendo tope, y al alcanzarlo hay que volver a decidir.

## Verificación

- `npm run check:repo -- --bundle` (`tools/check-repo.js`, en CI después del build): los tres topes.
- `test/e2e/carga.js` (en `npm run test:e2e`): sirve `dist/` como Vercel y comprueba que la primera visita pide `rapier`, `juego` e `inicio` antes del primer cuadro y `calle`/`canal` después, una sola vez; que recargar sin red abre el juego y Canal 99 con su piso; y que con el service worker de antes de UX-1 (`test/fixtures/sw-viejo/`) un deploy nuevo toma el control, borra la caché vieja y abre offline.
- `tools/build.js` falla si el wasm de Rapier no aparece exactamente una vez en `rapier.mjs`.
