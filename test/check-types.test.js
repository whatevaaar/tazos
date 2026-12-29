// tools/check-types.js: el ratchet de tipos (ADR 0012), y que los contratos
// de src/contratos.d.ts digan lo mismo que las listas del código.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import {
  BASELINE,
  checkCounts,
  checkSources,
  config,
  main,
  ratchet,
} from "../tools/check-types.js";
import { HOOKS, KEYS } from "../src/match/modifiers.js";
import { EVENTS } from "../src/match/engine.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const files = (list) => list.map((p) => p.file);

test("igual que la línea base: nada que decir", () => {
  assert.deepEqual(checkCounts({ "a.js": 2 }, { "a.js": 2 }), []);
  assert.deepEqual(checkCounts({}, {}), []);
});

test("un archivo no suma errores, y uno nuevo empieza en cero", () => {
  const [p] = checkCounts({ "a.js": 3 }, { "a.js": 2 });
  assert.match(p.message, /tipos: 3; .*dice 2 \(\+1\)/);
  const [q] = checkCounts({ "nuevo.js": 1 }, {});
  assert.match(q.message, /está en cero/);
});

test("bajar un archivo no paga por subir otro", () => {
  const out = checkCounts({ "a.js": 1, "b.js": 3 }, { "a.js": 2, "b.js": 2 });
  assert.deepEqual(files(out), ["a.js", "b.js"]);
});

test("lo ganado se fija: bajar sin actualizar falla, y borrar también", () => {
  const out = checkCounts({ "a.js": 1 }, { "a.js": 2, "ya-no.js": 4 });
  assert.deepEqual(files(out), ["a.js", "ya-no.js"]);
  assert.match(out[0].fix, /--update-baseline/);
});

test("--update-baseline solo baja: no sube ni agrega", () => {
  const { next, changes } = ratchet(
    { "baja.js": 1, "sube.js": 9, "nuevo.js": 5 },
    { "baja.js": 3, "sube.js": 2, "limpio.js": 4 },
  );
  assert.deepEqual(next, { "baja.js": 1, "sube.js": 2 });
  assert.deepEqual(changes, ["baja.js: 3 → 1", "limpio.js: 4 → 0"]);
});

test("una cuenta que no es un entero positivo no vale", () => {
  for (const bad of [0, -1, 1.5, "2", null])
    assert.match(checkCounts({}, { "a.js": bad })[0].message, /inválida/);
});

test("la revisión no se apaga en silencio, ni entra código en TypeScript", () => {
  const of = (text, file = "src/a.js") => checkSources([{ file, text }]);
  assert.equal(of("// @ts-ignore\nx();").length, 1);
  assert.equal(of("// @ts-nocheck -- porque sí").length, 1);
  assert.equal(of("// @ts-expect-error\nx();")[0].file, "src/a.js:1");
  assert.deepEqual(of("// @ts-expect-error -- falta en lib.dom\nx();"), []);
  assert.equal(of("export {};", "src/a.ts").length, 1);
  assert.deepEqual(of("export {};", "src/a.d.ts"), []);
});

test("de punta a punta: suma, baja, se fija", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "types-"));
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  const lines = [];
  const run = (...argv) => main(argv, { root, log: (l) => lines.push(l) });
  try {
    fs.copyFileSync(
      path.join(ROOT, "tsconfig.json"),
      path.join(root, "tsconfig.json"),
    );
    const bad = "/** @type {number} */\nexport let n = 'uno';\n";
    write("src/a.js", bad);
    write(BASELINE, "{}\n");
    assert.equal(run(), 1);
    assert.ok(lines.some((l) => l.startsWith("src/a.js:2 TS2322")));
    // Actualizar no lo congela: subir es a mano.
    assert.equal(run("--update-baseline"), 1);
    write(BASELINE, '{ "src/a.js": 1 }\n');
    assert.equal(run(), 0);
    write("src/a.js", "/** @type {number} */\nexport let n = 1;\n");
    assert.equal(run(), 1);
    assert.equal(run("--update-baseline"), 0);
    const saved = fs.readFileSync(path.join(root, BASELINE), "utf8");
    assert.equal(saved, "{}\n");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("tsconfig.json incluye todo el JavaScript de src/ y el de la raíz", () => {
  const seen = new Set(
    config(ROOT).fileNames.map((f) =>
      path.relative(ROOT, f).replaceAll("\\", "/"),
    ),
  );
  const versioned = execFileSync("git", ["ls-files", "src/*.js", "*.js"], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter((f) => f.startsWith("src/") || (f && !f.includes("/")))
    // sw.js corre en un service worker y eslint.config.js en Node.
    .filter((f) => f !== "sw.js" && f !== "eslint.config.js")
    .filter((f) => fs.existsSync(path.join(ROOT, f)));
  assert.ok(versioned.length > 100);
  assert.deepEqual(
    versioned.filter((f) => !seen.has(f)),
    [],
  );
});

// Los nombres de los miembros de una interfaz de src/contratos.d.ts.
function members(name) {
  const file = path.join(ROOT, "src/contratos.d.ts"),
    source = ts.createSourceFile(
      file,
      fs.readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
    ),
    node = source.statements.find(
      (s) => ts.isInterfaceDeclaration(s) && s.name.text === name,
    );
  return node.members.map((m) => m.name.text).sort();
}

test("los contratos dicen los mismos hooks y eventos que el código", () => {
  assert.deepEqual(members("Modifier"), [...HOOKS, ...KEYS].sort());
  assert.deepEqual(members("EngineEvents"), [...EVENTS].sort());
});
