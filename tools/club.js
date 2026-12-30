import { cobrar, VERSION_VIDAS } from "../src/modes/club/vidas.js";
// El Club del Último Tazo en la física real (C1, ADR 0005): intentos
// completos, prueba por prueba, con la regla de cada examinador, sobre el
// mismo motor que juega game.js (src/match/engine.js) y el run del Club
// (src/modes/club/run.js): la apuesta total, cero termina y el premio.
//
// Lo modelado es la mano del aspirante: las de tools/campaign.js (novato,
// aprendiz, experto), apuntando a la pila contraria. El aprendiz cobra
// el bote de Fortuna, los demás arriesgan. Al aprobar se elige el tazo más
// raro de su saldo.
//
// `npm run club` corre el gate: la aprobación del Club completo por perfil
// tiene que caer en GATE, y cada prueba tiene que ser superable. Imprime la
// tabla por prueba. `--runs N` cambia la muestra (por perfil).
import { ready } from "../src/match/physics.js";
import { open } from "../src/match/engine.js";
import { stroke } from "../src/match/stroke.js";
import { play as setup } from "../src/modes/index.js";
import club from "../src/modes/club/index.js";
import { hands, PROFILES } from "./campaign.js";
import { seeded as rng } from "../src/rng.js";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

await ready;

const { run } = club,
  ORDER = club.config.ORDER;
// La muestra del gate (intentos por perfil): con las mismas semillas da
// siempre lo mismo. Con 100, el azar movía la cifra casi 5 puntos.
export const RUNS = 400;
// La aprobación del Club completo que pide el PO, por perfil.
export const GATE = {
  novato: [0.05, 0.15],
  aprendiz: [0.3, 0.5],
  experto: [0.75, 0.9],
};
// Lo que aprueba hoy cada perfil (400 intentos) y, si su margen no llega a
// 2.33 errores con RUNS, por qué (ADR 0011).
export const HOY = { novato: 0.13, aprendiz: 0.35, experto: 0.83 };
export const FILO = {
  novato: "aprueba 13 % y el techo es 15 %: guarda 1.2 errores",
  aprendiz: "aprueba 35 % y el piso es 30 %: guarda 2.1 errores",
};

const mix = ([a, b], r) => a + (b - a) * r();
const top = (pts) => pts.reduce((a, b) => (b.y > a.y ? b : a));
// Lo más raro primero: metálico, jumbo, holográfico, plástico.
const worth = (d) => (d.k === 2 ? 3 : d.k === 1 ? 2 : d.holo ? 1 : 0);

// Una prueba, jugada hasta su fin en el motor. r: el azar del aspirante y
// del examinador. Devuelve lo que pasó en la mesa.
export function trial(m, who, r) {
  const hand = hands[who],
    stats = { shots: [0, 0], flips: [0, 0], table: m.table.length, ev: {} },
    e = open(m, {
      ...setup(m),
      on(type) {
        if (type in stats.ev) stats.ev[type]++;
        else if (["funda", "volado", "quiebre"].includes(type))
          stats.ev[type] = 1;
      },
    });
  for (let guard = 0; guard < 400; guard++) {
    e.ready();
    let intent;
    if (m.turn === 1) intent = e.cpu({ rand: r });
    else if (who === "sinAciertos") intent = { x: 3, z: 3, p: 0.1, tilt: 0 };
    else {
      const t =
          m.examen?.vacio || m.examen?.vidas
            ? top(e.pieces().filter((_, i) => m.table[i].owner))
            : top(e.pieces()),
        [x, z] = hand.aim(t, r);
      intent = { x, z, p: mix(hand.power, r), tilt: mix(hand.tilt, r) };
      // El agarre dice la técnica, como en el juego.
      intent.stroke = stroke(intent.tilt);
    }
    const res = e.run(e.throw(intent, m.turn === 0 ? r : null));
    // Cada pieza del mundo tiene su tazo, también al cerrar la prueba (el
    // render lee m.table[i] por cada pieza; ADR 0005, enmienda C4).
    if (e.world.pieces.length !== m.table.length)
      throw new Error("la mesa y su mundo no cuadran: " + m.enc);
    if (res.next === "go" && m.examen?.bote && who === "aprendiz") cobrar(m);
    stats.shots[res.who]++;
    stats.flips[res.who] += res.n;
    if (res.next === "end") break;
    if (res.next === "refill") e.refill();
  }
  stats.winner = e.result().winner;
  e.close();
  return stats;
}

// Un intento entero. s: la cuenta (su álbum no debe cambiar salvo el
// premio). Devuelve el resultado y una fila por prueba.
export function attempt(who, seed, s = { bag: [], next: 1 }) {
  const r = rng(seed ^ 0xc1b),
    rows = [];
  run.begin(s, { seed });
  for (;;) {
    const m = run.match(s),
      st = trial(m, who, r),
      out = run.commit(s),
      row = s.progress.club.run?.log.at(-1) ?? s.progress.club.last;
    rows.push({
      ...st,
      passed: out !== "fail",
      enc: m.enc,
      start: row.start,
      end: row.end ?? 0,
    });
    if (out === "next") continue;
    if (out === "complete") {
      const pool = s.progress.club.run.pool,
        best = pool.reduce((a, d, i) => (worth(d) > worth(pool[a]) ? i : a), 0);
      run.choose(s, best);
    }
    return { passed: out === "complete", rows, saldo: rows.at(-1).end };
  }
}

export function job(j) {
  const out = [];
  for (let k = 0; k < j.n; k++) {
    const seed = (j.seed * 7919 + k) | 0,
      s = { bag: [], next: 1 };
    run.begin(s, { seed, revision: VERSION_VIDAS });
    const a = attempt(j.who, seed, s);
    out.push(a);
  }
  return out;
}

if (!isMainThread && workerData?.club)
  parentPort.on("message", (j) => parentPort.postMessage(job(j)));

// Corre los trabajos en hilos; resultados en el orden de los trabajos.
export async function pool(
  jobs,
  size = Math.max(1, availableParallelism() - 1),
) {
  const out = new Array(jobs.length);
  let next = 0;
  const file = fileURLToPath(import.meta.url);
  await Promise.all(
    Array.from({ length: Math.min(size, jobs.length) }, async () => {
      const w = new Worker(file, { workerData: { club: true } });
      let done, fail;
      w.on("message", (v) => done(v));
      w.on("error", (e) => fail(e));
      for (;;) {
        const i = next++;
        if (i >= jobs.length) break;
        out[i] = await new Promise((ok, ko) => {
          done = ok;
          fail = ko;
          w.postMessage(jobs[i]);
        });
      }
      await w.terminate();
    }),
  );
  return out;
}

const pct = (v) => (100 * v).toFixed(0) + "%";
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

// La muestra: `runs` intentos por perfil, en trabajos de `each`.
export async function sample(runs = 300, each = 2) {
  const jobs = PROFILES.flatMap((who) =>
      Array.from({ length: Math.ceil(runs / each) }, (_, k) => ({
        who,
        seed: 1 + k,
        n: each,
      })),
    ),
    res = await pool(jobs),
    out = {};
  for (const who of PROFILES)
    out[who] = res.filter((_, i) => jobs[i].who === who).flat();
  return out;
}

// Lo que dice la muestra, por perfil y por prueba.
export function summary(all) {
  const out = {};
  for (const [who, list] of Object.entries(all)) {
    const by = ORDER.map((enc, i) => {
      const here = list.filter((a) => a.rows.length > i),
        rows = here.map((a) => a.rows[i]),
        ok = rows.filter((r) => r.passed);
      return {
        enc,
        reached: here.length,
        passed: ok.length / Math.max(1, rows.length),
        start: mean(rows.map((r) => r.start)),
        end: mean(ok.map((r) => r.end)),
        table: Math.max(0, ...rows.map((r) => r.table)),
        shots: mean(rows.map((r) => r.shots[0] + r.shots[1])),
        won:
          rows.filter((r) => r.winner === 0).length / Math.max(1, rows.length),
      };
    });
    const won = list.filter((a) => a.passed);
    out[who] = {
      runs: list.length,
      passed: won.length / list.length,
      saldo: won.map((a) => a.saldo).sort((a, b) => a - b),
      by,
    };
  }
  return out;
}

// El gate: ✔/✖ por regla; devuelve cuántas fallaron.
export function gate(sum, log = console.log) {
  let failed = 0;
  const check = (name, ok, detail) => {
    log(`${ok ? "✔" : "✖"} ${name} · ${detail}`);
    if (!ok) failed++;
  };
  for (const who of PROFILES) {
    const [lo, hi] = GATE[who],
      v = sum[who].passed;
    check(
      `${who} aprueba el Club entre ${pct(lo)} y ${pct(hi)}`,
      v >= lo && v <= hi,
      pct(v) + " de " + sum[who].runs,
    );
  }
  // Superable: cada prueba la pasa alguien de cada perfil que llegó a ella,
  // y el experto pasa cada una más veces de las que no.
  for (const [i, enc] of ORDER.entries()) {
    const rates = PROFILES.map((w) => sum[w].by[i]);
    check(
      `la prueba ${i + 1} (${enc}) es superable`,
      rates.every((b) => !b.reached || b.passed > 0) &&
        sum.experto.by[i].passed > 0.5,
      PROFILES.map((w, k) => w + " " + pct(rates[k].passed)).join(" · "),
    );
  }
  return failed;
}

export function table(sum) {
  const lines = [
    "| perfil | aprueba el Club | saldo final (mediana · máx) |",
    "|---|---|---|",
  ];
  for (const who of PROFILES) {
    const x = sum[who],
      s = x.saldo;
    lines.push(
      `| ${who} | ${pct(x.passed)} (${Math.round(x.passed * x.runs)}/${x.runs}) | ${s.length ? s[s.length >> 1] + " · " + s.at(-1) : "—"} |`,
    );
  }
  lines.push(
    "",
    "Por prueba (llegan · la pasan · le ganan al examinador · tazos al entrar → al salir si pasa · mesa máx · tiros):",
    "",
    "| prueba | " + PROFILES.join(" | ") + " |",
    "|---|" + PROFILES.map(() => "---|").join(""),
  );
  for (const [i, enc] of ORDER.entries())
    lines.push(
      `| ${i + 1}. ${enc} | ` +
        PROFILES.map((w) => {
          const b = sum[w].by[i];
          return b.reached
            ? `${b.reached} · ${pct(b.passed)} · ${pct(b.won)} · ${b.start.toFixed(1)} → ${b.end.toFixed(1)} · ${b.table} · ${b.shots.toFixed(0)}`
            : "—";
        }).join(" | ") +
        " |",
    );
  return lines.join("\n");
}

if (
  isMainThread &&
  process.argv[1] &&
  import.meta.url.endsWith(
    (process.argv[1] ?? "").replaceAll("\\", "/").split("/").pop(),
  )
) {
  const argv = process.argv.slice(2),
    i = argv.indexOf("--runs"),
    runs = i >= 0 ? Number(argv[i + 1]) : RUNS,
    t0 = Date.now(),
    sum = summary(await sample(runs));
  console.log(
    `# El Club del Último Tazo · ${runs} intentos por perfil\n\n` +
      table(sum) +
      "\n",
  );
  const failed = gate(sum);
  console.error(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  process.exitCode = failed ? 1 : 0;
}
