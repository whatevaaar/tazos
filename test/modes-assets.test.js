// M12 (ADR 0005, §3.11): cada modo declara sus paquetes de assets. El
// registro se importa en Node (tools/build.js lo lee para armar los
// paquetes), así que estas pruebas leen la misma declaración que el build.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { modes } from "../src/modes/index.js";

const grupos = Object.values(modes).flatMap((m) =>
  Object.entries(m.assets.grupos),
);
// El paquete de cada archivo, como en tools/build.js: el primero que cumple,
// en el orden del registro; si ninguno, `inicio`.
const grupoDe = (key) => grupos.find(([, re]) => re.test(key))?.[0] ?? "inicio";
const webp = execFileSync("git", ["ls-files", "*.webp"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

test("cada modo declara sus assets con la forma de §3.11", () => {
  for (const [id, m] of Object.entries(modes)) {
    assert.equal(m.id, id);
    const { grupos: g, usa, espera } = m.assets;
    for (const re of Object.values(g)) assert.ok(re instanceof RegExp, id);
    assert.ok(Array.isArray(usa) && usa.length, id);
    assert.ok(typeof espera === "string" && espera.length, id);
  }
});

test("los paquetes no se repiten, inicio es del núcleo y usa nombra paquetes", () => {
  const nombres = grupos.map(([g]) => g);
  assert.equal(new Set(nombres).size, nombres.length);
  assert.ok(!nombres.includes("inicio"));
  for (const m of Object.values(modes))
    for (const g of m.assets.usa) assert.ok(nombres.includes(g), g);
});

test("cada WebP versionado cae en a lo más un paquete de modo", () => {
  assert.ok(webp.length > 50);
  for (const key of webp)
    assert.ok(
      grupos.filter(([, re]) => re.test(key)).length <= 1,
      `${key} cumple más de un paquete`,
    );
});

test("la calle y Canal 99 bajan lo mismo que con UX-1", () => {
  // Las reglas de tools/build.js antes de M12.
  const antes = (k) =>
    /^assets\/canal99\/|^editions\.webp$/.test(k)
      ? "canal"
      : /-maldito\.webp$/.test(k)
        ? "malditos"
        : /^assets\/mazmorra-infinita\/|^assets\/gen3\/|^assets\/gen\d+\/fronts\/|^assets\/gen(?!1\/)\d+\/backs\//.test(
              k,
            )
          ? "calle"
          : "inicio";
  for (const key of webp.filter((k) => !k.startsWith("assets/club/")))
    assert.equal(grupoDe(key), antes(key), key);
  // Y las puertas esperan lo mismo que conResto y conCanal.
  assert.deepEqual(modes.calle.assets.usa, ["calle"]);
  assert.deepEqual(modes.canal99.assets.usa, ["calle", "canal"]);
});

// C5: el tazo del socio (sus dos tomas) y el reverso de su familia son del
// catálogo: los importa art.js y van con la primera descarga, porque el
// álbum los muestra sin pasar por la puerta del Club.
const socio = [
  "assets/club/fronts/cero.webp",
  "assets/club/eclipse/cero.webp",
  "assets/club/fronts/coleccionista.webp",
  "assets/club/fronts/fortuna.webp",
  "assets/club/fronts/quebranto.webp",
  "assets/club/eclipse/coleccionista.webp",
  "assets/club/eclipse/fortuna.webp",
  "assets/club/eclipse/quebranto.webp",
  "assets/club/papel/forro.webp",
];
test("el arte del Club va a su paquete, fuera de inicio (salvo el tazo del socio)", async () => {
  const club = webp.filter(
    (k) => k.startsWith("assets/club/") && !/\/(fronts|eclipse)\//.test(k),
  );
  assert.ok(club.length);
  for (const key of club)
    assert.equal(grupoDe(key), socio.includes(key) ? "inicio" : "club", key);
  const art = (await import("node:fs")).readFileSync("art.js", "utf8");
  for (const key of socio) {
    assert.equal(grupoDe(key), "inicio", key);
    assert.ok(art.includes('"./' + key + '"'), key + " lo importa art.js");
    assert.ok(!modes.club.assets.llaves.test(key), key);
  }
  // Cada examinador tiene dos caras en el paquete inicial.
  for (const k of webp.filter((k) =>
    /^assets\/club\/(fronts|eclipse)\//.test(k),
  ))
    assert.ok(socio.includes(k) || !modes.club.assets.llaves.test(k), k);
  // C3: el pool son tazos del catálogo, así que su puerta espera también
  // la calle (la suma el registro, como en Canal 99).
  assert.deepEqual(modes.club.assets.usa, ["calle", "club"]);
  // C3: su arte entra por llave, sin import.
  assert.ok(
    club
      .filter((k) => !socio.includes(k))
      .every((k) => modes.club.assets.llaves.test(k)),
  );
});

test("la segunda cara de los Malditos no la espera ni el arranque ni una puerta", () => {
  assert.deepEqual(modes.calle.assets.tarde, ["malditos"]);
  for (const m of Object.values(modes))
    assert.ok(!m.assets.usa.includes("malditos"), m.id);
  const caras = webp.filter((k) => k.startsWith("assets/mazmorra-infinita/")),
    de = (g) => caras.filter((k) => grupoDe(k) === g).length;
  assert.deepEqual([de("calle"), de("malditos"), caras.length], [32, 32, 64]);
  assert.ok(caras.every((k) => modes.calle.assets.llaves.test(k)));
});

test("C3: el arranque con guardado no espera el paquete del Club", () => {
  const tarde = Object.values(modes)
    .filter((m) => m.assets.arranque === false)
    .flatMap((m) => Object.keys(m.assets.grupos));
  assert.deepEqual(tarde, ["club"]);
});

test("el orden del registro es el de la precarga: calle, malditos, canal, club", () => {
  assert.deepEqual(
    grupos.map(([g]) => g),
    ["calle", "malditos", "canal", "club"],
  );
});
