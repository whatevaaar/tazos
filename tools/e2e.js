// Los recorridos en navegador (test/e2e), uno tras otro: `npm run test:e2e`.
//
//   npm run test:e2e                          todos
//   npm run test:e2e -- --parte a             una parte del CI (ci-partes.json)
//   npm run test:e2e -- --parte audio,pausa   o scripts por su nombre
//
// Uno en rojo no tapa a los demás: corren todos y al final dice cuáles
// fallaron (ADR 0011). Cada uno abre el build: antes, `npm run build`.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const PARTES = new URL("./ci-partes.json", import.meta.url),
  RAIZ = fileURLToPath(new URL("..", import.meta.url)),
  MS = 1000;

export function elige(argv, partes) {
  const todos = Object.values(partes).flat(),
    i = argv.indexOf("--parte");
  if (i < 0) return todos;
  const pedido = argv[i + 1] ?? "",
    ids = partes[pedido] ?? pedido.split(",");
  for (const id of ids)
    if (!todos.includes(id))
      throw new Error(
        `e2e: no hay parte ni script «${id}». Partes: ${Object.keys(partes).join(", ")}. Scripts: ${todos.join(", ")}.`,
      );
  return ids;
}

const node = (script) =>
  spawnSync(process.execPath, [`test/e2e/${script}.js`], {
    cwd: RAIZ,
    stdio: "inherit",
  }).status;

// Corre cada script → 0 si todos pasan. corre(script) → su código de salida.
export function main(argv, partes, corre = node, log = console.log) {
  const filas = elige(argv, partes).map((id) => {
    log(`\n— ${id}`);
    const desde = Date.now(),
      ok = corre(id) === 0;
    return { id, ok, s: ((Date.now() - desde) / MS).toFixed(0) };
  });
  log("");
  for (const { id, ok, s } of filas) log(`${ok ? "✔" : "✖"} ${id} (${s} s)`);
  return filas.every((f) => f.ok) ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  process.exitCode = main(
    process.argv.slice(2),
    JSON.parse(fs.readFileSync(PARTES, "utf8")).e2e,
  );
