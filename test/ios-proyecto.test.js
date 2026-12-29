// El proyecto de iOS y su compilación (ADR 0010), hasta donde se puede sin
// Mac: que lo que Apple y Codemagic leen diga lo decidido, que no haya
// secretos y que el juego no hable con nadie.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const APP = "ios/App/App/",
  ID = "com.whatevaaar.volteazo";
const lee = (f) => fs.readFileSync(f, "utf8").replaceAll("\r\n", "\n");
// El valor que sigue a una llave de un plist, sin espacios.
const plist = (f) => {
  const s = lee(f).replace(/\n\s*/g, "");
  return (llave) => {
    const m = new RegExp(
      `<key>${llave}</key>(<(true|false|array)/>|<(\\w+)>.*?</\\3>)`,
    ).exec(s);
    return m?.[1].replace(/<\/?string>/g, "");
  };
};
const proyecto = lee("ios/App/App.xcodeproj/project.pbxproj");
const ajuste = (k) => [
  ...new Set(
    [...proyecto.matchAll(new RegExp(`\\b${k} = (.*?);`, "g"))].map((m) =>
      m[1].replaceAll('"', ""),
    ),
  ),
];

test("Info.plist: vertical, en español, juego y cifrado exento", () => {
  const de = plist(APP + "Info.plist");
  assert.equal(
    de("UISupportedInterfaceOrientations"),
    "<array>UIInterfaceOrientationPortrait</array>",
  );
  assert.equal(de("CFBundleDevelopmentRegion"), "es-MX");
  assert.equal(de("CFBundleDisplayName"), "Volteazo");
  assert.equal(de("ITSAppUsesNonExemptEncryption"), "<false/>");
  assert.equal(de("LSApplicationCategoryType"), "public.app-category.games");
  // Un permiso sin usar es una pregunta de Apple: no se pide ninguno.
  assert.doesNotMatch(lee(APP + "Info.plist"), /UsageDescription/);
});

test("proyecto: solo iPhone, un solo identificador y números de Codemagic", () => {
  assert.deepEqual(ajuste("TARGETED_DEVICE_FAMILY"), ["1"]);
  assert.deepEqual(ajuste("PRODUCT_BUNDLE_IDENTIFIER"), [ID]);
  assert.deepEqual(ajuste("IPHONEOS_DEPLOYMENT_TARGET"), ["16.0"]);
  assert.deepEqual(ajuste("VERSIONING_SYSTEM"), ["apple-generic"]);
  assert.deepEqual(ajuste("DEVELOPMENT_TEAM"), []);
  const c = JSON.parse(lee("capacitor.config.json"));
  assert.deepEqual([c.appId, c.webDir], [ID, "dist"]);
  assert.equal(c.server, undefined, "nada se carga de una dirección web");
});

test("privacidad: no recopila, no rastrea y declara UserDefaults", () => {
  const de = plist(APP + "PrivacyInfo.xcprivacy");
  assert.equal(de("NSPrivacyTracking"), "<false/>");
  assert.equal(de("NSPrivacyTrackingDomains"), "<array/>");
  assert.equal(de("NSPrivacyCollectedDataTypes"), "<array/>");
  const usos = de("NSPrivacyAccessedAPITypes");
  assert.match(usos, /NSPrivacyAccessedAPICategoryUserDefaults/);
  assert.match(usos, /CA92\.1/);
  // Sin entrar en los recursos del proyecto, Apple no lo ve.
  assert.match(proyecto, /PrivacyInfo\.xcprivacy in Resources \*\/,/);
});

test("ícono de 1024 sin canal alfa, y arranque en petróleo", () => {
  const png = fs.readFileSync(
    APP + "Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
  );
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1024, 1024]);
  assert.equal(png[25], 2, "RGB");
  const color = JSON.parse(lee("capacitor.config.json")).backgroundColor,
    launch = lee(APP + "Base.lproj/LaunchScreen.storyboard");
  assert.equal(color, "#0d1818");
  const canales = ["red", "green", "blue"].map((c) =>
    Math.round(255 * Number(new RegExp(c + '="([\\d.]+)"').exec(launch)[1])),
  );
  assert.deepEqual(canales, [0x0d, 0x18, 0x18]);
});

test("Codemagic: a mano o por etiqueta, nunca en cada push, y sin secretos", () => {
  const yaml = lee("codemagic.yaml").replace(/^\s*#.*$/gm, "");
  const eventos = /events:\n((?:\s+- \w+\n)+)/.exec(yaml)[1];
  assert.deepEqual(eventos.match(/\w+/g), ["tag"]);
  assert.match(yaml, /pattern: "\{ios,release\}-\*"/);
  assert.match(yaml, /auth: integration/);
  assert.match(yaml, /submit_to_app_store: false/);
  assert.ok(yaml.includes(ID));
});

test("ninguna llave ni perfil en el repo", () => {
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter((f) => f && fs.existsSync(f));
  assert.deepEqual(
    files.filter((f) =>
      /\.(p8|p12|pem|cer|key|mobileprovision|jks|keystore)$/i.test(f),
    ),
    [],
  );
  const texto = files.filter(
    (f) => /^(ios|android|tools)\//.test(f) || /\.(ya?ml|json)$/.test(f),
  );
  for (const f of texto)
    assert.ok(!/-----BEGIN [A-Z ]*PRIVATE KEY/.test(lee(f)), f);
});

test("el juego no habla con nadie: solo baja sus propios archivos", () => {
  const files = fs
    .readdirSync("src", { recursive: true })
    .map((f) => "src/" + String(f).replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".js"));
  const red =
    /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|RTCPeer|import\(/;
  assert.deepEqual(
    [...files, "game.js", "art.js", "install.js"].filter((f) =>
      red.test(lee(f).replace(/^\s*\/\/.*$/gm, "")),
    ),
    ["src/cargador.js"],
  );
  assert.equal(lee("src/cargador.js").match(/\bfetch\(/g).length, 1);
  assert.match(lee("src/cargador.js"), /fetch\(entry\.url\)/);
});
