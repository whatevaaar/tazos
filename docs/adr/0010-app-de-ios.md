# ADR 0010 · La app de iOS: Capacitor, guardado nativo y el paso desde la web

Estado: aceptada (2026-12-28).

## Contexto

Volteazo va a la App Store. Es un juego web sin servidor, y hay que conservarlo: una sola base de código, la web tal como está y ninguna conexión. Tres cosas no se resuelven con meter la página en una app:

- iOS puede borrar `localStorage` si le falta espacio, y ahí vive toda la colección.
- Safari no tiene vibración web (ADR 0002).
- Quien ya juega en la web tiene una partida que querrá llevarse.

No hay Mac en el proyecto: se compila en Codemagic, con 250 minutos gratuitos al mes.

## Decisión

### 1. Capacitor 9, con los plugins mínimos

`@capacitor/ios` 9.2.1 y tres plugins oficiales: `preferences` (guardado), `haptics` (vibración) y `app` (saber cuándo se sale). El proyecto de Xcode vive en `ios/`, versionado, con Swift Package Manager; no se versiona lo que `cap sync` genera (`public`, `capacitor.config.json`, `config.xml`, `symlinks`). Solo iPhone, vertical, iOS 16 en adelante. Capacitor 9 pide Node 24 y Xcode 27.

No se usan `splash-screen` ni `status-bar`: el arranque es un storyboard del mismo petróleo (`#0d1818`) que el fondo de la página, y la barra de estado la configura `SystemBars`, que ya viene en Capacitor.

### 2. La web no lleva nada de esto

`npm run build` hace la web. `npm run build:ios` deja en `dist/` el sitio que va dentro de la app: el mismo juego y el mismo arte, más `src/nativo/arranque.js` antes del cargador y `src/nativo/ios.css`; sin service worker, manifiesto ni íconos. El juego pregunta por `globalThis.__nativo` en un solo lugar (`src/nativo/juego.js`) y en tres comprobaciones cortas; en la web, esbuild lo cambia por `undefined` y el minificador borra esas ramas.

### 3. El guardado: dos ranuras nativas detrás de `src/save.js`

`save.js` recibe un `storage` con la forma de `localStorage` y no cambia: ni la llave `tazos.v1` ni el formato. `src/nativo/guardado.js` da ese `storage`, con el juego en memoria y dos copias: `localStorage` y el almacén nativo (UserDefaults).

- **Se lee antes de arrancar.** El cargador no corre hasta tener el guardado en su lugar.
- **Dos ranuras.** `tazos.v1.a` y `tazos.v1.b` guardan `{ n, suma, raw }`: número de orden, CRC-32 y el texto tal cual. Se escribe siempre en la que no tiene la última buena. Si la app muere a media escritura, la otra sigue entera.
- **Qué gana.** El número más alto que se pueda leer. `volteazo.sello`, en `localStorage`, dice el número y la suma del guardado local. Si el sello no corresponde, el local pudo quedar viejo y pierde contra un nativo igual o más nuevo que el sello.
- **Lo que pierde no se tira:** queda como `tazos.backup.*`, y los respaldos también van al almacén nativo.
- **Si el almacén nativo no contesta** (dos intentos de 3 s), no se escribe en él en toda la sesión. Si además no hay partida local, el juego avisa, y lo jugado así nunca le gana a la partida que quizá estaba allá.
- **Si escribir falla,** reintenta cada 1.5 s y al salir de la app: la partida, los respaldos y la nota `volteazo.anterior`.
- **Al abrir, las dos copias se emparejan.** El respaldo o la nota que falte en una se toma de la otra, y quedan los cinco más nuevos (más el de la nota). La nota va con la partida que gana.
- **Al cambiar de partida,** la recarga espera a que todo esté en el almacén nativo, 3 s como mucho; si no contesta, sigue, y lo que falte se repone al abrir.

### 4. Pasar la partida: un código, sin servidor

En Ajustes, «Pasar mi partida» copia `VOLTEAZO1.<suma>.<guardado en base64url>` o lo guarda en un archivo (solo en la web). Al traerlo, se valida la suma y se migra una copia con `save.js`; un código cortado, dañado o de una versión más nueva se rechaza diciendo por qué. Antes de reemplazar se ven las dos partidas, y la de aquí queda respaldada: `volteazo.anterior` anota cuál respaldo es, y «Recuperar la anterior» la trae de regreso por el mismo camino (se comparan, y la que se quita pasa a ser la anterior). El botón solo sale si esa copia existe y se puede leer; los respaldos de una migración no cuentan. Si algo falla a la mitad, la partida y la nota vuelven a su sitio. No va comprimido: iOS 16.0 a 16.3 no sabe descomprimir, y se copia igual de fácil.

La partida se copia, no se mueve: puede quedar en los dos lados. Sin servidor no hay forma de impedirlo, y sin compras ni marcadores en línea no le quita nada a nadie.

### 5. Codemagic a mano o por etiqueta

El ADR 0015 agrega Android y la etiqueta `release-*`, que corre las dos.

`codemagic.yaml` corre con «Start new build» o con una etiqueta `ios-*`, nunca en cada push. La llave de App Store Connect es una integración de Codemagic (`volteazo`) y la llave privada del certificado, una variable secreta (grupo `firma`); el certificado y el perfil los crea o los trae `app-store-connect fetch-signing-files --create`. El número de build es `PROJECT_BUILD_NUMBER`, que solo sube. La compilación se sube a TestFlight para probadores internos; mandarla a revisión es a mano.

### 6. Privacidad

`PrivacyInfo.xcprivacy` declara que no se recopila ni se rastrea nada, y UserDefaults con la razón CA92.1 (lo usa `preferences`, que no trae su propio manifiesto). `ITSAppUsesNonExemptEncryption` es `false`: no hay cifrado. No se declaran permisos nativos. La vitrina Aqua puede solicitar orientación mediante la API web (ADR 0008).

El texto de la política vive en `src/privacidad.js`. Lo enseñan Ajustes > Privacidad, en la app, y `privacidad.html`, en el sitio: la dirección que pide App Store Connect. El service worker la deja pasar a la red y no la guarda; si no, a quien ya tiene el juego instalado le abriría el juego. Falta el contacto del responsable, marcado con `CONTACTO` en `src/privacidad.html`.

## Consecuencias

- `ios/`, `capacitor.config.json` y `codemagic.yaml` entran a las reglas del repo (ADR 0003). El ícono de 1024 px pesa 1.8 MB y tiene su propio tope: Apple lo pide sin canal alfa, y no va al sitio.
- El modelo de vibración del ADR 0002 no cambia: `src/nativo/vibra.js` es otro driver. Un pulso corto es un golpe leve, uno medio es medio y uno largo es fuerte.
- En Windows, `cap sync` falla al crear un enlace si el modo de desarrollador está apagado. No hace falta correrlo ahí: Codemagic lo corre.
- Al subir de versión Capacitor, hay que revisar qué Xcode y qué Node pide, y ajustar `codemagic.yaml`.
- `MARKETING_VERSION` (1.0.0) se sube a mano en el proyecto con cada versión de la tienda. Si algún día se borra y se vuelve a agregar la app en Codemagic, el contador empieza de cero: hay que subir también esa versión.

## Alternativas descartadas

- **Filesystem o SQLite** para el guardado: más código nativo para un texto de unos KB.
- **Reemplazar `localStorage`** por el nativo: es asíncrono, y `save.js` y el arranque son síncronos.
- **iCloud o un servidor** para pasar la partida: piden cuenta, permisos y política de datos.
- **Certificados subidos a mano a Codemagic:** más pasos para el dueño, y caducan en silencio.

## Verificación

- `test/nativo-guardado.test.js`: qué gana, cortes a media escritura, almacén que falla o no contesta, `localStorage` lleno o prohibido.
- `test/nativo-vibra.test.js`, `test/nativo-juego.test.js`, `test/pase.test.js`, `test/pase-screen.test.js`.
- `test/ios-proyecto.test.js`: Info.plist, privacidad, ícono, Codemagic, sin llaves en el repo y sin llamadas de red.
- `test/e2e/ios.js`: el paquete de la app con el puente real de Capacitor y un lado nativo simulado. `test/e2e/pase.js`: el paso y la recuperación en la web, a 320 y 390. `test/e2e/privacidad.js`: la dirección directa, con y sin el juego instalado.
- Lo que solo se ve en un iPhone (que compile, la firma, WebKit, la vibración, una llamada de verdad) se prueba en TestFlight.

## Fuentes

Consultadas el 28 de diciembre de 2026.

- Capacitor: [iOS](https://capacitorjs.com/docs/ios), [entorno](https://capacitorjs.com/docs/getting-started/environment-setup), [configuración](https://capacitorjs.com/docs/config), [almacenamiento](https://capacitorjs.com/docs/guides/storage), [privacidad](https://capacitorjs.com/docs/ios/privacy-manifest).
- Codemagic: [Ionic y Capacitor](https://docs.codemagic.io/yaml-quick-start/building-an-ionic-app/), [firma automática](https://docs.codemagic.io/yaml-code-signing/alternative-code-signing-methods/), [App Store Connect](https://docs.codemagic.io/yaml-publishing/app-store-connect/), [disparadores](https://docs.codemagic.io/yaml-running-builds/starting-builds-automatically/), [Xcode 27.2](https://docs.codemagic.io/specs-macos/xcode-27-2/), [precios](https://docs.codemagic.io/billing/pricing/).
- Apple: [requisitos](https://developer.apple.com/news/upcoming-requirements/), [razones de API](https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api), [guía de revisión](https://developer.apple.com/app-store/review/guidelines/), [clasificación por edad](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions).
