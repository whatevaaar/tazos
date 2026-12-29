// Una prueba de navegador que recarga la página la pide por HTTP
// (test/e2e/sitio.js): por file://, Chromium pierde el localStorage al
// recargar y la prueba falla a ratos sin que el juego tenga la culpa.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const dir = new URL("./e2e/", import.meta.url);
const POR_ARCHIVO =
  /pathToFileURL|["'`]file:|Tazos\.html",\s*import\.meta\.url\s*\)\.href/;
test("ninguna prueba que recarga abre el juego por file://", () => {
  const malas = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".js"))
    .filter((f) => {
      const codigo = fs.readFileSync(new URL(f, dir), "utf8");
      return codigo.includes(".reload(") && POR_ARCHIVO.test(codigo);
    });
  assert.deepEqual(malas, []);
});
