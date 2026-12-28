// Regla `tazos/no-magic-numbers` (ADR 0007): la `no-magic-numbers` de ESLint
// con dos exenciones que la de serie no tiene. Cada reporte de la regla de
// serie pasa por `nombrado` y se descarta si el número ya tiene nombre:
//
// 1. Datos con nombre. Un número dentro de un literal de arreglo u objeto que
//    cuelga de una propiedad (`{ power: [0.45, 0.85] }`) o que es el valor de
//    una declaración (`const LIP = [0.5, 0.74, 1]`). La de serie solo exime el
//    valor directo de la propiedad o la declaración, no lo que va dentro de
//    un arreglo, y marcaría justo el patrón que pedimos: la tabla con nombre.
// 2. Ángulos con π. Un entero que multiplica o divide en una cadena de `*` y
//    `/` donde aparece `Math.PI` (`Math.PI / 4`, `(a * Math.PI) / 180`). Una
//    fracción (`1.15 * Math.PI`) sigue contando: eso ya es tuning.
//
// Las opciones son las de la regla de serie (ignore, ignoreArrayIndexes…).
import { builtinRules } from "eslint/use-at-your-own-risk";

const base = builtinRules.get("no-magic-numbers");

const DATOS = new Set(["ArrayExpression", "ObjectExpression"]);
const MULT = new Set(["*", "/"]);

const esPi = (n) =>
  n?.type === "MemberExpression" &&
  !n.computed &&
  n.object.type === "Identifier" &&
  n.object.name === "Math" &&
  n.property.name === "PI";

const esProducto = (n) =>
  n?.type === "BinaryExpression" && MULT.has(n.operator);
// La cadena de `*` y `/` tiene un Math.PI en alguna parte.
const conPi = (n) =>
  esPi(n) || (esProducto(n) && (conPi(n.left) || conPi(n.right)));

// El literal y, si lo hay, el `-` que lo antecede: `-0.86` es un solo número.
const conSigno = (node) =>
  node.parent?.type === "UnaryExpression" &&
  ["-", "+"].includes(node.parent.operator)
    ? node.parent
    : node;

function enTabla(node) {
  let n = conSigno(node);
  let p = n.parent;
  while (p && (DATOS.has(p.type) || (p.type === "Property" && p.value === n))) {
    if (p.type === "Property") return true;
    n = p;
    p = p.parent;
  }
  return p?.type === "VariableDeclarator" && p.init === n;
}

function enAngulo(node) {
  if (!Number.isInteger(node.value)) return false;
  let top = conSigno(node);
  while (esProducto(top.parent)) top = top.parent;
  return top !== conSigno(node) && conPi(top);
}

export const nombrado = (node) => enTabla(node) || enAngulo(node);

export const rule = {
  meta: {
    ...base.meta,
    docs: { description: "ADR 0007: sin números mágicos" },
  },
  create(context) {
    const filtrado = Object.create(context, {
      report: {
        value: (d) => {
          // La de serie reporta el `-` (UnaryExpression) en un negativo.
          const lit = d.node?.argument ?? d.node;
          if (lit?.type === "Literal" && nombrado(lit)) return;
          context.report(d);
        },
      },
    });
    return base.create(filtrado);
  },
};

export default { rules: { "no-magic-numbers": rule } };
