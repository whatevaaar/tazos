// Regla `modes` (ADR 0005, «Verificación», punto 1). La usa tools/check-repo.js.
//
// 1. Un literal de cadena que es, completo, un id de modo o de encuentro
//    (modes.tokens) solo vive en src/modes/<su modo>/ o en modes.allow
//    (test/, tools/). También cuenta la clase `c-<id>` (modes.classPrefix)
//    dentro de un literal, de HTML o de CSS.
// 2. Un import de src/modes/<id>/… desde fuera de esa carpeta solo puede
//    venir del registro (modes.registry) o de modes.allow.
// 3. Lo que ya estaba fuera de lugar queda en modes.baseline, por archivo y
//    por token, con el mismo ratchet de size.baseline (ADR 0003).
//
// Solo cuenta un literal completo: "cero" como texto de la interfaz («Te
// quedaste en cero»), "en la calle" o una ruta "assets/canal99/…" no son el
// id. Los comentarios no cuentan: el código se lee con un lexer mínimo.

// --- Lexer ------------------------------------------------------------------

const ID = /[\w$]/;
// Antes de una «/» que abre una expresión regular (y no una división).
const BEFORE_REGEX = new Set("(,=:[!&|?{};+-*%<>~^");
const KEYWORDS = new Set(
  "return typeof case do else in of new delete void throw yield await instanceof".split(
    " ",
  ),
);

// Separa un fuente JS en código y literales. `code` lleva los comentarios en
// blanco y cada literal como «"#k"» (k, su índice en `literals`). Cada
// literal es { text, whole }: whole si es la cadena entera (no un trozo de
// una plantilla con ${…}).
export function lexJs(src) {
  const literals = [];
  const tpl = []; // llaves abiertas dentro de cada ${…} pendiente
  const n = src.length;
  let code = "";
  let i = src.startsWith("#!") ? src.indexOf("\n") : 0;
  if (i < 0) i = n;
  let last = ""; // último carácter significativo del código
  let word = ""; // último identificador
  const push = (text, whole) => {
    code += `"#${literals.length}"`;
    literals.push({ text, whole });
    last = '"';
  };
  // Lee una plantilla desde después de «`» o de la «}» de un ${…}.
  const template = (first) => {
    let text = "";
    while (i < n) {
      const c = src[i];
      if (c === "\\") {
        text += src.slice(i, i + 2);
        i += 2;
      } else if (c === "`") {
        i++;
        return push(text, first);
      } else if (c === "$" && src[i + 1] === "{") {
        i += 2;
        push(text, false);
        tpl.push(0);
        last = "{";
        return;
      } else {
        text += c;
        i++;
      }
    }
    push(text, first);
  };
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === "/" && d === "/") {
      while (i < n && src[i] !== "\n") i++;
    } else if (c === "/" && d === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end < 0 ? n : end + 2;
      code += src.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else if (c === '"' || c === "'") {
      let text = "";
      i++;
      while (i < n && src[i] !== c && src[i] !== "\n") {
        if (src[i] === "\\") text += src[i++];
        text += src[i++];
      }
      i++;
      push(text, true);
    } else if (c === "`") {
      i++;
      template(true);
    } else if (
      c === "/" &&
      (!last ||
        BEFORE_REGEX.has(last) ||
        last === "}" ||
        (ID.test(last) && KEYWORDS.has(word)))
    ) {
      // Expresión regular: hasta la «/» que la cierra, fuera de [ ].
      let cls = false;
      code += src[i++];
      while (i < n && src[i] !== "\n") {
        const r = src[i];
        code += r;
        i++;
        if (r === "\\") code += src[i++] ?? "";
        else if (r === "[") cls = true;
        else if (r === "]") cls = false;
        else if (r === "/" && !cls) break;
      }
      last = "/";
      word = "";
    } else if (c === "}" && tpl.length && tpl.at(-1) === 0) {
      tpl.pop();
      i++;
      template(false);
    } else {
      if (tpl.length && c === "{") tpl[tpl.length - 1]++;
      if (tpl.length && c === "}") tpl[tpl.length - 1]--;
      if (ID.test(c)) {
        if (!ID.test(code.at(-1) ?? "")) word = "";
        word += c;
      }
      if (!/\s/.test(c)) last = c;
      code += c;
      i++;
    }
  }
  return { code, literals };
}

// HTML y CSS: sin comentarios, cada valor entre comillas es un literal.
function lexMarkup(src) {
  const code = src.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, " ");
  const literals = [];
  for (const m of code.matchAll(/(["'])([^"'\n]*)\1/g))
    literals.push({ text: m[2], whole: true });
  return { code, literals };
}

const isJs = (file) => /\.(js|mjs|cjs)$/.test(file);

// --- La regla ---------------------------------------------------------------

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// token → modo dueño.
function owners(conf) {
  const own = new Map();
  for (const [mode, tokens] of Object.entries(conf.tokens ?? {}))
    for (const t of tokens) own.set(t, mode);
  return own;
}

// Para un archivo: { token: veces } de los tokens fuera de su modo.
export function tokensIn(conf, file, text) {
  const own = owners(conf);
  const { code, literals } = isJs(file) ? lexJs(text) : lexMarkup(text);
  const found = {};
  const add = (t) => {
    if (inMode(conf, file) === own.get(t)) return;
    found[t] = (found[t] ?? 0) + 1;
  };
  const names = [...own.keys()].map(escape).join("|");
  const cls = conf.classPrefix
    ? new RegExp(
        `(?<![\\w-])${escape(conf.classPrefix)}(${names})(?![\\w-])`,
        "g",
      )
    : null;
  for (const l of literals) {
    if (l.whole && own.has(l.text)) add(l.text);
    if (cls) for (const m of l.text.matchAll(cls)) add(m[1]);
  }
  // En HTML y CSS, la clase también vive fuera de comillas (`.c-tito {`).
  if (cls && !isJs(file)) {
    const bare = code.replace(/(["'])[^"'\n]*\1/g, " ");
    for (const m of bare.matchAll(cls)) add(m[1]);
  }
  return found;
}

// El modo dueño de una ruta en src/modes/<id>/, o null.
function inMode(conf, file) {
  const m = new RegExp(`^${escape(conf.dir)}/([^/]+)/`).exec(file);
  return m ? m[1] : null;
}

const allowed = (conf, file) =>
  (conf.allow ?? []).some((p) => file.startsWith(p));

// Imports que entran a src/modes/<id>/ desde fuera de esa carpeta.
export function importsIn(conf, file, text) {
  if (!isJs(file) || file === conf.registry) return [];
  const { code, literals } = lexJs(text);
  const out = [];
  const re = /\b(?:from|import)\s*\(?\s*"#(\d+)"/g;
  for (const m of code.matchAll(re)) {
    const spec = literals[Number(m[1])].text;
    if (!spec.startsWith(".")) continue;
    const target = resolve(file, spec);
    const mode = inMode(conf, target);
    if (mode && mode !== inMode(conf, file)) out.push(target);
  }
  return out;
}

export function resolve(from, spec) {
  const parts = from.split("/").slice(0, -1);
  for (const p of spec.split("/")) {
    if (p === "..") parts.pop();
    else if (p !== ".") parts.push(p);
  }
  return parts.join("/");
}

const scanned = (conf, file) => new RegExp(conf.files).test(file);

// { archivo: { token: veces } } de todo el repo, sin lo permitido.
export function tokenCounts(conf, entries) {
  const out = {};
  for (const e of entries) {
    if (e.text == null || !scanned(conf, e.path) || allowed(conf, e.path))
      continue;
    const found = tokensIn(conf, e.path, e.text);
    if (Object.keys(found).length) out[e.path] = found;
  }
  return out;
}

const UPDATE = "npm run check:repo -- --update-baseline";
const EXCEPTION = "ADR 0005, «Cómo pedir una excepción»";
const list = (o) =>
  Object.entries(o)
    .map(([t, n]) => `"${t}" ×${n}`)
    .join(", ");

export function checkModes(rules, entries) {
  const conf = rules.modes;
  if (!conf) return [];
  const out = [];
  const bad = (file, message, fix) =>
    out.push({ rule: "modes", adr: conf.adr, file, message, fix });
  const counts = tokenCounts(conf, entries);
  const base = conf.baseline ?? {};
  for (const file of new Set([...Object.keys(counts), ...Object.keys(base)])) {
    const now = counts[file] ?? {};
    const was = base[file] ?? {};
    const up = {};
    const down = {};
    for (const t of new Set([...Object.keys(now), ...Object.keys(was)])) {
      const a = now[t] ?? 0;
      const b = was[t] ?? 0;
      if (a > b) up[t] = a - b;
      else if (a < b) down[t] = b - a;
    }
    if (Object.keys(up).length)
      bad(
        file,
        `nombra ids de modo fuera de src/modes/: ${list(up)} de más.`,
        "Un id de modo o de encuentro (modes.tokens) vive solo en " +
          `${conf.dir}/<su modo>/. Pídelo al modo por el registro ` +
          `(${conf.registry}) o mueve el código al modo. Si es ` +
          `imprescindible, súbelo a mano en modes.baseline (${EXCEPTION}).`,
      );
    else if (Object.keys(down).length)
      bad(
        file,
        `bajaron los ids de modo de la línea base: ${list(down)} menos. ` +
          "Hay que fijar la nueva marca.",
        `Corre \`${UPDATE}\` y sube el cambio en este mismo PR.`,
      );
  }
  for (const e of entries) {
    if (e.text == null || allowed(conf, e.path)) continue;
    for (const target of importsIn(conf, e.path, e.text))
      bad(
        e.path,
        `importa ${target} desde fuera de su modo.`,
        `Importa del registro (${conf.registry}); solo él, test/ y tools/ ` +
          `entran a ${conf.dir}/<id>/ (${EXCEPTION}).`,
      );
  }
  return out;
}

// --update-baseline: solo baja cada token; quita los que llegan a cero.
export function ratchetModes(rules, entries, changes) {
  const conf = rules.modes;
  if (!conf?.baseline) return;
  const counts = tokenCounts(conf, entries);
  const next = {};
  for (const [file, tokens] of Object.entries(conf.baseline)) {
    for (const [t, b] of Object.entries(tokens)) {
      const a = Math.min(b, counts[file]?.[t] ?? 0);
      if (a < b) changes.push(`${file} (modes "${t}"): ${b} → ${a}`);
      if (a) (next[file] ??= {})[t] = a;
    }
  }
  conf.baseline = next;
}
