// Tipos sin migrar a TypeScript (ADR 0012): TypeScript revisa el JavaScript
// del juego (JSDoc y src/contratos.d.ts) con tsconfig.json y no emite nada.
//
//   npm run types                       revisa; corre dentro de npm run lint
//   npm run types -- --update-baseline  baja la línea base (nunca la sube)
//   npm run types -- --all              además, enseña los errores congelados
//
// Los errores que ya había quedan contados por archivo en
// tools/types-baseline.json: un archivo que suma falla, uno que baja falla
// hasta fijar la marca, y uno que no está ahí tiene que estar en cero.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

export const BASELINE = "tools/types-baseline.json";
const CONFIG = "tsconfig.json";
const UPDATE = "npm run types -- --update-baseline";
const EXCEPTION = "ADR 0012, «Cómo pedir una excepción»";
const ROOT = fileURLToPath(new URL("..", import.meta.url));

// --- Medición ---------------------------------------------------------------

// Lo que tsconfig.json incluye, sin compilar.
export function config(root = ROOT) {
  const { config: json, error } = ts.readConfigFile(
    path.join(root, CONFIG),
    ts.sys.readFile,
  );
  if (error) throw new Error(text(error));
  const parsed = ts.parseJsonConfigFileContent(json, ts.sys, root);
  if (parsed.errors.length) throw new Error(parsed.errors.map(text).join("\n"));
  return parsed;
}
const text = (d) => ts.flattenDiagnosticMessageText(d.messageText, "\n");

// Compila en memoria. → { errors: [{ file, line, code, message }], sources:
// [{ file, text }] }, con rutas relativas a root y solo archivos del repo.
export function measure(root = ROOT) {
  const { fileNames, options } = config(root),
    program = ts.createProgram(fileNames, options),
    rel = (f) => path.relative(root, f).replaceAll("\\", "/");
  const errors = ts.getPreEmitDiagnostics(program).map((d) => ({
    file: d.file ? rel(d.file.fileName) : CONFIG,
    line: d.file ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : 1,
    code: "TS" + d.code,
    message: text(d),
  }));
  const sources = program
    .getSourceFiles()
    .map((s) => ({ file: rel(s.fileName), text: s.text }))
    .filter(
      (s) => !s.file.startsWith("..") && !s.file.includes("node_modules/"),
    );
  return { errors, sources };
}

export function count(errors) {
  const out = {};
  for (const { file } of errors) out[file] = (out[file] ?? 0) + 1;
  return out;
}

// --- Reglas -----------------------------------------------------------------

const valid = (n) => Number.isInteger(n) && n > 0;

// El ratchet: cuentas de hoy contra la línea base, archivo por archivo.
export function checkCounts(now, baseline) {
  const out = [];
  const files = new Set([...Object.keys(baseline), ...Object.keys(now)]);
  for (const file of files) {
    const n = now[file] ?? 0,
      base = baseline[file];
    if (base !== undefined && !valid(base))
      out.push({
        file,
        message: `cuenta inválida en ${BASELINE}: ${JSON.stringify(base)}.`,
        fix: "Cada cuenta es un entero mayor que cero.",
      });
    else if (n > (base ?? 0))
      out.push({
        file,
        show: true,
        message: base
          ? `errores de tipos: ${n}; la línea base dice ${base} (+${n - base}).`
          : `errores de tipos: ${n}; este archivo está en cero.`,
        fix:
          "Arréglalo o anota el tipo con JSDoc (los contratos están en " +
          `src/contratos.d.ts). Si no se puede: ${EXCEPTION}.`,
      });
    else if (n < (base ?? 0))
      out.push({
        file,
        message: `errores de tipos: ${n}; la línea base dice ${base}. Bajó.`,
        fix: `Fija la marca: corre \`${UPDATE}\` y sube el cambio en este PR.`,
      });
  }
  return out;
}

// Lo que apagaría la revisión sin que se vea en la línea base.
export function checkSources(sources) {
  const out = [];
  for (const { file, text: source } of sources) {
    if (/\.[cm]?tsx?$/.test(file) && !/\.d\.[cm]?ts$/.test(file))
      out.push({
        file,
        message: "el código va en JavaScript.",
        fix: "Pásalo a .js con JSDoc; TypeScript solo declara tipos (.d.ts).",
      });
    source.split("\n").forEach((line, i) => {
      const at = `${file}:${i + 1}`;
      if (/@ts-(ignore|nocheck)\b/.test(line))
        out.push({
          file: at,
          message: "@ts-ignore y @ts-nocheck apagan la revisión en silencio.",
          fix: `Usa \`@ts-expect-error -- motivo\` en esa línea (${EXCEPTION}).`,
        });
      else if (/@ts-expect-error\b(?!\s+--\s+\S)/.test(line))
        out.push({
          file: at,
          message: "@ts-expect-error sin motivo.",
          fix: `Escribe \`@ts-expect-error -- motivo\` (${EXCEPTION}).`,
        });
    });
  }
  return out;
}

// --update-baseline: cada marca baja a la cuenta de hoy y la que llega a
// cero sale. Lo que subió o es nuevo no lo toca: eso se edita a mano.
export function ratchet(now, baseline) {
  const next = {},
    changes = [];
  for (const [file, base] of Object.entries(baseline)) {
    const n = Math.min(base, now[file] ?? 0);
    if (n > 0) next[file] = n;
    if (n < base) changes.push(`${file}: ${base} → ${n}`);
  }
  return { next, changes };
}

// --- Entrada y salida -------------------------------------------------------

export function main(argv, { root = ROOT, log = console.log } = {}) {
  const full = path.join(root, BASELINE);
  let baseline = JSON.parse(fs.readFileSync(full, "utf8"));
  const { errors, sources } = measure(root),
    now = count(errors);
  if (argv.includes("--update-baseline")) {
    const { next, changes } = ratchet(now, baseline);
    if (changes.length) {
      fs.writeFileSync(full, `${JSON.stringify(next, null, 2)}\n`);
      for (const c of changes) log(`baja: ${c}`);
      log(`Actualizado ${BASELINE}: súbelo en el PR.`);
    } else log("La línea base ya estaba al día: nada que bajar.");
    baseline = next;
  }
  const problems = [...checkSources(sources), ...checkCounts(now, baseline)];
  // De un archivo que sumó se enseñan todos: la cuenta no dice cuál es nuevo.
  const shown = new Set(problems.filter((p) => p.show).map((p) => p.file));
  for (const e of errors)
    if (shown.has(e.file) || argv.includes("--all"))
      log(`${e.file}:${e.line} ${e.code} ${e.message}`);
  for (const p of problems) {
    log(`ERROR [types · ADR 0012] ${p.file}: ${p.message}`);
    log(`  Cómo arreglarlo: ${p.fix}`);
  }
  if (problems.length) {
    log(`\ntypes: ${problems.length} problema(s). Línea base: ${BASELINE}.`);
    return 1;
  }
  log(
    `types: ${sources.length} archivos, ${errors.length} errores congelados ` +
      `en ${Object.keys(baseline).length}, ninguno nuevo.`,
  );
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  process.exit(main(process.argv.slice(2)));
