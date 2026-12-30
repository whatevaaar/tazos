// El CI repartido (ADR 0011): que nada quede fuera de todas las partes, y que
// repartir no cambie lo que dice el balance.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { gates } from "../tools/balance.js";
import { FILO, GATE, HOY, RUNS } from "../tools/club.js";
import { BLOQUES } from "../tools/balance-bloques.js";
import {
  elige,
  juzga,
  main,
  mide,
  pasa,
  semilla,
} from "../tools/balance-partes.js";
import { GATES, stream } from "../tools/duels.js";
import { elige as eligeE2e, main as e2e } from "../tools/e2e.js";
import { checkCi, jobs, list } from "../tools/check-ci.js";

const lee = (f) =>
    fs
      .readFileSync(new URL("../" + f, import.meta.url), "utf8")
      .replaceAll("\r\n", "\n"),
  PARTES = JSON.parse(lee("tools/ci-partes.json")),
  todos = Object.entries(BLOQUES).flatMap(([id, b]) =>
    b.controles.map((c) => ({ id, ...c })),
  );

test("cada bloque de balance corre en una parte del CI, y solo en una", () => {
  assert.deepEqual(
    Object.values(PARTES.balance).flat().sort(),
    Object.keys(BLOQUES).sort(),
  );
});

test("cada control de duels.js está en un bloque y alguien lo juzga", () => {
  const ids = Object.values(BLOQUES).flatMap((b) => b.duelos ?? []);
  assert.deepEqual([...ids].sort(), Object.keys(GATES).sort());
  for (const [bloque, b] of Object.entries(BLOQUES))
    for (const id of b.duelos ?? []) {
      // Con ese control muy por encima de su límite, su bloque sale en rojo.
      const datos = Object.fromEntries(
        b.duelos.map((d) => [
          d,
          { rate: d === id ? 99 : GATES[d].now, text: "" },
        ]),
      );
      assert.equal(juzga(b, datos).fallos, 1, `${bloque} · ${id}`);
    }
});

test("cada control tiene nombre propio y un solo límite", () => {
  const nombres = todos.map((c) => c.nombre);
  assert.equal(new Set(nombres).size, nombres.length);
  for (const c of todos)
    assert.equal(
      ["min", "max", "sobre", "bajo"].filter((k) => c[k] != null).length,
      1,
      c.nombre,
    );
});

// Controles sin margen: exactos (dan lo mismo con cualquier azar) o que no
// admiten ni un caso.
const EXACTOS = [
  ...BLOQUES.fisica.controles.slice(0, gates.length).map((c) => c.nombre),
  "un golpe limpio voltea siempre, también en mesa dispersa",
  "quien va segundo siempre tira",
  "Canal 99: el premio sale de lo que jugaste",
  "Canal 99: los ocho diseños se alcanzan",
  "al abrir, el martillazo voltea dos a lo más",
];

test("cada control que depende del azar guarda su margen, o dice que está en el filo", () => {
  const Z = 2.33; // cola de 1 % de la normal
  assert.deepEqual(
    todos
      .filter((c) => !c.margen)
      .map((c) => c.nombre)
      .sort(),
    [...EXACTOS].sort(),
  );
  for (const { nombre, margen, filo, min, max, sobre, bajo } of todos) {
    if (!margen) continue;
    const { hoy, error } = margen,
      piso = min ?? sobre,
      lejos = piso != null ? hoy - piso : (max ?? bajo) - hoy;
    // Al revés también: quien ya guarda su margen deja de estar en el filo.
    assert.equal(lejos >= Z * error, !filo, nombre);
  }
});

test("el Club guarda su margen, o dice que está en el filo", () => {
  const Z = 2.33;
  for (const [who, [lo, hi]] of Object.entries(GATE)) {
    const hoy = HOY[who],
      error = Math.sqrt((hoy * (1 - hoy)) / RUNS);
    assert.equal(Math.min(hoy - lo, hi - hoy) >= Z * error, !FILO[who], who);
  }
});

test("cada bloque tiene su propio azar, lejos del de los demás", () => {
  const ids = Object.keys(BLOQUES),
    semillas = ids.flatMap((id) =>
      [0, 1, 2].flatMap((v) =>
        (BLOQUES[id].trozos ?? [0]).map((_, t) => semilla(id, v, t)),
      ),
    );
  assert.equal(new Set(semillas).size, semillas.length);
  // Ningún trabajo de los controles de duels.js empieza donde un bloque.
  for (const g of Object.values(GATES))
    for (let k = 0; k < g.looks[1] / 50; k++)
      assert.ok(!semillas.includes(stream(g.slot * 1000 + k)));
});

// Lo que imprime main() y si deja la corrida en rojo.
async function corre(...argv) {
  const { log, error } = console,
    dicho = [];
  console.log = (l) => dicho.push(l);
  console.error = () => {};
  try {
    await main(argv);
  } finally {
    Object.assign(console, { log, error });
  }
  const rojo = process.exitCode === 1;
  process.exitCode = 0;
  return { dicho, rojo };
}

test("un bloque da lo mismo en su hilo que aquí, después de otro azar", async () => {
  await mide("rocco", 1);
  const { lineas } = juzga(BLOQUES.rocco, await mide("rocco")),
    { dicho, rojo } = await corre("--parte", "rocco");
  assert.deepEqual(dicho, ["— rocco", ...lineas]);
  assert.ok(!rojo);
});

test("balance: un bloque que revienta no tapa a los demás, y la corrida falla", async () => {
  let vez = 0;
  Object.assign(BLOQUES, {
    revienta: {
      juntos: true,
      mide: async () => {
        throw new Error("¡pum!");
      },
      controles: [],
    },
    sano: {
      juntos: true,
      mide: async () => ++vez,
      controles: [{ nombre: "cuenta", cifra: (d) => d, min: 1 }],
    },
  });
  try {
    const { dicho, rojo } = await corre("--parte", "revienta,sano");
    assert.ok(rojo);
    assert.match(dicho[1], /✖ el bloque revienta reventó · Error: ¡pum!/);
    assert.deepEqual(dicho.slice(2, 4), ["— sano", "✔ cuenta"]);
    // Con otras muestras: la media y el error de la cifra (2, 3 y 4).
    const { dicho: cifras } = await corre("--parte", "sano", "--muestras", "3");
    assert.match(cifras[0], /hoy 3\.0000 \| error 1\.0000 .* rojos 0\/3/);
  } finally {
    delete BLOQUES.revienta;
    delete BLOQUES.sano;
  }
});

test("los límites: ≥, ≤, > y <; sin datos no pasa ninguno", () => {
  assert.ok(pasa({ min: 1 }, 1) && !pasa({ min: 1 }, 0.9));
  assert.ok(pasa({ max: 1 }, 1) && !pasa({ max: 1 }, 1.1));
  assert.ok(pasa({ sobre: 1 }, 1.1) && !pasa({ sobre: 1 }, 1));
  assert.ok(pasa({ bajo: 1 }, 0.9) && !pasa({ bajo: 1 }, 1));
  for (const k of ["min", "max", "sobre", "bajo"])
    assert.ok(!pasa({ [k]: 1 }, NaN));
});

test("--parte: una parte, bloques sueltos, o todos sin ella", () => {
  assert.deepEqual(elige([], PARTES.balance), Object.keys(BLOQUES));
  assert.deepEqual(
    elige(["--parte", "mesa"], PARTES.balance),
    PARTES.balance.mesa,
  );
  assert.deepEqual(elige(["--parte", "aire,rocco"], PARTES.balance), [
    "aire",
    "rocco",
  ]);
  assert.throws(() => elige(["--parte", "nada"], PARTES.balance), /«nada»/);
  assert.throws(() => elige(["--parte"], PARTES.balance), /no hay parte/);
});

test("e2e: un script en rojo no tapa a los demás, y la corrida falla", () => {
  const partes = { a: ["uno", "dos"], b: ["tres"] },
    corridos = [],
    corre = (id) => corridos.push(id) && (id === "uno" ? 1 : 0),
    log = () => {};
  assert.equal(e2e([], partes, corre, log), 1);
  assert.deepEqual(corridos, ["uno", "dos", "tres"]);
  assert.equal(e2e(["--parte", "b"], partes, corre, log), 0);
  assert.deepEqual(eligeE2e(["--parte", "dos"], partes), ["dos"]);
  assert.throws(() => eligeE2e(["--parte", "z"], partes), /«z»/);
});

// --- La regla `ci` de check:repo ---------------------------------------------

const CI = {
  adr: "0011",
  workflow: "ci.yml",
  required: "regression",
  parts: "partes.json",
  e2e: "test/e2e/",
};
const YAML = `on: push
jobs:
  unit:
    runs-on: x
  # Los recorridos.
  e2e:
    strategy:
      fail-fast: false
      matrix:
        parte: [a, b]
    steps:
      - if: \${{ !cancelled() }}
        run: x
  regression:
    if: always()
    needs:
      [
        unit,
        e2e,
      ]
    runs-on: x
`;
const revisa = ({
  yaml = YAML,
  partes = { e2e: { a: ["uno"], b: ["dos"] } },
  mas = [],
} = {}) =>
  checkCi({ ci: CI }, [
    { path: "ci.yml", text: yaml },
    { path: "partes.json", text: JSON.stringify({ $comment: [], ...partes }) },
    { path: "test/e2e/uno.js", text: 'import { a } from "./modulo.js";' },
    { path: "test/e2e/dos.js", text: "" },
    { path: "test/e2e/modulo.js", text: "" },
    ...mas,
  ]).map((p) => p.message);
const falla = (caso, dice) => {
  const todo = revisa(caso);
  assert.equal(todo.length, 1, todo.join("\n"));
  assert.match(todo[0], dice);
};

test("regla ci: el workflow del repo se lee y uno sano no da problemas", () => {
  assert.deepEqual(revisa(), []);
  assert.deepEqual(checkCi({}, []), []);
  const reales = jobs(lee(".github/workflows/ci.yml"));
  assert.ok(reales.length > 5);
  assert.deepEqual(
    list(reales.at(-1).text, "needs"),
    reales.slice(0, -1).map((j) => j.id),
  );
});

test("regla ci: `regression` existe, corre siempre y espera a todos", () => {
  falla(
    { yaml: YAML.slice(0, YAML.indexOf("  regression:")) },
    /no hay un trabajo «regression»/,
  );
  falla({ yaml: YAML.replace("    if: always()\n", "") }, /no corre siempre/);
  falla({ yaml: YAML.replace("        unit,\n", "") }, /no espera a: unit/);
  falla(
    { yaml: YAML.replace("  regression:\n", "  regression:\n    name: Fin\n") },
    /se llamaría distinto/,
  );
  assert.equal(revisa({ yaml: "on: push\n" }).length, 3);
});

test("regla ci: nada tapa un fallo", () => {
  falla(
    { yaml: YAML.replace("  unit:\n", "  unit:\n    if: github.actor\n") },
    /puede omitirse/,
  );
  falla(
    {
      yaml: YAML.replace("  unit:\n", "  unit:\n    continue-on-error: true\n"),
    },
    /tapa el fallo/,
  );
  falla({ yaml: YAML.replace("      fail-fast: false\n", "") }, /primer fallo/);
});

test("regla ci: la matriz y las partes dicen lo mismo", () => {
  falla(
    { yaml: YAML.replace("[a, b]", "[a]") },
    /la parte «b» de e2e no corre/,
  );
  falla({ yaml: YAML.replace("[a, b]", "[a, b, c]") }, /pide «c»/);
});

test("regla ci: un script nuevo sin parte, repetido o borrado sale en rojo", () => {
  falla(
    { mas: [{ path: "test/e2e/nuevo.js", text: "" }] },
    /ningún trabajo del CI lo corre/,
  );
  falla({ partes: { e2e: { a: ["uno", "dos"], b: ["dos"] } } }, /en 2 partes/);
  falla(
    { partes: { e2e: { a: ["uno", "ido"], b: ["dos"] } } },
    /«ido» no existe/,
  );
  assert.match(
    checkCi({ ci: CI }, [{ path: "ci.yml", text: YAML }])[0].message,
    /no está versionado/,
  );
});
