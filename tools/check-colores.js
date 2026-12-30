// Regla `colores` (ADR 0014). La usa tools/check-repo.js.
//
// 1. Un color literal (#hex, rgb(), hsl()… o `white` en una declaración) solo
//    vive en una definición con nombre: `--pancho-rojo: #e0262b;` en CSS;
//    `const TINTA = "#16130f"` o `{ tinta: "#16130f" }` en JS. Un degradado
//    con nombre no nombra sus colores: esos cuentan.
// 2. Los que ya estaban sueltos quedan en colores.baseline, por archivo, con
//    el ratchet de size.baseline (ADR 0003): un archivo nuevo empieza en cero.
// 3. Un nombre de colores.compartidos (src/ui/colores.css) no se define en
//    otro archivo: pisarlo cambiaría de color a quien esté debajo.
// 4. El CSS nuevo va en un .css: las hojas en cadenas de JS que ya había están
//    en colores.cadenas, y la lista solo se achica.
//
// El canvas 2D cuenta, porque sus colores son cadenas. WebGL no: 0xRRGGBB es
// un número y lo cuenta el ADR 0007. Tampoco cuentan #0000 (no pinta) ni los
// colores de un `mask` (ahí solo importa el alfa).
import { lexJs } from "./check-modes.js";

const HEX = "#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\\w-])";
const FUNCION =
  "(?<![\\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\([^()]*\\)";
const PALABRA =
  "(?<![\\w#.-])(?:white|black|red|green|blue|yellow|orange|pink|purple|gold|" +
  "silver|gray|grey|brown|cyan|magenta|navy|teal|crimson|tomato|ivory|beige)" +
  "(?![\\w(-])";
const COLOR = new RegExp(`${HEX}|${FUNCION}`, "gi");
const COLOR_CSS = new RegExp(`${HEX}|${FUNCION}|${PALABRA}`, "gi");
// Dónde puede ir un color por su nombre en inglés (`gold` o `red` también son
// palabras de una clase o de un texto).
const PINTA =
  /^\s*(?:--[\w-]+|[\w-]*(?:color|background|border|shadow|fill|stroke|outline|decoration|image|filter)[\w-]*)\s*:/;
const MASCARA = /^\s*(?:-webkit-)?mask(?:-image)?\s*:/;

const invisible = (c) => /^#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)$/i.test(c);
const sinComentarios = (s) =>
  s.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, (c) => c.replace(/\S/g, " "));

// Los colores de un texto CSS (o de HTML con CSS dentro).
function enCss(text) {
  const src = sinComentarios(text);
  const out = [];
  for (const m of src.matchAll(COLOR_CSS)) {
    if (invisible(m[0])) continue;
    let inicio = m.index;
    while (inicio && !"{};".includes(src[inicio - 1])) inicio--;
    const cabeza = src.slice(inicio, m.index);
    const cola = /^[^{};]*/.exec(src.slice(m.index + m[0].length))[0];
    // `#abc {` es un selector, no un color.
    if (src[m.index + m[0].length + cola.length] === "{") continue;
    if (MASCARA.test(cabeza)) continue;
    if (/^[a-z]+$/i.test(m[0]) && !PINTA.test(cabeza)) continue;
    const def = cola.trim() ? null : /^\s*--([\w-]+)\s*:\s*$/.exec(cabeza);
    out.push({ color: m[0].toLowerCase(), nombre: def?.[1] ?? null });
  }
  return out;
}

// `{ color: "#fff" }` dice dónde va el color y no qué es: cuenta como suelto,
// igual que `ctx.fillStyle = "#fff"`.
const GENERICA = /^(?:(?:bg|stop)?color|fill|stroke|background|border)\w*$/i;

// Cuánto código antes del literal se mira para hallar su nombre.
const CERCA = 100;

// En JS cada literal se lee aparte: uno que es un color entero puede tener
// nombre; en uno más largo (CSS o SVG en cadena) se buscan como en un .css.
function enJs(text) {
  const { code, literals } = lexJs(text);
  const out = [];
  literals.forEach((l, i) => {
    const hits = l.text.includes(":")
      ? enCss(l.text)
      : [...l.text.matchAll(COLOR)]
          .filter(([c]) => !invisible(c))
          .map(([c]) => ({ color: c.toLowerCase(), nombre: null }));
    if (l.whole && l.text.trim().toLowerCase() === hits[0]?.color) {
      const at = code.indexOf(`"#${i}"`);
      const antes = code.slice(Math.max(0, at - CERCA), at);
      const m =
        /(?:\bconst\s+([\w$]+)\s*=|,\s*([A-Z][\w$]*)\s*=|([\w$]+)\s*:)\s*$/.exec(
          antes,
        );
      const nombre = m?.slice(1).find(Boolean);
      if (nombre && !GENERICA.test(nombre)) hits[0].nombre = nombre;
    }
    out.push(...hits);
  });
  return out;
}

// [{ color, nombre }] de un archivo; nombre es null si el color está suelto.
export const coloresEn = (file, text) =>
  /\.(?:js|mjs|cjs)$/.test(file) ? enJs(text) : enCss(text);

const toca = (conf, e) => e.text != null && new RegExp(conf.files).test(e.path);

// { archivo: sueltos } de los archivos que tienen alguno.
export function sueltos(conf, entries) {
  const out = {};
  for (const e of entries) {
    if (!toca(conf, e)) continue;
    const n = coloresEn(e.path, e.text).filter((c) => !c.nombre).length;
    if (n) out[e.path] = n;
  }
  return out;
}

const UPDATE = "npm run check:repo -- --update-baseline";
const EXCEPTION = "ADR 0014, «Cómo pedir una excepción»";
const nombres = (css) =>
  [...sinComentarios(css).matchAll(/(?:^|[{;])\s*(--[\w-]+)\s*:/g)].map(
    ([, n]) => n,
  );

export function checkColores(rules, entries) {
  const conf = rules.colores;
  if (!conf) return [];
  const out = [];
  const bad = (file, message, fix) =>
    out.push({ rule: "colores", adr: conf.adr, file, message, fix });

  const ahora = sueltos(conf, entries);
  const base = conf.baseline ?? {};
  for (const file of new Set([...Object.keys(ahora), ...Object.keys(base)])) {
    const n = ahora[file] ?? 0;
    const b = base[file] ?? 0;
    if (n > b)
      bad(
        file,
        `${n} colores sueltos; la línea base dice ${b} (+${n - b}).`,
        `Usa un nombre de ${conf.compartidos}, del colores.css del modo o ` +
          "defínelo con nombre arriba de su hoja (`--pancho-rojo: #e0262b`; " +
          'en JS, `const TINTA = "#16130f"`). Si es imprescindible, sube el ' +
          `valor a mano en colores.baseline (${EXCEPTION}).`,
      );
    else if (n < b)
      bad(
        file,
        `${n} colores sueltos; la línea base dice ${b} (−${b - n}). Bajó: hay ` +
          "que fijar la nueva marca.",
        `Corre \`${UPDATE}\` y sube el cambio. Si moviste el archivo, ` +
          "renombra su clave a mano con el mismo valor.",
      );
  }

  const casa = entries.find((e) => e.path === conf.compartidos);
  if (!casa)
    bad(
      conf.compartidos,
      "no está versionado.",
      "Ahí se definen los colores compartidos.",
    );
  const propios = new Set(nombres(casa?.text ?? ""));
  for (const e of entries) {
    if (e === casa || !toca(conf, e)) continue;
    const textos = /\.(?:js|mjs|cjs)$/.test(e.path)
      ? lexJs(e.text).literals.map((l) => l.text)
      : [e.text];
    const pisa = new Set(textos.flatMap(nombres).filter((n) => propios.has(n)));
    if (pisa.size)
      bad(
        e.path,
        `vuelve a definir ${[...pisa].join(", ")}, de ${conf.compartidos}.`,
        "Ponle un nombre local con el prefijo de su componente.",
      );
  }

  const files = new Set(entries.map((e) => e.path));
  const cadenas = new Set(conf.cadenas?.lista);
  for (const f of files)
    if (new RegExp(conf.cadenas?.match ?? "$^").test(f) && !cadenas.has(f))
      bad(
        f,
        "hoja de estilo nueva en una cadena de JS.",
        "Escríbela en un .css e impórtala desde el estilos.css de src/ui/ o " +
          `del modo (${EXCEPTION}).`,
      );
  for (const f of cadenas)
    if (!files.has(f))
      bad(
        f,
        "ya no existe, pero sigue en colores.cadenas.",
        `Corre \`${UPDATE}\` y sube el cambio.`,
      );
  return out;
}

// --update-baseline: solo baja, como size.baseline.
export function ratchetColores(rules, entries, changes) {
  const conf = rules.colores;
  if (!conf) return;
  const ahora = sueltos(conf, entries);
  for (const [file, b] of Object.entries(conf.baseline ?? {})) {
    const n = Math.min(b, ahora[file] ?? 0);
    if (n < b) changes.push(`${file} (colores): ${b} → ${n}`);
    if (n) conf.baseline[file] = n;
    else delete conf.baseline[file];
  }
  if (!conf.cadenas?.lista) return;
  const files = new Set(entries.map((e) => e.path));
  conf.cadenas.lista = conf.cadenas.lista.filter((f) => {
    if (files.has(f)) return true;
    changes.push(`${f}: sale de colores.cadenas`);
    return false;
  });
}
