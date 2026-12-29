// Reglas del repo (ADR 0003), forma de los ADR (ADR 0004), modos (ADR 0005,
// en tools/check-modes.js), números mágicos (ADR 0007, tools/check-numeros.js),
// forma del CI (ADR 0011, tools/check-ci.js), capas (ADR 0013,
// tools/check-capas.js) y colores (ADR 0014, tools/check-colores.js).
//
//   npm run check:repo                       revisa los archivos versionados
//   npm run check:repo -- --update-baseline  baja la línea base (nunca la sube)
//   npm run check:repo -- --bundle           revisa el tamaño del build (dist/)
//
// Las reglas viven en tools/repo-rules.json. Solo mira lo que git versiona
// (git ls-files): node_modules/, dist/, artifacts/ y lo no agregado no cuentan.
// Sin dependencias: Node y git.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { checkCapas, ratchetCapas } from "./check-capas.js";
import { checkCi } from "./check-ci.js";
import { checkColores, ratchetColores } from "./check-colores.js";
import { checkModes, ratchetModes } from "./check-modes.js";
import { checkNumeros } from "./check-numeros.js";

export const RULES = "tools/repo-rules.json";
const UPDATE = "npm run check:repo -- --update-baseline";
const EXCEPTION = "ADR 0003, «Cómo pedir una excepción»";

// --- Medición ---------------------------------------------------------------

// Esperas de tiempo fijo en un recorrido de Playwright.
export const countWaits = (text) => text.split(/\.waitForTimeout\b/).length - 1;

// Igual que git: un NUL en los primeros 8000 bytes lo hace binario.
export const isBinary = (buf) => buf.subarray(0, 8000).includes(0);

// Líneas como `wc -l`, más la última si no termina en salto de línea.
export function countLines(buf) {
  let n = 0;
  for (const b of buf) if (b === 10) n++;
  if (buf.length && buf[buf.length - 1] !== 10) n++;
  return n;
}

// Bytes de texto contados con LF: con core.autocrlf en Windows el mismo
// archivo pesa más en disco que en CI, y la línea base no debe depender de eso.
export function measure(buf) {
  if (isBinary(buf)) return { lines: null, bytes: buf.length };
  let cr = 0;
  for (let i = 1; i < buf.length; i++)
    if (buf[i] === 10 && buf[i - 1] === 13) cr++;
  return { lines: countLines(buf), bytes: buf.length - cr };
}

// --- Reglas -----------------------------------------------------------------

const test = (pattern, file) => new RegExp(pattern).test(file);
const firstMatch = (limits = [], file) =>
  limits.find((l) => test(l.match, file));
const kib = (n) => `${Math.round(n / 1024)} KB`;
const fmt = (kind, n) =>
  ({
    bytes: `${n} bytes (${kib(n)})`,
    lines: `${n} líneas`,
    waits: `${n} esperas fijas`,
  })[kind];

function problem(group, rules, file, message, fix) {
  const adr = rules[group]?.adr;
  return { rule: group, adr, file, message, fix };
}

const isMarkdown = (file) => /\.(md|markdown|mdx)$/i.test(file);
const mdAllowed = (md, file) =>
  md.allowed.includes(file) || (md.patterns ?? []).some((p) => test(p, file));
const filled = (v) => typeof v === "string" && v.trim() !== "";
// Una excepción temporal vale solo si dice por qué y cuándo se retira.
const validTemporary = (t) =>
  filled(t?.path) && filled(t.motivo) && filled(t.retirar_cuando);

// markdown.temporary: .md permitidos mientras dure algo (p. ej. una guía de
// implementación hasta que se implemente). Cada uno lleva motivo y condición
// de retiro, y el checker los recuerda en cada corrida.
function checkTemporary(rules, entries) {
  const md = rules.markdown;
  const out = [];
  const files = new Set(entries.map((e) => e.path));
  for (const t of md.temporary ?? []) {
    const file = filled(t?.path) ? t.path : "markdown.temporary";
    const bad = (message, fix) =>
      out.push(problem("markdown", rules, file, message, fix));
    if (!validTemporary(t))
      bad(
        "excepción temporal sin path, motivo o retirar_cuando.",
        'Cada entrada de markdown.temporary lleva { "path", "motivo", ' +
          `"retirar_cuando" }, con texto (${EXCEPTION}).`,
      );
    else if (mdAllowed(md, t.path))
      bad(
        "es excepción temporal, pero ya lo permiten markdown.allowed o " +
          "markdown.patterns.",
        `Quítalo de markdown.temporary en ${RULES}.`,
      );
    else if (!files.has(t.path))
      bad(
        "ya no existe, pero sigue en markdown.temporary.",
        `Se cumplió «${t.retirar_cuando}»: corre \`${UPDATE}\` y sube el ` +
          "cambio.",
      );
  }
  return out;
}

// Lo que el checker recuerda en cada corrida: las excepciones temporales.
export function reminders(rules) {
  return (rules.markdown?.temporary ?? [])
    .filter(validTemporary)
    .map(
      (t) =>
        `recordatorio [markdown · temporal] ${t.path}: ${t.motivo} ` +
        `Retirar cuando: ${t.retirar_cuando}`,
    );
}

function checkMarkdown(rules, entries) {
  const md = rules.markdown;
  if (!md) return [];
  const out = checkTemporary(rules, entries);
  const temporary = new Set(
    (md.temporary ?? []).filter(validTemporary).map((t) => t.path),
  );
  for (const { path: file } of entries) {
    if (!isMarkdown(file)) continue;
    if (mdAllowed(md, file) || temporary.has(file)) continue;
    out.push(
      problem(
        "markdown",
        rules,
        file,
        "este .md no está permitido.",
        "Mueve lo vigente a HANDOFF.md (estado, guías, pendientes), a un ADR " +
          "docs/adr/NNNN-titulo.md (decisiones) o, si es una guía estética, a " +
          "docs/estetica/, y bórralo. Si hace falta solo mientras dura algo, " +
          "agrégalo a markdown.temporary con motivo y retirar_cuando en " +
          `${RULES} (${EXCEPTION}).`,
      ),
    );
  }
  return out;
}

function checkRoot(rules, entries) {
  const root = rules.root;
  if (!root) return [];
  const out = [];
  const files = new Set();
  const dirs = new Set();
  for (const { path: file } of entries) {
    const i = file.indexOf("/");
    if (i < 0) files.add(file);
    else dirs.add(file.slice(0, i));
  }
  for (const file of files) {
    if (root.allowed.includes(file) || root.exceptions.includes(file)) continue;
    out.push(
      problem(
        "root",
        rules,
        file,
        "archivo en la raíz que no está en root.allowed ni en root.exceptions.",
        "El código del juego nuevo va en src/, las herramientas en tools/, las " +
          "pruebas en test/, el arte y los datos en assets/, la documentación " +
          "en docs/. Si tiene que vivir en la raíz (una herramienta solo lo " +
          `busca ahí), agrégalo a root.allowed en ${RULES} (${EXCEPTION}).`,
      ),
    );
  }
  for (const dir of dirs) {
    if (root.dirs.includes(dir)) continue;
    out.push(
      problem(
        "root",
        rules,
        `${dir}/`,
        "carpeta nueva en la raíz.",
        `Usa una de las carpetas de root.dirs (${root.dirs.join(", ")}) o ` +
          `agrégala ahí en ${RULES} (${EXCEPTION}).`,
      ),
    );
  }
  for (const file of root.exceptions) {
    if (root.allowed.includes(file))
      out.push(
        problem(
          "root",
          rules,
          file,
          "está en root.allowed y en root.exceptions a la vez.",
          `Déjalo en una sola lista de ${RULES}.`,
        ),
      );
    else if (!files.has(file))
      out.push(
        problem(
          "root",
          rules,
          file,
          "ya no está en la raíz, pero sigue en root.exceptions.",
          `La lista solo se achica: corre \`${UPDATE}\` y sube el cambio.`,
        ),
      );
  }
  return out;
}

// Para cada archivo y cada medida (lines, bytes y, en e2e, waits: las esperas
// fijas, `waitForTimeout`): el límite que le toca, su valor actual y lo que dice
// la línea base.
function sizes(rules, entries) {
  const size = rules.size ?? {};
  const out = [];
  for (const e of entries) {
    for (const kind of ["lines", "bytes", "waits"]) {
      const limit = firstMatch(size[kind], e.path);
      if (!limit || e[kind] == null) continue;
      const base = size.baseline?.[e.path]?.[kind];
      out.push({ file: e.path, kind, value: e[kind], limit, base });
    }
  }
  return out;
}

function checkSize(rules, entries) {
  const size = rules.size;
  if (!size) return [];
  const out = [];
  const seen = new Set();
  for (const { file, kind, value, limit, base } of sizes(rules, entries)) {
    if (base != null) seen.add(`${file}\0${kind}`);
    const what = `${fmt(kind, value)}`;
    const label = `límite ${fmt(kind, limit.max)} para ${limit.label}`;
    if (base == null) {
      if (value > limit.max)
        out.push(
          problem(
            "size",
            rules,
            file,
            `${what}; ${label}.`,
            (limit.fix ??
              "Pártelo (un módulo por responsabilidad) o, si es imagen, " +
                "comprímela o bájale la resolución.") +
              " La línea base no admite archivos nuevos por sí sola: una " +
              "excepción se agrega a mano en " +
              `size.baseline de ${RULES} (${EXCEPTION}).`,
          ),
        );
      continue;
    }
    if (value <= limit.max)
      out.push(
        problem(
          "size",
          rules,
          file,
          `${what}: ya cumple (${label}), pero sigue en la línea base.`,
          `Sácalo de la línea base: corre \`${UPDATE}\` y sube el cambio.`,
        ),
      );
    else if (value > base)
      out.push(
        problem(
          "size",
          rules,
          file,
          `${what}; la línea base dice ${base} (+${value - base}). ` +
            "Un archivo de la línea base no puede crecer.",
          (limit.fix ??
            "Saca lo nuevo a otro módulo, o compensa quitando lo mismo del " +
              "archivo.") +
            " Si es imprescindible, sube el valor a mano en " +
            `size.baseline de ${RULES} y explícalo en el PR (${EXCEPTION}).`,
        ),
      );
    else if (value < base)
      out.push(
        problem(
          "size",
          rules,
          file,
          `${what}; la línea base dice ${base} (−${base - value}). Bajó: ` +
            "hay que fijar la nueva marca.",
          `Corre \`${UPDATE}\` y sube el cambio en este mismo PR.`,
        ),
      );
  }
  for (const [file, kinds] of Object.entries(size.baseline ?? {}))
    for (const kind of Object.keys(kinds))
      if (!seen.has(`${file}\0${kind}`))
        out.push(
          problem(
            "size",
            rules,
            file,
            `está en la línea base (${kind}), pero ya no existe o esa medida ` +
              "no le aplica.",
            `Corre \`${UPDATE}\`. Si lo moviste, renombra la clave a mano en ` +
              `size.baseline de ${RULES} con el mismo valor.`,
          ),
        );
  return out;
}

const ADR_NAME = /^docs\/adr\/(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const ADR_TITLE = /^# ADR (\d{4}) · \S/;
const ADR_STATE =
  /^Estado: (propuesta|aceptada|reemplazada por \d{4}|obsoleta)\b/m;

function checkAdrs(rules, entries) {
  const conf = rules.adrs;
  if (!conf) return [];
  const out = [];
  const bad = (file, message, fix) =>
    out.push(problem("adrs", rules, file, message, fix));
  const numbers = new Map();
  for (const e of entries) {
    if (!e.path.startsWith(`${conf.dir}/`)) continue;
    const name = ADR_NAME.exec(e.path);
    if (!name) {
      bad(
        e.path,
        "nombre de ADR inválido.",
        "Usa docs/adr/NNNN-titulo-en-kebab-case.md (sin acentos ni mayúsculas).",
      );
      continue;
    }
    const n = name[1];
    if (numbers.has(n))
      bad(
        e.path,
        `repite el número ${n} (también ${numbers.get(n)}).`,
        "Toma el siguiente número libre: nunca se reutiliza uno (ADR 0004).",
      );
    numbers.set(n, e.path);
    const text = e.text ?? "";
    const title = ADR_TITLE.exec(text);
    if (!title || title[1] !== n)
      bad(
        e.path,
        `la primera línea debe ser «# ADR ${n} · Título».`,
        "Ver la plantilla de ADR 0004.",
      );
    if (!ADR_STATE.test(text))
      bad(
        e.path,
        "falta la línea «Estado: …».",
        "Agrega «Estado: propuesta | aceptada | reemplazada por NNNN | " +
          "obsoleta» bajo el título (ADR 0004).",
      );
  }
  // Cada grupo de reglas cita su ADR, y ese ADR dice qué lo verifica.
  for (const [group, value] of Object.entries(rules)) {
    if (!value?.adr) continue;
    const file = numbers.get(value.adr);
    const text = entries.find((e) => e.path === file)?.text ?? "";
    if (!file)
      bad(
        RULES,
        `la regla «${group}» cita el ADR ${value.adr}, que no existe.`,
        "Escribe el ADR o corrige el número.",
      );
    else if (!text.includes("tools/check-repo.js"))
      bad(
        file,
        `la regla «${group}» lo cita, pero el ADR no dice qué la verifica.`,
        "Agrega una sección «Verificación» que nombre tools/check-repo.js " +
          "(ADR 0004).",
      );
  }
  return out;
}

export function check(rules, entries) {
  return [
    ...checkMarkdown(rules, entries),
    ...checkRoot(rules, entries),
    ...checkSize(rules, entries),
    ...checkAdrs(rules, entries),
    ...checkModes(rules, entries),
    ...checkNumeros(rules, entries),
    ...checkCapas(rules, entries),
    ...checkCi(rules, entries),
    ...checkColores(rules, entries),
  ];
}

// --update-baseline: solo baja. Fija la marca de lo que se achicó, quita lo
// que ya cumple o ya no existe, lo que salió de la raíz y las excepciones
// temporales de .md que ya se borraron, y los ids de modo (modes.baseline)
// que bajaron. Lo que creció o es nuevo no lo toca: eso se edita a mano, a la
// vista en el PR.
export function ratchet(rules, entries) {
  const next = structuredClone(rules);
  const changes = [];
  if (next.size?.baseline) {
    const baseline = {};
    const now = new Map();
    for (const s of sizes(rules, entries)) now.set(`${s.file}\0${s.kind}`, s);
    for (const [file, kinds] of Object.entries(next.size.baseline)) {
      for (const [kind, base] of Object.entries(kinds)) {
        const s = now.get(`${file}\0${kind}`);
        if (!s || s.value <= s.limit.max) {
          changes.push(`${file} (${kind}): sale de la línea base`);
          continue;
        }
        const value = Math.min(base, s.value);
        if (value < base) changes.push(`${file} (${kind}): ${base} → ${value}`);
        (baseline[file] ??= {})[kind] = value;
      }
    }
    next.size.baseline = baseline;
  }
  if (next.root?.exceptions) {
    const here = new Set(
      entries.map((e) => e.path).filter((p) => !p.includes("/")),
    );
    next.root.exceptions = next.root.exceptions.filter((f) => {
      if (here.has(f)) return true;
      changes.push(`${f}: sale de root.exceptions`);
      return false;
    });
  }
  if (next.markdown?.temporary) {
    const files = new Set(entries.map((e) => e.path));
    next.markdown.temporary = next.markdown.temporary.filter((t) => {
      if (!validTemporary(t) || files.has(t.path)) return true;
      changes.push(`${t.path}: sale de markdown.temporary`);
      return false;
    });
  }
  ratchetModes(next, entries, changes);
  ratchetCapas(next, entries, changes);
  ratchetColores(next, entries, changes);
  return { rules: next, changes };
}

// files: tope por archivo. groups (UX-1): tope de la suma de los archivos de
// `dir` cuya ruta (relativa a dir, con /) cumple `match`: la primera
// descarga y el sitio completo que precachea el service worker.
export function checkBundle(rules, statSize, list = () => []) {
  const out = [];
  for (const g of rules.bundle?.groups ?? []) {
    const files = list(g.dir).filter((f) => test(g.match, f));
    const size = files.reduce((a, f) => a + statSize(`${g.dir}/${f}`), 0);
    if (!files.length)
      out.push(
        problem(
          "bundle",
          rules,
          `${g.dir}/ (${g.label})`,
          "no hay archivos.",
          "Corre `npm run build` antes de `check:repo -- --bundle`.",
        ),
      );
    else if (size > g.max)
      out.push(
        problem(
          "bundle",
          rules,
          `${g.dir}/ (${g.label})`,
          `${fmt("bytes", size)} en ${files.length} archivos; el tope es ${fmt("bytes", g.max)}.`,
          "Mueve arte fuera del primer tiro (paquetes calle/canal en " +
            `tools/build.js) o comprímelo; subir el tope es una decisión (${EXCEPTION}).`,
        ),
      );
  }
  for (const [file, max] of Object.entries(rules.bundle?.files ?? {})) {
    const size = statSize(file);
    if (size == null)
      out.push(
        problem(
          "bundle",
          rules,
          file,
          "no existe.",
          "Corre `npm run build` antes de `check:repo -- --bundle`.",
        ),
      );
    else if (size > max)
      out.push(
        problem(
          "bundle",
          rules,
          file,
          `${fmt("bytes", size)}; el tope es ${fmt("bytes", max)}.`,
          "Es la primera descarga del juego. Comprime o quita arte antes de " +
            `agregar más; subir el tope es una decisión (${EXCEPTION}).`,
        ),
      );
  }
  return out;
}

// --- Entrada y salida -------------------------------------------------------

// El git del PATH, como cualquier herramienta de desarrollo y el CI: no corre
// en producción ni con entradas de terceros (argumentos fijos, sin shell).
// Sonar S4036 (PATH) no aplica por eso.
const GIT = { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 };
const git = (args, cwd) => execFileSync("git", args, { ...GIT, cwd }); // NOSONAR

export function load(root, rules = {}) {
  const scan = rules.modes?.files ? new RegExp(rules.modes.files) : null;
  const ci = rules.ci ?? {};
  const list = git(["ls-files", "-z"], root);
  const entries = [];
  for (const file of list.split("\0")) {
    if (!file) continue;
    const full = path.join(root, file);
    // En el índice pero borrado del disco: ya no cuenta.
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;
    const buf = fs.readFileSync(full);
    const entry = { path: file, ...measure(buf) };
    const doc = file.endsWith(".md") && file.startsWith("docs/");
    const datos =
      [rules.numeros?.suppressions, ci.workflow, ci.parts].includes(file) ||
      (ci.e2e && file.startsWith(ci.e2e));
    if (doc || datos || (scan?.test(file) && entry.lines != null))
      entry.text = buf.toString("utf8").replace(/\r\n/g, "\n");
    if (firstMatch(rules.size?.waits, file))
      entry.waits = countWaits(buf.toString("utf8"));
    entries.push(entry);
  }
  return entries;
}

export function report(problems, log) {
  for (const p of problems) {
    const tag = p.adr ? `${p.rule} · ADR ${p.adr}` : p.rule;
    log(`ERROR [${tag}] ${p.file}: ${p.message}`);
    log(`  Cómo arreglarlo: ${p.fix}`);
  }
}

export function main(argv, { cwd = process.cwd(), log = console.log } = {}) {
  const root = git(["rev-parse", "--show-toplevel"], cwd).trim();
  const i = argv.indexOf("--rules");
  const rulesPath = path.resolve(root, i >= 0 ? argv[i + 1] : RULES);
  const rules = JSON.parse(fs.readFileSync(rulesPath, "utf8"));

  if (argv.includes("--bundle")) {
    const problems = checkBundle(
      rules,
      (file) => {
        const full = path.join(root, file);
        return fs.existsSync(full) ? fs.statSync(full).size : null;
      },
      (dir) => {
        const full = path.join(root, dir);
        if (!fs.existsSync(full)) return [];
        return fs
          .readdirSync(full, { recursive: true })
          .map((f) => f.replaceAll("\\", "/"))
          .filter((f) => fs.statSync(path.join(full, f)).isFile());
      },
    );
    report(problems, log);
    if (!problems.length) log("check:repo --bundle: el build cabe en su tope.");
    return problems.length ? 1 : 0;
  }

  const entries = load(root, rules);
  let current = rules;
  if (argv.includes("--update-baseline")) {
    const { rules: next, changes } = ratchet(rules, entries);
    if (changes.length) {
      fs.writeFileSync(rulesPath, `${JSON.stringify(next, null, 2)}\n`);
      for (const c of changes) log(`baja: ${c}`);
      log(`Actualizado ${path.relative(root, rulesPath)}: súbelo en el PR.`);
    } else log("La línea base ya estaba al día: nada que bajar.");
    current = next;
  }
  const problems = check(current, entries);
  for (const r of reminders(current)) log(r);
  report(problems, log);
  if (problems.length) {
    log(`\ncheck:repo: ${problems.length} problema(s). Reglas: ${RULES}.`);
    return 1;
  }
  log(`check:repo: ${entries.length} archivos versionados, todo en regla.`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  process.exit(main(process.argv.slice(2)));
