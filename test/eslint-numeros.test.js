// tools/eslint-numeros.js: la regla `tazos/no-magic-numbers` (ADR 0007).
import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import { rule } from "../tools/eslint-numeros.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

// Las mismas opciones que eslint.config.js.
const options = [
  {
    ignore: [-1, 0, 1, 2, 100],
    ignoreArrayIndexes: true,
    ignoreDefaultValues: true,
    ignoreClassFieldInitialValues: true,
  },
];
const ok = (code) => ({ code, options });
const bad = (code, ...raws) => ({
  code,
  options,
  errors: raws.map((raw) => ({ messageId: "noMagic", data: { raw } })),
});

new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
}).run("tazos/no-magic-numbers", rule, {
  valid: [
    // Lo de serie: declaración, propiedad, ignore, índices, defaults.
    ok("const RING = 3.1;"),
    ok("const o = { q: 0.6, e: -0.3 };"),
    ok("f(x / 2, x * 100, i + 1, -1, 0);"),
    ok("g(a[3]);"),
    ok("function s(p = 0.7) { return p; }"),
    ok("class A { speed = 12; }"),
    // Tablas con nombre: arreglos dentro de una declaración o una propiedad.
    ok("export const LIP = [0.5, 0.74, 1, 1.24];"),
    ok("const T = [[1, 1, 0.55], [1.31, -1.55, 0.62]];"),
    ok("const S = { power: [0.45, 0.85], pulses: [[18, 90], [23]] };"),
    ok("f({ range: [3, 7] });"),
    // Ángulos con π: enteros en una cadena de * y /.
    ok("f(Math.PI / 4, (a * Math.PI) / 180, 3 * Math.PI, (k / 12) * Math.PI);"),
  ],
  invalid: [
    bad("f(0.5 + 0.25 * p);", "0.5", "0.25"),
    bad("const a = tilt ?? 0.54;", "0.54"),
    bad("const v = (20 + 26 * p) / m ** 0.28;", "20", "26", "0.28"),
    bad("body.setFriction(0.62);", "0.62"),
    // Un arreglo suelto no es una tabla con nombre.
    bad("const x = [650, 135, 1280][kind];", "650", "135", "1280"),
    bad("const r = (d) => [3, 4][d];", "3", "4"),
    // Una fracción de π es tuning; un entero fuera de la cadena, también.
    bad("f(1.15 * Math.PI);", "1.15"),
    bad("f(Math.PI / 4 + 3);", "3"),
    // Los negativos se reportan con su signo.
    bad("f(x * -0.86);", "-0.86"),
  ],
});
