# ADR 0011 · Main siempre en verde

Estado: aceptada (2026-12-29).

## Contexto

Del 27 al 28 de diciembre `main` falló 20 corridas seguidas (unas 25 horas, de la #161 a la #195) y se siguió integrando encima. En las corridas revisadas fallaba un control de `npm run balance`, el de la cámara de Canal 99: medía con tan pocos tiros que el azar lo dejaba de un lado o del otro. Se arregló ampliando su muestra (#196).

Cuatro cosas lo dejaron pasar:

- El balance completo solo corría en `main`. En el PR corría `balance:quick`, así que el PR salía verde y el fallo aparecía después de integrar.
- El CI era un solo trabajo en fila. Al fallar el balance no corrían el Club, las máscaras ni Sonar: un fallo tapaba a los demás.
- Dos merges seguidos cancelaban la corrida del primero, y ese quedaba sin resultado.
- Una corrida de `main` duraba hasta 48 minutos. Un aviso que llega tan tarde se deja de leer.

`main` se publica sola en Vercel, así que un `main` en rojo es producción sin revisar. El repo es público y de un usuario: los minutos de Actions son gratis, con 20 trabajos a la vez, y no hay cola de integración (merge queue).

## Decisión

### La regla

1. **Nada se integra en rojo.** Tampoco si el fallo es de otro, viene de antes o parece azar.
2. **`main` en rojo es lo primero que se arregla.** Mientras lo esté, solo se integra lo que lo arregla, sea la corrección o un revert.
3. **Un control que falla sin que el juego cambie es un defecto del control.** Se arregla como cualquier otro: con más muestra o con un límite que se pueda defender (abajo). No se vuelve a correr hasta que salga verde.

### La protección de `main`

Así está en GitHub, y también vale para administradores:

- exige el check `regression`;
- no admite force push ni borrar la rama;
- no pide que el PR esté al día con `main` (`strict: false`).

Por lo último, dos PRs verdes pueden dar un `main` rojo al juntarse. Se acepta para no repetir el CI de cada PR abierto con cada merge; para eso `main` vuelve a correr todo.

### Los mismos controles en el PR y en `main`

- `.github/workflows/ci.yml` corre lo mismo en los dos, balance completo y Club incluidos. Nada puede fallar por primera vez después de integrar.
- `npm run balance:quick` se queda como herramienta local: un minuto para saber si un refactor movió un número. No decide nada en el CI.
- En un PR, un push nuevo cancela la corrida anterior. En `main` ninguna corrida cancela a otra: cada merge tiene su resultado.

### Un fallo no tapa a otro

- Los controles van en trabajos paralelos: `estatico`, `unit`, `build`, `e2e`, `balance`, `club`, `mascaras` y `sonar`. Las matrices llevan `fail-fast: false`.
- `regression` espera a todos, corre siempre y pasa solo si todos dieron `success`. Fallido, cancelado u omitido es rojo. Hace falta revisarlo a mano porque GitHub cuenta un trabajo omitido como aprobado.
- No se usan `continue-on-error` ni un `if` que omita un trabajo. Si un paso no aplica (Sonar en un fork, sin el secreto), el `if` va en el paso.
- `tools/ci-partes.json` dice qué corre en cada parte de `e2e` y de `balance`. Un script o un bloque sin parte es CI en rojo, no un control que nadie corre.

### Cómo declara su muestra un control estadístico

Las semillas son fijas: con el mismo código, un control da siempre lo mismo. Pero cualquier cambio en la física o en el orden del azar equivale a otra muestra, y entonces la cifra se mueve sola. Por eso cada control que depende del azar dice, junto a su límite (`tools/balance-bloques.js`, `tools/duels.js`, `tools/club.js`):

- **cuánto mide**: partidas, tiros o cuentas;
- **`hoy`**: la cifra media del juego actual, sacada de muchas muestras y no de una;
- **`error`**: cuánto se mueve la cifra de una muestra a otra (una desviación estándar).

`npm run balance -- --parte <bloque> --muestras N` mide las dos últimas con N muestras independientes.

**El margen.** Entre `hoy` y el límite debe haber al menos 2.33 errores: así, menos de 1 de cada 100 cambios inocentes sale en rojo. Si no los hay, se amplía la muestra. Un límite solo se mueve con una razón de juego, escrita en el PR.

**En el filo.** Un control que todavía no llega a ese margen lleva `filo` con el motivo. No está exento: si falla, el CI sale en rojo. Es la lista de los que hay que ensanchar, y el primer lugar donde mirar si `main` falla sin motivo.

Cada bloque de balance usa su propio tramo de azar. Da lo mismo solo, junto a otros o en otra parte, y mover un bloque no cambia ningún número.

### Presupuesto de tiempo

El CI de un PR tarda **10 minutos o menos** de reloj, del push al resultado. Si se pasa, se parte el trabajo más largo; no se recortan muestras para ganar tiempo. Cada script de `e2e` y cada bloque de balance dice en el registro cuánto tardó.

Las partidas largas de `tools/duels.js` quedan fuera del presupuesto: solo se juegan cuando la primera muestra pasa de su límite y hay que decidir si es azar.

### Cómo pedir una excepción

- **A la forma del CI** (un trabajo que no bloquee, un `continue-on-error`): en el PR que la necesita, con el motivo, hasta cuándo dura y el cambio a la regla `ci` a la vista en el diff. La aprueba el dueño.
- **A un control**: no se apaga ni se le quita muestra. Si estorba y el juego está bien, se cambia el límite en el mismo PR, con la medición que lo justifica.
- **A «nada en rojo»**: solo el dueño, para una emergencia en producción, dejando escrito en el PR qué falló y qué PR lo arregla.

## Consecuencias

- El resultado de un PR es el de `main`, salvo por lo que otro PR haya integrado en medio.
- Se gastan más minutos de máquina por PR (el balance completo y el Club) a cambio de menos reloj.
- Con más de un PR a la vez, los trabajos hacen fila por el tope de 20.
- Las cifras de varios controles de balance cambiaron al darle a cada bloque su propio azar. Los límites son los de antes. Las muestras que dejaban a un control cerca del rojo crecieron; ninguna bajó.
- Agregar un trabajo, un script de `test/e2e/` o un bloque de balance pide asignarlo; el error dice dónde.

## Verificación

- `tools/check-repo.js` (`npm run check:repo`), regla `ci`, en `tools/check-ci.js`: existe `regression`, corre siempre y espera a todos los trabajos; no hay `continue-on-error`, trabajos que se omitan ni matrices que se corten; las partes de la matriz son las de `tools/ci-partes.json`; cada script de `test/e2e/` está en una parte y solo en una.
- `test/ci-partes.test.js`: cada bloque de balance está en una parte y solo en una; un bloque da lo mismo solo que acompañado; todo control que no es exacto declara su margen, y el que no llega a 2.33 errores está marcado `filo`, también en el Club; un bloque que revienta no tapa a los demás.
- `test/duels.test.js`: la muestra y el margen de los controles de `tools/duels.js`.
- La protección de `main` y el tiempo total se revisan a mano: están en GitHub, no en el repo.
