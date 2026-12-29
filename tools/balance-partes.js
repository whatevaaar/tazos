// Corre los bloques de balance-bloques.js, todos o por partes (ADR 0011).
//
//   npm run balance                        todos los bloques
//   npm run balance -- --parte racha       una parte del CI (ci-partes.json)
//   npm run balance -- --parte aire,rocco  o bloques por su nombre
//   npm run balance -- --parte aire --muestras 12
//       repite cada bloque con otro azar: la media y el error de cada cifra,
//       para declarar el `margen` de un control
//
// La salida es determinista (los tiempos van por stderr). Un control en rojo,
// o un bloque que revienta, no tapa a los demás.
import fs from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { reseed } from "./balance.js";
import { BLOQUES } from "./balance-bloques.js";
import { stream } from "./duels.js";

const PARTES = new URL("./ci-partes.json", import.meta.url),
  // Dónde empieza el azar de cada bloque: tramos de duels.js que ningún
  // control de ahí usa. salto: entre bloques. vuelta: entre muestras.
  AZAR = { primero: 7000, salto: 10, vuelta: 100 },
  MS = 1000,
  // Decimales de cada cifra en --muestras.
  CIFRAS = 4;

export function semilla(id, vuelta = 0) {
  const { azar } = BLOQUES[id];
  if (azar && !vuelta) return azar;
  const i = Object.keys(BLOQUES).indexOf(id);
  return stream(AZAR.primero + AZAR.salto * i + AZAR.vuelta * vuelta);
}
export async function mide(id, vuelta = 0) {
  reseed(semilla(id, vuelta));
  return BLOQUES[id].mide(vuelta);
}

export function pasa({ min, max, sobre, bajo }, v) {
  // NaN (nadie jugó) no pasa ninguno.
  if (min != null) return v >= min;
  if (max != null) return v <= max;
  if (sobre != null) return v > sobre;
  return v < bajo;
}
// Lo que dice un bloque: una línea por control y cuántos fallaron.
export function juzga({ controles, notas }, datos) {
  let fallos = 0;
  const lineas = controles.map((c) => {
    const ok = pasa(c, c.cifra(datos));
    if (!ok) fallos++;
    const detalle = c.detalle ? " · " + c.detalle(datos) : "";
    return `${ok ? "✔" : "✖"} ${c.nombre}${detalle}`;
  });
  return { fallos, lineas: lineas.concat(notas?.(datos) ?? []) };
}

// Un bloque de un hilo se mide en el suyo, para que corran a la vez.
if (!isMainThread && workerData?.bloque)
  parentPort.postMessage(await mide(workerData.bloque, workerData.vuelta));
const enHilo = (bloque, vuelta) =>
  new Promise((ok, ko) => {
    new Worker(fileURLToPath(import.meta.url), {
      workerData: { bloque, vuelta },
    })
      .once("message", ok)
      .once("error", ko);
  });

// Mide los bloques (y sus vueltas) y entrega cada uno al terminar, en orden.
// Los `juntos` reparten sus partidas en todos los núcleos: van de uno en uno.
// Los demás, a la vez, un hilo por núcleo.
async function corre(tareas, entrega) {
  const reloj = Date.now(),
    fila = (lista, hilos, haz) => {
      let sigue = 0;
      const hechas = lista.map(() => Promise.withResolvers());
      for (let h = 0; h < Math.min(hilos, lista.length); h++)
        (async () => {
          while (sigue < lista.length) {
            const i = sigue++;
            await haz(lista[i]).then(hechas[i].resolve, hechas[i].reject);
          }
        })();
      return hechas.map((p, i) => [lista[i], p.promise]);
    },
    es = (juntos) => tareas.filter((t) => !!BLOQUES[t.id].juntos === juntos),
    promesas = new Map([
      ...fila(es(false), availableParallelism(), (t) => enHilo(t.id, t.vuelta)),
      ...fila(es(true), 1, (t) => mide(t.id, t.vuelta)),
    ]);
  for (const p of promesas.values()) p.catch(() => {});
  for (const t of tareas) {
    const [r] = await Promise.allSettled([promesas.get(t)]);
    await entrega(t, r, ((Date.now() - reloj) / MS).toFixed(0));
  }
}

// --parte: una parte del CI, o nombres de bloques separados por comas.
export function elige(argv, partes) {
  const i = argv.indexOf("--parte");
  if (i < 0) return Object.keys(BLOQUES);
  const pedido = argv[i + 1] ?? "",
    ids = partes[pedido] ?? pedido.split(",");
  for (const id of ids)
    if (!Object.hasOwn(BLOQUES, id))
      throw new Error(
        `balance: no hay parte ni bloque «${id}». Partes: ${Object.keys(partes).join(", ")}. Bloques: ${Object.keys(BLOQUES).join(", ")}.`,
      );
  return ids;
}

async function muestras(ids, n) {
  const visto = new Map(ids.map((id) => [id, []])),
    tareas = ids.flatMap((id) =>
      Array.from({ length: n }, (_, vuelta) => ({ id, vuelta })),
    );
  await corre(tareas, ({ id }, r) => {
    if (r.reason) throw r.reason;
    visto.get(id).push(r.value);
  });
  for (const id of ids)
    for (const c of BLOQUES[id].controles) {
      const xs = visto.get(id).map(c.cifra),
        hoy = xs.reduce((a, b) => a + b, 0) / n,
        error = Math.sqrt(
          xs.reduce((a, x) => a + (x - hoy) ** 2, 0) / Math.max(1, n - 1),
        ),
        limite = c.min ?? c.max ?? c.sobre ?? c.bajo,
        rojos = xs.filter((x) => !pasa(c, x)).length;
      console.log(
        `${id} | ${c.nombre} | límite ${limite} | hoy ${hoy.toFixed(CIFRAS)} | error ${error.toFixed(CIFRAS)} | margen ${(Math.abs(hoy - limite) / error).toFixed(1)} errores | rojos ${rojos}/${n}`,
      );
    }
}

export async function main(argv) {
  const ids = elige(argv, JSON.parse(fs.readFileSync(PARTES, "utf8")).balance),
    i = argv.indexOf("--muestras");
  if (i >= 0) return muestras(ids, Number(argv[i + 1]));
  let fallos = 0;
  await corre(
    ids.map((id) => ({ id, vuelta: 0 })),
    ({ id }, r, segundos) => {
      console.log(`— ${id}`);
      if (r.reason) {
        fallos++;
        console.log(`✖ el bloque ${id} reventó · ${r.reason?.stack}`);
        return;
      }
      const dicho = juzga(BLOQUES[id], r.value);
      fallos += dicho.fallos;
      for (const l of dicho.lineas) console.log(l);
      console.error(`  (${segundos} s)`);
    },
  );
  if (fallos) console.log(`\nbalance: ${fallos} control(es) en rojo.`);
  process.exitCode = fallos ? 1 : 0;
}
