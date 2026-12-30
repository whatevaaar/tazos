// tools/check-capas.js y tools/eslint-pureza.js: capas, ciclos, dueño del
// estado y módulos puros (ADR 0013).
import { describe, it, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { ESLint, RuleTester } from "eslint";
import {
  capaDe,
  checkCapas,
  ciclos,
  escrituras,
  esPuro,
  ratchetCapas,
} from "../tools/check-capas.js";
import { load } from "../tools/check-repo.js";
import { rule } from "../tools/eslint-pureza.js";

const src = (path, text) => ({ path, text });
const reglas = (baseline = { imports: {}, estado: {} }) => ({
  capas: {
    adr: "0013",
    files: "^(src/.*|game)\\.js$",
    registro: "registro",
    mapa: [
      { id: "juego", match: "^game\\.js$", usa: ["registro", "ui", "cuenta"] },
      { id: "registro", match: "^src/modes/index\\.js$", usa: ["modos"] },
      { id: "modos", match: "^src/modes/", usa: ["ui", "cuenta"] },
      { id: "ui", match: "^src/ui/", usa: ["cuenta"] },
      { id: "cuenta", match: "^src/cuenta/", usa: ["registro"] },
    ],
    estado: { duena: "cuenta" },
    puros: {
      files: ["^src/(cuenta|modes)/"],
      salvo: ["^src/modes/index\\.js$", "/hub\\.js$"],
      baseline: {},
    },
    baseline,
  },
});
const mal = (entries, r = reglas()) =>
  checkCapas(r, entries).map((p) => `${p.file}: ${p.message}`);

test("capas: sin la regla no se revisa nada; en regla no hay problemas", () => {
  assert.deepEqual(checkCapas({}, []), []);
  const entries = [
    src("game.js", 'import "./src/ui/a.js";\nimport "./src/modes/index.js";'),
    src("src/ui/a.js", 'import { x } from "../cuenta/x.js";'),
    src("src/cuenta/x.js", "export const x = 1;"),
    src("src/modes/index.js", 'export * from "./uno/hub.js";'),
    src("src/modes/uno/hub.js", 'import "../../ui/a.js";'),
    // Lo que no es del juego no cuenta.
    src("tools/t.js", 'import "../game.js"; state.x = 1;'),
  ];
  assert.deepEqual(mal(entries), []);
});

test("capas: import contra el mapa, con export … from e import()", () => {
  const entries = [
    src("game.js", ""),
    src(
      "src/ui/a.js",
      'import "../../game.js";\n// import "../modes/index.js"',
    ),
    src("src/ui/b.js", 'const m = import("../modes/index.js");'),
    src("src/ui/c.js", 'export * from "../modes/index.js";'),
    src("src/modes/index.js", ""),
  ];
  const problems = checkCapas(reglas(), entries);
  assert.deepEqual(
    problems.map((p) => p.file),
    ["src/ui/a.js", "src/ui/b.js", "src/ui/c.js"],
  );
  assert.match(problems[0].message, /«ui» no importa de «juego» \(game\.js\)/);
  assert.match(problems[0].fix, /Puede usar: cuenta/);
  assert.equal(problems[0].adr, "0013");
});

test("capas: un módulo sin capa falla", () => {
  const [p] = mal([src("src/suelto.js", "")]);
  assert.match(p, /src\/suelto\.js: no tiene capa/);
});

test("capas: cero ciclos, también de uno y por import()", () => {
  assert.deepEqual(ciclos({ a: ["b"], b: ["c"], c: [], d: ["c"] }), []);
  assert.deepEqual(ciclos({ a: ["b"], b: ["c"], c: ["a"], d: ["a"] }), [
    ["a", "b", "c"],
  ]);
  assert.deepEqual(ciclos({ a: ["a"] }), [["a"]]);
  const entries = [
    src("src/cuenta/a.js", 'import "./b.js";'),
    src("src/cuenta/b.js", 'const a = () => import("./a.js");'),
  ];
  const [p] = mal(entries);
  assert.match(p, /ciclo de imports: src\/cuenta\/a\.js ↔ src\/cuenta\/b\.js/);
});

test("capas: un módulo puro solo importa puros o el registro", () => {
  const entries = [
    src("src/modes/index.js", ""),
    src("src/ui/a.js", ""),
    src("src/cuenta/a.js", 'import "../modes/index.js";'),
    src("src/modes/uno/reglas.js", 'import "../../ui/a.js";'),
    src("src/modes/uno/hub.js", 'import "../../ui/a.js";'),
  ];
  assert.deepEqual(mal(entries), [
    "src/modes/uno/reglas.js: es un módulo puro e importa src/ui/a.js, que no lo es.",
  ]);
  const r = reglas();
  r.capas.puros.baseline = { "src/ui/a.js": 1, "src/cuenta/no.js": 1 };
  assert.equal(
    mal(entries, r).filter((m) => /capas\.puros\.baseline/.test(m)).length,
    2,
  );
});

test("capas: qué cuenta como escribir en `state`", () => {
  const si = [
    "state.a = 1",
    "state.a.b ??= 2",
    "state . a += 1",
    "state.a++",
    "--state.a",
    "delete state.a",
    "state.a[i].b = 3",
    "state.a[b[0]] = 3",
    "state.a.push(1)",
    "state.news\n  .splice(0)",
    "Object.assign(state, x)",
    "host.state.a = 1",
  ];
  for (const code of si) assert.equal(escrituras(code), 1, code);
  const no = [
    "state.a === 1",
    "state.a == 1",
    "state.a <= 1",
    "x = state.a",
    "f(() => state.a)",
    "[...state.a].sort()",
    "state.a.filter(f).sort()",
    "estate.a = 1",
    "mistate.a = 1",
    "e.state = 1",
    "const { state } = host",
    "Object.assign({}, state)",
    "f({ state }, (a) => a)",
  ];
  for (const code of no) assert.equal(escrituras(code), 0, code);
});

test("capas: solo la capa dueña escribe el estado, con ratchet", () => {
  const con = (n) => [
    src("src/ui/a.js", "state.a = 1; // state.b = 2\n".repeat(n)),
    src("src/cuenta/x.js", "state.a = 1;"),
  ];
  const r = reglas({ imports: {}, estado: { "src/ui/a.js": 2 } });
  assert.deepEqual(mal(con(2), r), []);
  assert.match(mal(con(3), r)[0], /3 veces; la línea base dice 2/);
  assert.match(mal(con(1), r)[0], /bajó de 2 a 1/);
  const changes = [];
  ratchetCapas(r, con(3), changes);
  assert.deepEqual(changes, []);
  ratchetCapas(r, con(1), changes);
  assert.deepEqual(changes, ["src/ui/a.js (capas, estado): 2 → 1"]);
  assert.deepEqual(mal(con(1), r), []);
  ratchetCapas(r, con(0), changes);
  assert.deepEqual(r.capas.baseline.estado, {});
});

test("capas: los imports congelados solo bajan", () => {
  const juego = src("game.js", "");
  const con = (text) => [juego, src("src/ui/a.js", text)];
  const r = reglas({ imports: { "src/ui/a.js": ["game.js"] }, estado: {} });
  const antes = structuredClone(r);
  assert.deepEqual(mal(con('import "../../game.js";'), r), []);
  assert.match(mal(con(""), r)[0], /ya no importa game\.js/);
  const changes = [];
  ratchetCapas(r, con('import "../../game.js";'), changes);
  assert.deepEqual(r, antes);
  ratchetCapas(r, con(""), changes);
  assert.deepEqual(changes, ["src/ui/a.js (capas): ya no importa game.js"]);
  assert.deepEqual(r.capas.baseline.imports, {});
  ratchetCapas({}, [], changes);
});

const RAIZ = new URL("..", import.meta.url);
const deVerdad = JSON.parse(
  fs.readFileSync(new URL("tools/repo-rules.json", RAIZ), "utf8"),
);

test("capas: el mapa del repo es un orden, salvo el registro", () => {
  const { mapa } = deVerdad.capas;
  const ids = mapa.map((c) => c.id);
  const grafo = Object.fromEntries(mapa.map((c) => [c.id, c.usa]));
  for (const c of mapa) for (const u of c.usa) assert.ok(ids.includes(u), u);
  // El registro es la puerta de los modos (ADR 0005 §3.1): sin él, ninguna
  // capa llega a otra que la use.
  const sin = { ...grafo, registro: [] };
  assert.deepEqual(ciclos(sin), []);
});

test("capas: una mutación real se detecta en el repo", () => {
  const entries = load(fileURLToPath(RAIZ), deVerdad);
  assert.deepEqual(checkCapas(deVerdad, entries), []);
  const con = entries.map((e) =>
    e.path === "src/modes/canal99/slot.js"
      ? { ...e, text: `${e.text}import "./canal.js";\n` }
      : e,
  );
  assert.match(checkCapas(deVerdad, con)[0].message, /ciclo de imports/);
});

test("pureza: ESLint la aplica a los puros del mapa y solo a ellos", async () => {
  const eslint = new ESLint({ cwd: fileURLToPath(RAIZ) });
  for (const [file, puro] of [
    ["src/match/engine.js", true],
    ["src/cuenta/preferencias.js", true],
    ["src/modes/canal99/canal.js", true],
    ["src/modes/canal99/hub.js", false],
    ["src/ui/settings.js", false],
  ]) {
    assert.equal(esPuro(deVerdad.capas, file), puro, file);
    assert.ok(capaDe(deVerdad.capas, file), file);
    const [{ messages }] = await eslint.lintText(
      "export const f = () => document.title;\n",
      { filePath: file },
    );
    assert.deepEqual(
      messages.map((m) => m.ruleId),
      puro ? ["capas/pureza"] : [],
      file,
    );
  }
});

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const filename = "src/x.js";
const options = [{ base: { [filename]: 1 } }];
const impuro = (code, ...ques) => ({
  code,
  errors: ques.map((que) => ({
    messageId: "impuro",
    data: { que, base: 0, hay: ques.length },
  })),
});

new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
}).run("capas/pureza", rule, {
  valid: [
    "export const f = (rand = Math.random, now = Date.now()) => rand() + now;",
    "export const g = ({ reloj = () => performance.now() }) => reloj();",
    "export const h = (t) => new Date(t).getMonth() + Math.floor(t);",
    // Una variable local con nombre de global no es el global.
    "export const k = (document, setTimeout) => setTimeout(document.title);",
    "import { fetch } from './x.js'; fetch(console, structuredClone({}));",
    { code: "Math.random();", filename, options },
  ],
  invalid: [
    impuro("const r = Math.random();", "Math.random"),
    impuro('parseInt(Math["random"]);', "Math.random"),
    impuro(
      "Array.of(Date.now(), new Date(), Date());",
      "Date.now",
      "new Date()",
      "Date()",
    ),
    impuro("document.title; globalThis.x;", "document", "globalThis"),
    impuro(
      "if (localStorage.a) requestIdleCallback(null);",
      "localStorage",
      "requestIdleCallback",
    ),
    {
      code: "Math.random(); Math.random();",
      filename,
      options,
      errors: 2,
    },
    {
      code: "f();function f() {}",
      filename,
      options,
      errors: [{ messageId: "baja" }],
    },
  ],
});
