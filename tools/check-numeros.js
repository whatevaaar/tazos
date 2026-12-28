// Regla `numeros` (ADR 0007). La usa tools/check-repo.js.
//
// Los números mágicos los cuenta ESLint (`tazos/no-magic-numbers`, en
// tools/eslint-numeros.js) y los que ya había quedan congelados por archivo
// en eslint-suppressions.json, el ratchet nativo de ESLint: si un archivo
// suma uno, `npm run lint` falla; si resta, también falla hasta podar con
// `npm run lint:prune`. Aquí solo se cuida el archivo de supresiones:
//
// 1. Está versionado y es JSON válido.
// 2. Solo congela `numeros.rule`: ningún otro error de lint se esconde ahí.
// 3. Cada clave es un archivo versionado (un archivo movido no hereda la
//    cuenta en silencio; uno borrado sale con lint:prune).
// 4. Cada cuenta es un entero positivo.

const PRUNE = "npm run lint:prune";
const EXCEPTION = "ADR 0007, «Cómo pedir una excepción»";

export function checkNumeros(rules, entries) {
  const conf = rules.numeros;
  if (!conf) return [];
  const out = [];
  const bad = (file, message, fix) =>
    out.push({ rule: "numeros", adr: conf.adr, file, message, fix });
  const file = conf.suppressions;
  const entry = entries.find((e) => e.path === file);
  if (!entry) {
    bad(
      file,
      "no está versionado.",
      "Es la línea base de números mágicos: genérala con " +
        `\`npx eslint . --suppress-rule ${conf.rule}\` y súbela.`,
    );
    return out;
  }
  let data;
  try {
    data = JSON.parse(entry.text ?? "");
  } catch (e) {
    bad(file, `no es JSON válido (${e.message}).`, "Restáuralo de main.");
    return out;
  }
  const files = new Set(entries.map((e) => e.path));
  for (const [path, byRule] of Object.entries(data ?? {})) {
    if (!files.has(path))
      bad(
        path,
        "está en la línea base de números mágicos, pero ya no existe.",
        `Corre \`${PRUNE}\`. Si lo moviste, renombra la clave a mano en ` +
          `${file} con la misma cuenta.`,
      );
    for (const [rule, value] of Object.entries(byRule ?? {})) {
      if (rule !== conf.rule)
        bad(
          path,
          `${file} congela «${rule}»; solo puede congelar «${conf.rule}».`,
          "Arregla esos errores de lint y quita la entrada: el ratchet es " +
            `solo para números mágicos (${EXCEPTION}).`,
        );
      else if (!Number.isInteger(value?.count) || value.count < 1)
        bad(
          path,
          `cuenta inválida en ${file}: ${JSON.stringify(value)}.`,
          `Corre \`${PRUNE}\`.`,
        );
    }
  }
  return out;
}
