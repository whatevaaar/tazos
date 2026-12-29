// Regla `ci` (ADR 0011). La usa tools/check-repo.js.
//
// 1. Un trabajo se llama `ci.required` (el check que exige la protección de
//    main), corre siempre y espera a todos los demás: ninguno puede fallar,
//    cancelarse u omitirse sin que ese check salga en rojo.
// 2. Nada tapa un fallo: ni `continue-on-error`, ni un `if` de trabajo que
//    lo omita, ni una matriz que se corte al primer rojo.
// 3. Las partes de cada matriz son las de `ci.parts` (tools/ci-partes.json).
// 4. Cada script de test/e2e está en una parte, y solo en una. Un módulo que
//    otro script importa no es un script: no se asigna.
//
// Que cada bloque de balance tenga su parte lo revisa test/ci-partes.test.js
// (hay que cargar la física). Lee el YAML por líneas, sin dependencias: el
// workflow lleva dos espacios por nivel, como lo deja Prettier.

const EXCEPTION = "ADR 0011, «Cómo pedir una excepción»";

// → [{ id, text }], un trabajo por clave de `jobs:`.
export function jobs(yaml) {
  const at = yaml.search(/^jobs:\s*$/m);
  if (at < 0) return [];
  const out = [];
  for (const line of yaml.slice(at).split("\n").slice(1)) {
    const id = /^ {2}([\w-]+):\s*$/.exec(line)?.[1];
    if (id) out.push({ id, text: "" });
    else if (out.length && !/^\s*#/.test(line)) out.at(-1).text += line + "\n";
  }
  return out;
}
// `clave: [a, b]`, en una línea o en varias, o `clave: a`.
export function list(text, key) {
  const many = new RegExp(`^ +${key}:\\s*\\[([^\\]]*)\\]`, "m").exec(text),
    one = new RegExp(`^ +${key}: *([\\w-]+) *$`, "m").exec(text);
  return (many?.[1] ?? one?.[1] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const missing = (all, some) => all.filter((x) => !some.includes(x));

function checkJobs(conf, all, bad) {
  const last = all.find((j) => j.id === conf.required);
  if (!last) {
    bad(
      conf.workflow,
      `no hay un trabajo «${conf.required}».`,
      "Es el check que exige la protección de main: sin él ningún PR se " +
        "puede integrar. No lo renombres.",
    );
    return;
  }
  if (/^ {4}name:/m.test(last.text))
    bad(
      conf.workflow,
      `«${conf.required}» lleva \`name\`: el check se llamaría distinto.`,
      "Quita `name` de ese trabajo.",
    );
  if (!/^ {4}if: (\$\{\{ )?always\(\)( \}\})?$/m.test(last.text))
    bad(
      conf.workflow,
      `«${conf.required}» no corre siempre.`,
      "Lleva `if: always()`: omitido, GitHub lo cuenta como aprobado.",
    );
  const lost = missing(
    all.map((j) => j.id).filter((id) => id !== conf.required),
    list(last.text, "needs"),
  );
  if (lost.length)
    bad(
      conf.workflow,
      `«${conf.required}» no espera a: ${lost.join(", ")}.`,
      "Agrégalos a su `needs`: si fallan, el PR saldría verde.",
    );
}

function checkHiding(conf, all, bad) {
  for (const { id, text } of all) {
    if (/continue-on-error/.test(text))
      bad(
        conf.workflow,
        `«${id}» usa continue-on-error: tapa el fallo.`,
        `Arregla la causa (${EXCEPTION}).`,
      );
    if (id !== conf.required && /^ {4}if:/m.test(text))
      bad(
        conf.workflow,
        `«${id}» lleva un \`if\` de trabajo: puede omitirse.`,
        "PR y main corren los mismos controles. Si un paso no aplica " +
          `(un fork sin secretos), el \`if\` va en el paso (${EXCEPTION}).`,
      );
    if (/^ +matrix:/m.test(text) && !/^ +fail-fast: false$/m.test(text))
      bad(
        conf.workflow,
        `la matriz de «${id}» se corta al primer fallo.`,
        "Lleva `fail-fast: false`: un fallo no tapa a los demás.",
      );
  }
}

function checkParts(conf, all, parts, bad) {
  for (const [id, byPart] of Object.entries(parts)) {
    const mine = Object.keys(byPart),
      ran = list(all.find((j) => j.id === id)?.text ?? "", "parte");
    for (const p of missing(mine, ran))
      bad(
        conf.workflow,
        `la parte «${p}» de ${id} no corre: falta en su matriz.`,
        `Agrégala a \`parte\` en el trabajo «${id}».`,
      );
    for (const p of missing(ran, mine))
      bad(
        conf.workflow,
        `la matriz de ${id} pide «${p}», que no está en ${conf.parts}.`,
        "Quítala de la matriz o escribe la parte.",
      );
  }
}

function checkScripts(conf, scripts, entries, bad) {
  const dir = conf.e2e,
    files = entries.filter((e) => e.path.startsWith(dir)),
    used = new Set(
      files.flatMap((e) =>
        [...(e.text ?? "").matchAll(/from "\.\/([\w-]+\.js)"/g)].map(
          (m) => dir + m[1],
        ),
      ),
    ),
    times = (id) => scripts.filter((s) => s === id).length,
    name = (e) => e.path.slice(dir.length).replace(/\.js$/, "");
  for (const e of files) {
    const n = times(name(e));
    if (!n && !used.has(e.path))
      bad(
        e.path,
        "ningún trabajo del CI lo corre.",
        `Asígnalo a una parte de «e2e» en ${conf.parts}, a la más corta. Si ` +
          "es un módulo, impórtalo de un script.",
      );
    if (n > 1)
      bad(e.path, `está en ${n} partes.`, `Déjalo en una (${conf.parts}).`);
  }
  for (const id of missing(scripts, files.map(name)))
    bad(conf.parts, `«${id}» no existe en ${dir}.`, "Quítalo de su parte.");
}

export function checkCi(rules, entries) {
  const conf = rules.ci;
  if (!conf) return [];
  const out = [],
    bad = (file, message, fix) =>
      out.push({ rule: "ci", adr: conf.adr, file, message, fix }),
    text = (file) => entries.find((e) => e.path === file)?.text;
  const yaml = text(conf.workflow);
  let parts;
  try {
    parts = JSON.parse(text(conf.parts));
  } catch {
    // Sin versionar, o no es JSON.
  }
  if (yaml == null || !parts) {
    bad(
      yaml == null ? conf.workflow : conf.parts,
      "no está versionado o no se puede leer.",
      "Restáuralo de main.",
    );
    return out;
  }
  const { $comment, ...matrices } = parts,
    all = jobs(yaml);
  checkJobs(conf, all, bad);
  checkHiding(conf, all, bad);
  checkParts(conf, all, matrices, bad);
  checkScripts(conf, Object.values(matrices.e2e ?? {}).flat(), entries, bad);
  return out;
}
