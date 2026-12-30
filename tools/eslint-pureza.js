// Regla `capas/pureza` (ADR 0013): un módulo puro no toma del entorno lo que
// nadie le pasó. Usa los ámbitos de ESLint, no texto: una variable local que
// se llame `document` o `fetch` no cuenta.
//
// Marca, fuera de un valor por defecto:
// 1. Todo global que no sea del lenguaje ni de INOCUOS: `document`, `window`,
//    `localStorage`, `performance`, `setTimeout`… Es una lista de lo que sí
//    se puede: una API nueva del navegador entra marcada.
// 2. El azar y el reloj del lenguaje: `Math.random`, `Date.now()`,
//    `new Date()` sin argumentos y `Date()`. `new Date(t)` es una cuenta.
//
// Un valor por defecto (`rand = Math.random`, `now = Date.now()`) no cuenta:
// el dato se puede pasar, y las pruebas lo pasan.
//
// Opción `base`: { archivo: veces }, lo que ya había (capas.puros.baseline
// de tools/repo-rules.json). Más de eso falla; menos, también, hasta bajarlo.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import globals from "globals";
import { esPuro } from "./check-capas.js";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

// Del entorno, pero iguales con las mismas entradas (console solo informa).
const INOCUOS = [
  ...["console", "structuredClone", "atob", "btoa"],
  ...["TextEncoder", "TextDecoder", "URL", "URLSearchParams"],
];
const LIBRES = new Set([...Object.keys(globals.builtin), ...INOCUOS]);
LIBRES.delete("globalThis");

const propiedad = (m) =>
  m.computed ? m.property.value : (m.property.name ?? null);

function porDefecto(node) {
  for (let n = node; n.parent; n = n.parent)
    if (n.parent.type === "AssignmentPattern" && n.parent.right === n)
      return true;
  return false;
}

// Qué toma del entorno este identificador global, o null.
export function impuro(id) {
  if (!LIBRES.has(id.name)) return id.name;
  const p = id.parent;
  const miembro = p.type === "MemberExpression" && p.object === id;
  if (id.name === "Math")
    return miembro && propiedad(p) === "random" ? "Math.random" : null;
  if (id.name !== "Date") return null;
  if (miembro) return propiedad(p) === "now" ? "Date.now" : null;
  if (p.callee !== id) return null;
  if (p.type === "NewExpression" && p.arguments.length) return null;
  return p.type === "NewExpression" ? "new Date()" : "Date()";
}

export const rule = {
  meta: {
    type: "problem",
    docs: { description: "ADR 0013: módulos puros" },
    schema: [
      {
        type: "object",
        properties: { base: { type: "object" } },
        additionalProperties: false,
      },
    ],
    messages: {
      impuro:
        "«{{que}}» en un módulo puro: recíbelo como argumento (ADR 0013). " +
        "La línea base de este archivo es {{base}} y hay {{hay}}.",
      baja:
        "Este módulo puro bajó de {{base}} a {{hay}} usos del entorno: fija " +
        "la marca en capas.puros.baseline de tools/repo-rules.json " +
        "(ADR 0013; en 0 se quita la entrada).",
    },
  },
  create(context) {
    const file = path
      .relative(context.cwd, context.filename)
      .replaceAll("\\", "/");
    const base = context.options[0]?.base?.[file] ?? 0;
    return {
      "Program:exit"(program) {
        const { globalScope } = context.sourceCode.scopeManager;
        const ids = new Set(
          [
            ...globalScope.through,
            ...globalScope.variables.flatMap((v) => v.references),
          ].map((r) => r.identifier),
        );
        const usos = [...ids]
          .map((node) => ({ node, que: impuro(node) }))
          .filter((u) => u.que && !porDefecto(u.node));
        const hay = usos.length;
        if (hay > base)
          for (const { node, que } of usos)
            context.report({
              node,
              messageId: "impuro",
              data: { que, base, hay },
            });
        else if (hay < base)
          context.report({
            node: program,
            messageId: "baja",
            data: { base, hay },
          });
      },
    };
  },
};

// El bloque de eslint.config.js: aplica la regla a los módulos puros del
// mapa (capas.puros), la misma lista que lee tools/check-capas.js.
export function pureza(url = new URL("./repo-rules.json", import.meta.url)) {
  const { capas } = JSON.parse(fs.readFileSync(url, "utf8"));
  const puros = capas.puros;
  return [
    {
      files: [
        (file) =>
          esPuro(capas, path.relative(RAIZ, file).replaceAll("\\", "/")),
      ],
      plugins: { capas: { rules: { pureza: rule } } },
      rules: { "capas/pureza": ["error", { base: puros.baseline }] },
    },
  ];
}
