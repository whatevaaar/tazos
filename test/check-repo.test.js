// tools/check-repo.js: reglas del repo (ADR 0003) y forma de los ADR (0004).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  check,
  checkBundle,
  countLines,
  main,
  measure,
  ratchet,
  reminders,
} from "../tools/check-repo.js";

const ADR3 =
  "# ADR 0003 · Reglas\n\nEstado: aceptada.\n\nVerificación: tools/check-repo.js\n";
const ADR4 =
  "# ADR 0004 · ADRs\n\nEstado: aceptada (2026-12-26).\n\ntools/check-repo.js\n";

const rules = () => ({
  markdown: {
    adr: "0003",
    allowed: ["README.md", "HANDOFF.md"],
    patterns: [
      "^docs/adr/\\d{4}-[a-z0-9-]+\\.md$",
      "^docs/estetica/[a-z0-9-]+\\.md$",
    ],
  },
  root: {
    adr: "0003",
    allowed: ["README.md", "HANDOFF.md", "package.json"],
    dirs: ["docs", "src", "test", "tools", "assets"],
    exceptions: ["game.js", "canal.js"],
  },
  size: {
    adr: "0003",
    lines: [
      { label: "pruebas", match: "^test/.*\\.js$", max: 800 },
      { label: "código", match: "\\.(js|html)$", max: 600 },
    ],
    bytes: [{ label: "cualquier archivo", match: ".", max: 1000 }],
    baseline: {
      "game.js": { lines: 5090 },
      "assets/gallo.png": { bytes: 2000 },
    },
  },
  bundle: { adr: "0003", files: { "dist/index.html": 500 } },
  adrs: { adr: "0004", dir: "docs/adr" },
});

// Un repo sano: todo en regla.
const repo = () => [
  { path: "README.md", lines: 10, bytes: 100 },
  { path: "HANDOFF.md", lines: 10, bytes: 100 },
  { path: "package.json", lines: 10, bytes: 100 },
  { path: "game.js", lines: 5090, bytes: 900 },
  { path: "canal.js", lines: 500, bytes: 900 },
  { path: "src/save.js", lines: 600, bytes: 900 },
  { path: "test/a.test.js", lines: 800, bytes: 900 },
  { path: "assets/gallo.png", lines: null, bytes: 2000 },
  { path: "docs/adr/0003-reglas.md", lines: 5, bytes: 90, text: ADR3 },
  { path: "docs/adr/0004-adrs.md", lines: 5, bytes: 90, text: ADR4 },
];

const swap = (entries, file, patch) =>
  entries.map((e) => (e.path === file ? { ...e, ...patch } : e));
const only = (problems) => problems.map((p) => `${p.rule} ${p.file}`);

test("check-repo: medir cuenta líneas como wc -l y bytes de texto con LF", () => {
  assert.equal(countLines(Buffer.from("")), 0);
  assert.equal(countLines(Buffer.from("a\nb\n")), 2);
  assert.equal(countLines(Buffer.from("a\nb")), 2);
  assert.deepEqual(measure(Buffer.from("a\r\nb\r\n")), { lines: 2, bytes: 4 });
  assert.deepEqual(measure(Buffer.from("a\nb\n")), { lines: 2, bytes: 4 });
  // Binario (NUL, como decide git): solo bytes, tal cual.
  assert.deepEqual(measure(Buffer.from([137, 80, 0, 13, 10])), {
    lines: null,
    bytes: 5,
  });
});

test("check-repo: un repo en regla no da problemas", () => {
  assert.deepEqual(check(rules(), repo()), []);
});

test("check-repo: markdown fuera de la lista falla y cita el ADR 0003", () => {
  const entries = [
    ...repo(),
    { path: "assets/gen3/README.md", lines: 3, bytes: 30 },
    { path: "docs/notas.md", lines: 3, bytes: 30 },
  ];
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems).sort(), [
    "markdown assets/gen3/README.md",
    "markdown docs/notas.md",
  ]);
  const md = problems.find((p) => p.file === "assets/gen3/README.md");
  assert.equal(md.adr, "0003");
  assert.match(md.fix, /HANDOFF\.md/);
});

test("check-repo: las guías estéticas viven en docs/estetica/", () => {
  const md = (file) => ({ path: file, lines: 3, bytes: 30 });
  const entries = [
    ...repo(),
    md("docs/estetica/canal99.md"),
    md("docs/estetica/club.md"),
    md("docs/estetica/sub/otra.md"),
    md("assets/canal99/GUIA-ESTETICA.md"),
  ];
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems).sort(), [
    "markdown assets/canal99/GUIA-ESTETICA.md",
    "markdown docs/estetica/sub/otra.md",
  ]);
  assert.match(problems[0].fix, /docs\/estetica\//);
});

const GUIA = "docs/preproduccion/club-integracion.md";
const temporal = (patch = {}) => {
  const r = rules();
  r.markdown.temporary = [
    {
      path: GUIA,
      motivo: "Preproducción.",
      retirar_cuando: "Club listo.",
      ...patch,
    },
  ];
  return r;
};

test("check-repo: excepción temporal de .md con motivo y retiro", () => {
  const entries = [...repo(), { path: GUIA, lines: 3, bytes: 30 }];
  assert.deepEqual(check(temporal(), entries), []);
  assert.deepEqual(reminders(temporal()), [
    `recordatorio [markdown · temporal] ${GUIA}: Preproducción. ` +
      "Retirar cuando: Club listo.",
  ]);
  // Ya se borró: falla y --update-baseline la retira.
  const problems = check(temporal(), repo());
  assert.deepEqual(only(problems), [`markdown ${GUIA}`]);
  assert.match(problems[0].fix, /Club listo/);
  const { rules: next, changes } = ratchet(temporal(), repo());
  assert.deepEqual(next.markdown.temporary, []);
  assert.deepEqual(changes, [`${GUIA}: sale de markdown.temporary`]);
  // Si la allowlist ya lo permite, la excepción sobra.
  const club = { path: "docs/estetica/club.md", lines: 3, bytes: 30 };
  const redundant = temporal({ path: club.path });
  assert.match(
    check(redundant, [...repo(), club])[0].message,
    /ya lo permiten/,
  );
});

test("check-repo: excepción temporal sin motivo o sin retiro falla", () => {
  const entries = [...repo(), { path: GUIA, lines: 3, bytes: 30 }];
  for (const patch of [
    { motivo: undefined },
    { motivo: "  " },
    { retirar_cuando: undefined },
    { retirar_cuando: "" },
  ]) {
    const r = temporal(patch);
    const problems = check(r, entries);
    // La entrada no vale y el .md vuelve a estar prohibido.
    assert.deepEqual(only(problems), [`markdown ${GUIA}`, `markdown ${GUIA}`]);
    assert.match(problems[0].message, /sin path, motivo o retirar_cuando/);
    assert.match(problems[1].message, /no está permitido/);
    assert.deepEqual(reminders(r), []);
  }
});

test("check-repo: archivo o carpeta nuevos en la raíz fallan", () => {
  const entries = [
    ...repo(),
    { path: "save.js", lines: 100, bytes: 100 },
    { path: "scripts/x.js", lines: 1, bytes: 10 },
  ];
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems).sort(), ["root save.js", "root scripts/"]);
  assert.match(problems[0].fix, /src\//);
  assert.match(problems[0].fix, /root\.allowed/);
});

test("check-repo: root.exceptions solo se achica", () => {
  const entries = repo().filter((e) => e.path !== "canal.js");
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems), ["root canal.js"]);
  assert.match(problems[0].fix, /--update-baseline/);
  const { rules: next, changes } = ratchet(rules(), entries);
  assert.deepEqual(next.root.exceptions, ["game.js"]);
  assert.deepEqual(changes, ["canal.js: sale de root.exceptions"]);
  assert.deepEqual(check(next, entries), []);

  const both = rules();
  both.root.allowed.push("game.js");
  assert.match(check(both, repo())[0].message, /a la vez/);
});

test("check-repo: archivo nuevo que pasa el límite falla", () => {
  const entries = [
    ...repo(),
    { path: "src/grande.js", lines: 601, bytes: 900 },
    { path: "test/b.test.js", lines: 801, bytes: 900 },
    { path: "assets/nuevo.png", lines: null, bytes: 1001 },
  ];
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems).sort(), [
    "size assets/nuevo.png",
    "size src/grande.js",
    "size test/b.test.js",
  ]);
  const test800 = problems.find((p) => p.file === "test/b.test.js");
  assert.match(test800.message, /801 líneas; límite 800 líneas para pruebas/);
  // El ratchet no agrega a la línea base.
  const { rules: next } = ratchet(rules(), entries);
  assert.deepEqual(next.size.baseline, rules().size.baseline);
});

test("check-repo: ratchet, un archivo de la línea base que crece falla", () => {
  const entries = swap(repo(), "game.js", { lines: 5101 });
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems), ["size game.js"]);
  assert.match(problems[0].message, /5101 líneas; la línea base dice 5090/);
  assert.match(problems[0].message, /\+11/);
  // --update-baseline nunca sube: sigue fallando igual.
  const { rules: next, changes } = ratchet(rules(), entries);
  assert.equal(next.size.baseline["game.js"].lines, 5090);
  assert.deepEqual(changes, []);
  assert.deepEqual(only(check(next, entries)), ["size game.js"]);
});

test("check-repo: ratchet, si baja exige fijar la marca y --update-baseline la baja", () => {
  const entries = swap(repo(), "game.js", { lines: 4000 });
  const problems = check(rules(), entries);
  assert.deepEqual(only(problems), ["size game.js"]);
  assert.match(problems[0].message, /−1090/);
  assert.match(problems[0].fix, /--update-baseline/);
  const { rules: next, changes } = ratchet(rules(), entries);
  assert.equal(next.size.baseline["game.js"].lines, 4000);
  assert.deepEqual(changes, ["game.js (lines): 5090 → 4000"]);
  assert.deepEqual(check(next, entries), []);
});

test("check-repo: lo que ya cumple o ya no existe sale de la línea base", () => {
  let entries = swap(repo(), "game.js", { lines: 580 });
  entries = entries.filter((e) => e.path !== "assets/gallo.png");
  assert.deepEqual(only(check(rules(), entries)).sort(), [
    "size assets/gallo.png",
    "size game.js",
  ]);
  const { rules: next, changes } = ratchet(rules(), entries);
  assert.deepEqual(next.size.baseline, {});
  assert.equal(changes.length, 2);
  assert.deepEqual(check(next, entries), []);
});

test("check-repo: ADRs con nombre, título, estado y número únicos", () => {
  const entries = [
    ...repo(),
    { path: "docs/adr/5-malo.md", text: "# ADR 0005 · x\nEstado: aceptada\n" },
    {
      path: "docs/adr/0006-sin-estado.md",
      text: "# ADR 0006 · Algo\n\nDecisión.\n",
    },
    {
      path: "docs/adr/0007-otro-numero.md",
      text: "# ADR 0008 · Algo\n\nEstado: propuesta\n",
    },
    {
      path: "docs/adr/0003-repetido.md",
      text: "# ADR 0003 · Otra\n\nEstado: reemplazada por 0004\n",
    },
  ];
  const problems = check(rules(), entries).filter((p) => p.rule === "adrs");
  const msg = (file) =>
    problems
      .filter((p) => p.file === file)
      .map((p) => p.message)
      .join(" | ");
  // 5-malo.md tampoco cumple el patrón de markdown: dos reglas, dos errores.
  assert.match(msg("docs/adr/5-malo.md"), /nombre de ADR inválido/);
  assert.match(msg("docs/adr/0006-sin-estado.md"), /falta la línea «Estado/);
  assert.match(msg("docs/adr/0007-otro-numero.md"), /# ADR 0007 · Título/);
  assert.match(msg("docs/adr/0003-repetido.md"), /repite el número 0003/);
  assert.ok(problems.every((p) => p.adr === "0004"));
});

test("check-repo: cada regla cita un ADR que existe y que nombra al checker", () => {
  const sinAdr = repo().filter((e) => !e.path.startsWith("docs/adr/0003"));
  const problems = check(rules(), sinAdr);
  assert.ok(problems.length >= 4);
  assert.ok(problems.every((p) => /cita el ADR 0003/.test(p.message)));

  const mudo = swap(repo(), "docs/adr/0003-reglas.md", {
    text: "# ADR 0003 · Reglas\n\nEstado: aceptada.\n",
  });
  const [first] = check(rules(), mudo);
  assert.match(first.message, /no dice qué la verifica/);
});

test("check-repo: --bundle revisa el tope del build", () => {
  assert.match(checkBundle(rules(), () => null)[0].fix, /npm run build/);
  assert.match(checkBundle(rules(), () => 501)[0].message, /501 bytes/);
  assert.deepEqual(
    checkBundle(rules(), () => 500),
    [],
  );
});

test("check-repo: --bundle suma los grupos del build (UX-1)", () => {
  const r = rules();
  r.bundle.groups = [
    { label: "primera", dir: "dist", match: "^(index\\.html|a/x)", max: 300 },
  ];
  const sizes = { "dist/index.html": 100, "dist/a/x.1.js": 150, "dist/a/y": 9 };
  const list = () => Object.keys(sizes).map((f) => f.slice(5));
  assert.deepEqual(
    checkBundle(r, (f) => sizes[f], list),
    [],
  );
  sizes["dist/a/x.1.js"] = 201;
  const [over] = checkBundle(r, (f) => sizes[f], list);
  assert.match(over.message, /301 bytes .* en 2 archivos/);
  assert.match(over.file, /primera/);
  assert.match(
    checkBundle(
      r,
      (f) => sizes[f],
      () => [],
    )[0].fix,
    /build/,
  );
});

// De punta a punta: un repo git de verdad, solo con lo agregado al índice.
function tmpRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "check-repo-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  };
  const r = rules();
  r.size.baseline = { "game.js": { lines: 700 } };
  r.size.bytes[0].max = 100000;
  write("tools/repo-rules.json", `${JSON.stringify(r, null, 2)}\n`);
  for (const f of ["README.md", "HANDOFF.md", "package.json", "canal.js"])
    write(f, "x\n");
  write("game.js", "x\n".repeat(700));
  write("docs/adr/0003-reglas.md", ADR3);
  write("docs/adr/0004-adrs.md", ADR4);
  // Ni lo ignorado ni lo no agregado cuenta (node_modules, dist, artifacts…).
  write("node_modules/x/README.md", "x\n");
  const add = (...files) =>
    execFileSync("git", ["add", "--", ...(files.length ? files : ["."])], {
      cwd: dir,
    });
  write(".gitignore", "node_modules/\n");
  r.root.allowed.push(".gitignore");
  write("tools/repo-rules.json", `${JSON.stringify(r, null, 2)}\n`);
  add();
  write("NOTAS.md", "sin agregar\n");
  const run = (...argv) => {
    const lines = [];
    const code = main(argv, { cwd: dir, log: (l) => lines.push(l) });
    return { code, out: lines.join("\n") };
  };
  const rulesNow = () =>
    JSON.parse(fs.readFileSync(path.join(dir, "tools/repo-rules.json")));
  return { dir, write, add, run, rulesNow };
}

test("check-repo: main sobre un repo git (pasa, crece, baja y --update-baseline)", (t) => {
  const { dir, write, add, run, rulesNow } = tmpRepo();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  let r = run();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /todo en regla/);

  // Crece: falla y --update-baseline no lo sube.
  write("game.js", "x\n".repeat(710));
  add("game.js");
  r = run();
  assert.equal(r.code, 1);
  assert.match(r.out, /ERROR \[size · ADR 0003\] game\.js: 710 líneas/);
  r = run("--update-baseline");
  assert.equal(r.code, 1);
  assert.match(r.out, /nada que bajar/);
  assert.equal(rulesNow().size.baseline["game.js"].lines, 700);

  // Baja: falla hasta fijar la marca; --update-baseline la fija.
  write("game.js", "x\n".repeat(650));
  add("game.js");
  assert.equal(run().code, 1);
  r = run("--update-baseline");
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /game\.js \(lines\): 700 → 650/);
  assert.equal(rulesNow().size.baseline["game.js"].lines, 650);
  assert.equal(run().code, 0);

  // Un .md y un archivo nuevos en la raíz, ya agregados: fallan.
  write("save.js", "x\n");
  add("save.js", "NOTAS.md");
  r = run();
  assert.equal(r.code, 1);
  assert.match(r.out, /\[markdown · ADR 0003\] NOTAS\.md/);
  assert.match(r.out, /\[root · ADR 0003\] save\.js/);
});

test("check-repo: main recuerda las excepciones temporales en cada corrida", (t) => {
  const { dir, write, add, run } = tmpRepo();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = temporal();
  r.size.baseline = { "game.js": { lines: 700 } };
  r.size.bytes[0].max = 100000;
  r.root.allowed.push(".gitignore");
  write("tools/repo-rules.json", `${JSON.stringify(r, null, 2)}\n`);
  write(GUIA, "x\n");
  add("tools/repo-rules.json", GUIA);
  let out = run();
  assert.equal(out.code, 0, out.out);
  assert.match(out.out, /recordatorio \[markdown · temporal\] .*Club listo/);
  fs.rmSync(path.join(dir, GUIA));
  out = run();
  assert.equal(out.code, 1);
  assert.match(out.out, /ya no existe, pero sigue en markdown\.temporary/);
  assert.match(out.out, /recordatorio \[markdown · temporal\]/);
});

test("check-repo: main --bundle", (t) => {
  const { dir, write, run } = tmpRepo();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(run("--bundle").code, 1);
  write("dist/index.html", "x".repeat(400));
  const r = run("--bundle");
  assert.equal(r.code, 0, r.out);
});
