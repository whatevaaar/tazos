// tools/check-numeros.js: la regla `numeros` de check:repo (ADR 0007).
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkNumeros } from "../tools/check-numeros.js";
import { check } from "../tools/check-repo.js";

const SUP = "eslint-suppressions.json";
const RULE = "tazos/no-magic-numbers";
const rules = () => ({
  numeros: { adr: "0007", suppressions: SUP, rule: RULE },
});
const freeze = (data) => ({
  path: SUP,
  lines: 1,
  bytes: 10,
  text: JSON.stringify(data),
});
const code = (path) => ({ path, lines: 10, bytes: 100 });
const repo = (data) => [code("game.js"), code("src/a.js"), freeze(data)];
const only = (problems) => problems.map((p) => p.file);

test("check-numeros: una línea base en regla no da problemas", () => {
  const data = {
    "game.js": { [RULE]: { count: 612 } },
    "src/a.js": { [RULE]: { count: 3 } },
  };
  assert.deepEqual(checkNumeros(rules(), repo(data)), []);
  // También por check(): la regla está enchufada al checker.
  assert.deepEqual(check(rules(), repo(data)), []);
  // Sin la regla en repo-rules.json no revisa nada.
  assert.deepEqual(checkNumeros({}, []), []);
});

test("check-numeros: el archivo de supresiones tiene que estar versionado", () => {
  const problems = checkNumeros(rules(), [code("game.js")]);
  assert.deepEqual(only(problems), [SUP]);
  assert.equal(problems[0].adr, "0007");
  assert.match(problems[0].fix, /--suppress-rule tazos\/no-magic-numbers/);
});

test("check-numeros: JSON inválido falla", () => {
  const entries = [code("game.js"), { ...freeze({}), text: "{ roto" }];
  assert.deepEqual(only(checkNumeros(rules(), entries)), [SUP]);
});

test("check-numeros: solo se congela tazos/no-magic-numbers", () => {
  const data = {
    "game.js": { [RULE]: { count: 5 }, "no-unused-vars": { count: 2 } },
  };
  const problems = checkNumeros(rules(), repo(data));
  assert.deepEqual(only(problems), ["game.js"]);
  assert.match(problems[0].message, /no-unused-vars/);
});

test("check-numeros: una clave de un archivo que ya no existe falla", () => {
  const data = {
    "game.js": { [RULE]: { count: 5 } },
    "src/movido.js": { [RULE]: { count: 4 } },
  };
  const problems = checkNumeros(rules(), repo(data));
  assert.deepEqual(only(problems), ["src/movido.js"]);
  assert.match(problems[0].fix, /lint:prune/);
  assert.match(problems[0].fix, /renombra la clave/);
});

test("check-numeros: una cuenta que no es un entero positivo falla", () => {
  for (const count of [0, -3, 1.5, "7", undefined]) {
    const data = { "game.js": { [RULE]: { count } } };
    assert.deepEqual(only(checkNumeros(rules(), repo(data))), ["game.js"]);
  }
});
