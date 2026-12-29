# ADR 0015 · La app de Android y las etiquetas de release

Estado: aceptada (2026-12-29).

## Contexto

La app de iOS ya llega a TestFlight (ADR 0010). Falta Android, con lo mismo por delante: una sola base de código, la web tal como está y ninguna conexión. Además, el dueño quiere que la etiqueta diga qué sale: `ios-*`, `android-*` o `release-*` para las dos.

Android trae lo que iOS no: un botón de atrás, un respaldo automático que puede traer datos viejos, y tabletas que ignoran la orientación. En el proyecto no hay SDK ni JDK de Android: se compila en Codemagic.

## Decisión

### 1. El proyecto

`android/`, con Capacitor 9.2.1, los tres plugins de iOS y el mismo id, `com.whatevaaar.volteazo`. Vertical, con `android:appCategory="game"`: sin esa marca, desde Android 16 una pantalla de 600 dp o más ignora `screenOrientation`.

- **SDK:** mínimo 26 (Android 8), compilación y destino 37: lo que trae la plantilla de Capacitor 9. Google Play exige destino 36 o más desde el 31 de agosto de 2026.
- **Versionado:** solo el proyecto. No lo que rehace `cap sync` (el juego copiado, su configuración) ni compilaciones. De la plantilla se quitaron las pruebas de ejemplo, los íconos y pantallas de Capacitor, Google Services y el `FileProvider`, que solo sirve para la cámara.
- **Ícono:** copia de `assets/marca/android/res`, con el monocromo. La hace `npm run icons`. El arranque es petróleo con el ícono.
- **Permisos:** `INTERNET` y `VIBRATE`; ninguno se pregunta. El juego no se conecta: `INTERNET` viene en la plantilla porque el WebView abre `https://localhost`, que la app contesta con sus archivos. No se probó quitarlo: sin teléfono, el riesgo es una app en blanco.

### 2. El mismo build que iOS

`build:android` y `build:ios` son el mismo camino de `tools/build.js` y dan el mismo sitio. La plataforma se sabe al arrancar (`__nativo.plataforma`) y solo cambia tres cosas: la vibración, el botón de atrás y dos textos (el respaldo en Privacidad y el nombre en el medidor). La web queda igual, byte por byte.

- **Vibración:** en Android, la Vibration API del WebView, con los pulsos del catálogo (ADR 0002). Los golpes del plugin duran de 43 a 60 ms y encimarían los patrones cortos.
- **Pantalla:** de borde a borde. `SystemBars`, de Capacitor, entrega las barras y los recortes como `env(safe-area-inset-*)`, que el juego ya usa; con un WebView anterior al 140 pone el margen él, en petróleo.

### 3. Atrás

`src/nativo/atras.js` toca el botón que tocarías tú, y así pasa por los caminos que ya guardan:

| Dónde | Qué hace |
|---|---|
| Una pantalla | Toca su salida (Volver, Menú principal, Guardar y volver…) |
| La pausa | Continúa la partida |
| La mesa | Abre la pausa; con el tiro en el aire, al caer |
| Calentar | Regresa al inicio |
| Una pregunta, un sobre o un premio por abrir | Nada: no contesta por ti |
| El inicio y el loader | La app se va al fondo, sin cerrarse |

Una pantalla nueva cuya salida no se llame como las de `SALIDAS` se agrega ahí.

### 4. El respaldo de Google

Android respalda la app una vez al día, más o menos, y restaura al instalarla, antes de abrirla por primera vez. Solo se respalda `CapacitorStorage.xml`, el almacén de `@capacitor/preferences`, donde van la partida, sus dos ranuras y los respaldos. El `localStorage` del WebView queda fuera: si viajaran los dos, podrían ser de momentos distintos.

- **Una restauración vieja no pisa una partida más nueva.** Al instalar no hay partida que pisar. Si aun así lo restaurado quedara junto a un `localStorage` más nuevo, gana el número de orden más alto y el otro se respalda (ADR 0010, §3).
- **De una versión futura:** Android no restaura en una versión más vieja que la que respaldó (`restoreAnyVersion`, apagado por omisión), y `save.js` tampoco la pisaría.
- **Lo que se puede perder:** lo jugado desde el último respaldo, si se borra la app o se pierde el teléfono.

### 5. Las etiquetas

| Etiqueta | iOS | Android |
|---|---|---|
| `ios-*` | TestFlight | |
| `android-*` | | Prueba interna |
| `release-*` | TestFlight | Prueba interna |

Ninguna manda nada a producción ni a revisión de tienda. Cada flujo lleva un solo patrón, `{ios,release}-*` y `{android,release}-*`: la documentación dice que cada patrón de una lista recorta lo que dejó el anterior.

- **Máquina:** `mac_mini_m2`. `linux_x2` cuesta menos por minuto (0.045 contra 0.095 dólares), pero los 250 minutos gratuitos solo valen en la primera. Una `release-*` gasta los minutos de las dos apps.
- **Firma:** la llave vive en Codemagic como `volteazo_android`; el repo solo la nombra. Es la llave de subida: la definitiva la guarda Google (Play App Signing).
- **`versionCode`:** `PROJECT_BUILD_NUMBER`, que solo sube y comparten los dos flujos. `versionName` (1.0.0) se sube a mano en `android/app/build.gradle`.
- **En borrador:** `submit_as_draft: true`. Google rechaza lo que no sea borrador mientras la app no haya salido, y así nadie recibe una versión sin que una persona la publique.
- **La primera versión se sube a mano** en Play Console: hasta entonces la API no conoce la app. Codemagic compila el `.aab` y falla al publicarlo; el archivo queda en la compilación.
- **Sin Android configurado**, una `release-*` corre los dos flujos por separado: el de Android falla y el de iOS no depende de él, aunque comparten los minutos y la fila. Hasta entonces, `ios-*`.

## Consecuencias

- `android` entra a `root.dirs` (`tools/repo-rules.json`): Capacitor lo busca en la raíz, como `ios`.
- Los íconos de Android están dos veces en el repo (460 KB más); una prueba revisa que sean iguales.
- Al subir Capacitor, comparar `android/` con su plantilla: `variables.gradle`, el plugin de Gradle y Java (`codemagic.yaml`).
- **Al confirmar una subida, Google envía también lo que esté pendiente en la Consola** y cancela lo que esté en revisión para enviarlo otra vez. Cuando haya ficha o producción, no subir una etiqueta con cambios a medias ahí.
- La política de `privacidad.html` solo nombra a iCloud: la web no cambia en este PR. Hay que sumar a Google antes de dar esa dirección en Play Console.

## Alternativas descartadas

- **Un sitio distinto por plataforma:** dos builds que probar para tres diferencias.
- **Que el juego registre cómo volver en cada pantalla:** toca todas las pantallas y agrega peso a la web, que no tiene ese botón.
- **Apagar el respaldo:** cambiar de teléfono borraría la colección.
- **Dos patrones por flujo:** su lectura es ambigua en la documentación.
- **Pedirle a Google Play el último `versionCode`:** necesita la cuenta de servicio hasta para compilar, y falla en la primera versión.

## Verificación

- `test/android-proyecto.test.js`: manifiesto, permisos, SDK, respaldo, ícono, firma, y qué flujo corre con cada etiqueta. `test/ios-proyecto.test.js` busca llaves y llamadas de red en las dos apps.
- `test/atras.test.js`: qué toca el botón de atrás. `test/nativo-guardado.test.js`: quién gana.
- `test/e2e/android.js`: el paquete de la app con el puente real de Capacitor y un lado nativo simulado.
- `tools/check-repo.js`: la carpeta y los tamaños (ADR 0003).
- **Sin probar:** que Gradle compile. La primera vez será en Codemagic. El gesto de atrás, las barras, la vibración y el respaldo se ven en un teléfono.

## Fuentes

Consultadas el 29 de diciembre de 2026.

- Google Play: [nivel de API](https://developer.android.com/google/play/requirements/target-sdk), [prueba interna](https://support.google.com/googleplay/android-developer/answer/9845334), [cuentas personales nuevas](https://support.google.com/googleplay/android-developer/answer/14151465), [confirmar una edición](https://developers.google.com/android-publisher/api-ref/rest/v3/edits/commit).
- Android: [respaldo automático](https://developer.android.com/identity/data/autobackup), [orientación en Android 17](https://developer.android.com/about/versions/17/changes/ff-restrictions-ignored), [barras y recortes en el WebView](https://developer.android.com/develop/ui/views/layout/webapps/understand-window-insets).
- Capacitor: [Android](https://capacitorjs.com/docs/android), y la plantilla y el código de `@capacitor/android` 9.2.1 y `@capacitor/app` 9.0.3.
- Codemagic: [Capacitor](https://docs.codemagic.io/yaml-quick-start/building-an-ionic-app/), [firma](https://docs.codemagic.io/yaml-code-signing/signing-android/), [Google Play](https://docs.codemagic.io/yaml-publishing/google-play/) y [sus errores](https://docs.codemagic.io/troubleshooting/common-google-play-errors/), [disparadores](https://docs.codemagic.io/yaml-running-builds/starting-builds-automatically/), [variables](https://docs.codemagic.io/yaml-basic-configuration/environment-variables/), [imagen de Xcode 27.2](https://docs.codemagic.io/specs-macos/xcode-27-2/), [precios](https://docs.codemagic.io/billing/pricing/).
