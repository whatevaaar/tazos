// El proyecto de Android y las etiquetas de release (ADR 0015), hasta donde se
// puede sin el SDK: que lo que Google Play y Codemagic leen diga lo decidido.
// Las llaves en el repo y las llamadas de red las revisa ios-proyecto.test.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { EN_ANDROID, PRIVACIDAD } from "../src/privacidad.js";

const APP = "android/app/",
  RES = APP + "src/main/res/",
  MARCA = "assets/marca/android/res/",
  ID = "com.whatevaaar.volteazo";
const lee = (f) => fs.readFileSync(f, "utf8").replaceAll("\r\n", "\n");
const sinNotas = (f) => lee(f).replace(/<!--[\s\S]*?-->/g, "");
const manifiesto = sinNotas(APP + "src/main/AndroidManifest.xml");
const atributo = (k) =>
  new RegExp(`android:${k}="([^"]*)"`).exec(manifiesto)?.[1];
const versionados = execFileSync("git", ["ls-files", "-s", "android"], {
  encoding: "utf8",
})
  .trim()
  .split("\n")
  .map((l) => ({ modo: l.slice(0, 6), file: l.split("\t")[1] }));

test("identidad: el mismo id que iOS, y Volteazo", () => {
  const gradle = lee(APP + "build.gradle");
  assert.match(gradle, new RegExp(`applicationId "${ID}"`));
  assert.match(gradle, new RegExp(`namespace = "${ID}"`));
  assert.equal(JSON.parse(lee("capacitor.config.json")).appId, ID);
  assert.match(lee(RES + "values/strings.xml"), />Volteazo</);
  assert.equal(atributo("label"), "@string/app_name");
  // Capacitor, la misma versión en las dos plataformas.
  const { dependencies: d } = JSON.parse(lee("package.json"));
  assert.equal(d["@capacitor/android"], d["@capacitor/ios"]);
});

test("SDK: el que pide Capacitor 9 y, por lo menos, el que exige Google Play", () => {
  const v = (k) =>
    Number(
      new RegExp(k + " = (\\d+)").exec(lee("android/variables.gradle"))[1],
    );
  assert.equal(v("minSdkVersion"), 26);
  assert.ok(v("targetSdkVersion") >= 36);
  assert.ok(v("compileSdkVersion") >= v("targetSdkVersion"));
  // La plantilla de Capacitor no lo escribe: aquí no depende de un valor por omisión.
  assert.match(lee(APP + "build.gradle"), /targetSdkVersion rootProject\.ext/);
});

test("manifiesto: vertical, juego, y ningún permiso que se pregunte", () => {
  assert.equal(atributo("screenOrientation"), "portrait");
  assert.equal(atributo("appCategory"), "game");
  assert.deepEqual(
    [...manifiesto.matchAll(/uses-permission android:name="([^"]+)"/g)].map(
      (m) => m[1],
    ),
    ["android.permission.INTERNET", "android.permission.VIBRATE"],
  );
  // Una sola puerta de entrada: el ícono.
  assert.equal(manifiesto.match(/exported="true"/g).length, 1);
  assert.doesNotMatch(manifiesto, /<(service|receiver|provider|meta-data)/);
  assert.doesNotMatch(manifiesto, /usesCleartextTraffic|debuggable/);
});

test("respaldo: solo el almacén de preferences, nunca el localStorage del WebView", () => {
  assert.equal(atributo("allowBackup"), "true");
  assert.equal(atributo("restoreAnyVersion"), undefined);
  const archivos = {
    dataExtractionRules: ["respaldo", ["cloud-backup", "device-transfer"]],
    fullBackupContent: ["respaldo_android11", ["full-backup-content"]],
  };
  for (const [k, [archivo, secciones]] of Object.entries(archivos)) {
    assert.equal(atributo(k), "@xml/" + archivo);
    const xml = sinNotas(`${RES}xml/${archivo}.xml`);
    for (const s of secciones)
      assert.equal(
        new RegExp(`<${s}>([\\s\\S]*)</${s}>`).exec(xml)[1].trim(),
        '<include domain="sharedpref" path="CapacitorStorage.xml" />',
      );
  }
  // El nombre del archivo lo pone el plugin.
  const plugin =
    "node_modules/@capacitor/preferences/android/src/main/java/com/capacitorjs/plugins/preferences/PreferencesConfiguration.java";
  assert.match(lee(plugin), /group = "CapacitorStorage"/);
});

test("ícono: la copia de la marca, con monocromo; y arranque en petróleo", () => {
  const piezas = fs
    .readdirSync(MARCA, { recursive: true })
    .map((f) => String(f).replaceAll("\\", "/"))
    .filter((f) => /\.\w+$/.test(f));
  assert.equal(piezas.length, 17);
  for (const f of piezas) {
    const igual = f.endsWith(".png")
      ? fs.readFileSync(RES + f).equals(fs.readFileSync(MARCA + f))
      : lee(RES + f) === lee(MARCA + f);
    assert.ok(igual, `${f}: npm run icons lo copia`);
  }
  assert.match(lee(RES + "mipmap-anydpi-v26/ic_launcher.xml"), /monochrome/);
  const { backgroundColor } = JSON.parse(lee("capacitor.config.json"));
  assert.ok(
    lee(RES + "values/styles.xml").includes(
      `"petroleo">${backgroundColor.toUpperCase()}<`,
    ),
  );
});

test("versionado: ni lo que genera cap sync ni la firma, y gradlew se puede correr", () => {
  const sobra =
    /assets\/|xml\/config\.xml|local\.properties|cordova|\/build\/|\.(aab|apk|jks|keystore)$/;
  assert.deepEqual(
    versionados.filter(({ file }) => sobra.test(file)),
    [],
  );
  const { modo } = versionados.find((v) => v.file === "android/gradlew");
  assert.equal(modo, "100755");
  const gradle = lee(APP + "build.gradle");
  for (const k of ["PATH", "PASSWORD"])
    assert.match(gradle, new RegExp(`getenv\\('CM_KEYSTORE_${k}'\\)`));
  assert.match(gradle, /findProperty\('versionCode'\)/);
});

// El flujo de codemagic.yaml, sin comentarios.
const flujo = (id) =>
  new RegExp(`\\n  ${id}:\\n([\\s\\S]*?)(?=\\n  \\w+:\\n|$)`).exec(
    lee("codemagic.yaml").replace(/\s+#.*$/gm, ""),
  )[1];
// Los patrones de Codemagic: `{a,b}` y `*`.
const cumple = (patron, tag) =>
  new RegExp(
    "^" +
      patron
        .replaceAll("*", ".*")
        .replace(/\{(.*?)\}/, (_, l) => `(${l.replaceAll(",", "|")})`) +
      "$",
  ).test(tag);

test("etiquetas: ios-* una, android-* la otra, release-* las dos", () => {
  const corre = (tag) =>
    ["ios", "android"].filter((id) => {
      const patrones = [...flujo(id).matchAll(/pattern: "(.*)"\n/g)];
      // Uno solo: con dos, cada patrón recorta lo que dejó el anterior.
      assert.equal(patrones.length, 1, id);
      assert.deepEqual(
        /events:\n((?:\s+- \w+\n)+)/.exec(flujo(id))[1].match(/\w+/g),
        ["tag"],
      );
      return cumple(patrones[0][1], tag);
    });
  assert.deepEqual(corre("ios-1.0.0"), ["ios"]);
  assert.deepEqual(corre("android-1.0.0"), ["android"]);
  assert.deepEqual(corre("release-1.0.0"), ["ios", "android"]);
  for (const tag of ["v1.0.0", "prueba-ios-1", "releases", "main"])
    assert.deepEqual(corre(tag), [], tag);
});

test("Codemagic: AAB firmado a la prueba interna, en borrador, y nada más", () => {
  const yaml = flujo("android");
  assert.match(yaml, /android_signing:\n\s+- volteazo_android\n/);
  assert.match(yaml, /groups:\n\s+- google_play\n/);
  assert.match(
    yaml,
    /credentials: \$GOOGLE_PLAY_SERVICE_ACCOUNT_CREDENTIALS\n/,
  );
  assert.match(yaml, /track: internal\n/);
  assert.match(yaml, /submit_as_draft: true/);
  assert.doesNotMatch(yaml, /release_promotion|production|rollout_fraction/);
  assert.match(yaml, /bundleRelease -PversionCode="\$PROJECT_BUILD_NUMBER"/);
  assert.match(flujo("ios"), /submit_to_testflight: false/);
});

test("privacidad: en Android nombra a Google; en lo demás, lo de siempre", () => {
  assert.match(PRIVACIDAD.join(" "), /iCloud/);
  assert.match(EN_ANDROID.join(" "), /cuenta de Google, si lo usas/);
  assert.doesNotMatch(EN_ANDROID.join(" "), /iPhone|iCloud/);
  assert.equal(EN_ANDROID.length, PRIVACIDAD.length);
});
