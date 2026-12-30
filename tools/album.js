// Cuánto tarda en llenarse el álbum con De a devis: cuentas nuevas que abren
// su sobre del día y juegan de 4 a 8 partidas, con los cupos y los acabados de
// verdad (src/modes/calle/apuesta.js y collection.js). Correrlo al tocar un
// cupo, un acabado o la puntería de un rival; no es parte del CI.
//
//   node tools/album.js [--cuentas 200] [--sin rebe]
//
// 1. Cada pareja de perfil y rival juega PARTIDAS con la física real y anota
//    de quién quedó cada chapa.
// 2. Cada cuenta sortea de ahí sus partidas. Juega contra quien más nuevas le
//    promete (las que hoy trae por lo que suele ganarle) y, sin nuevas, contra
//    el primero de la escalera. Apuesta primero lo repetido; completa con
//    protegidas antes que con una única. No cuenta los sobres de logros.
//
// La cuenta va contra los personajes que salen en sobres y bolsas; Canal 99,
// el Club y los Malditos, aparte. Con la misma semilla, la misma tabla.
import { parseArgs } from "node:util";
import {
  isMainThread,
  parentPort,
  Worker,
  workerData,
} from "node:worker_threads";
import {
  DAY,
  eligible,
  finish,
  FINISH,
  finish4,
  label,
  owned,
  pack,
  risk,
  sodas,
} from "../src/collection.js";
import { dungeon } from "../src/dungeon.js";
import { open } from "../src/match/engine.js";
import { createMatch } from "../src/match/encounter.js";
import { ready } from "../src/match/physics.js";
import { regroup, stranded } from "../src/match/rules.js";
import * as apuesta from "../src/modes/calle/apuesta.js";
import { encounters } from "../src/modes/calle/encounters.js";
import { LADDER } from "../src/modes/calle/rivals.js";
import { repes } from "../src/modes/calle/repes.js";
import { seeded } from "../src/rng.js";
import { loadSave } from "../src/save.js";
import { openWelcome } from "../src/welcome.js";
import { players } from "./balance.js";

await ready;

const { values } = parseArgs({
  options: {
    cuentas: { type: "string", default: "200" },
    sin: { type: "string", default: "" },
  },
});
const CUENTAS = Number(values.cuentas),
  RIVALES = LADDER.filter((who) => who !== values.sin),
  PARTIDAS = 150,
  PERFILES = ["novato", "aprendiz", "experto"],
  POR_DIA = [4, 8],
  CORTES = [3, 7, 14, 30],
  HORAS = 24,
  HORA = DAY / HORAS,
  SEMILLA = 41;

// Una partida de la calle → de quién quedó cada una de las seis, por lugar.
function partida(quien, who, k) {
  const encounter = encounters[who],
    rand = seeded(SEMILLA * PARTIDAS + k),
    m = createMatch(encounter, {
      table: Array.from({ length: 2 * apuesta.STAKE }, (_, i) => ({
        ...{ id: 0, k: 0 },
        lugar: i,
      })),
      first: k % 2,
    }),
    e = open(m, { encounter });
  for (;;) {
    e.ready();
    let tiro;
    if (m.turn) tiro = e.throw(e.cpu({ rand }), rand);
    else {
      // Estas manos ya traen su temblor (balance.js).
      const [x, z, p, angle, tilt] = players[quien](e.world);
      tiro = e.throw({ x, z, p, angle, tilt, kind: 0 }, null);
    }
    if (e.run(tiro).next === "end" || stranded(m)) break;
    if (!regroup(m)) continue;
    m.dry = 0;
    m.positions = null;
    e.rebuild();
  }
  e.close();
  return m.won.map((l) => l.map((d) => d.lugar));
}

// Lo que apuesta: repetidas que él acepta, protegidas para completar y una
// única solo si no hay otra cosa en riesgo.
function apuestas(s, who) {
  const vale = (d) => apuesta.accepts(who, d),
    sobran = repes(s.bag, s.launcher)
      .flatMap((g) => g.free)
      .filter(vale),
    unicas = s.bag.filter(
      (d) => risk(s, d) && vale(d) && label(s.bag, d) === "unico",
    ),
    riesgo = sobran.length ? sobran : unicas.slice(0, 1),
    protegidas = s.bag.filter((d) => d.safe && d.uid !== s.launcher);
  if (!riesgo.length) return null;
  const mias = [...riesgo, ...protegidas].slice(0, apuesta.STAKE);
  return mias.length === apuesta.STAKE ? mias : null;
}

function cuenta(quien, porDia, n, mesas) {
  const rand = seeded(SEMILLA + n);
  // El sobre del día sortea con Math.random.
  Math.random = rand;
  const vacio = { getItem: () => null },
    s = loadSave(() => vacio, { rand }).state,
    fotos = [];
  while (openWelcome(s, 1, rand).length);
  for (let dia = 0; dia < CORTES.at(-1); dia++) {
    const hoy = (dia + 1) * DAY;
    pack(s, hoy);
    for (let j = 0; j < porDia; j++) {
      const now = hoy + (j + 1) * HORA;
      apuesta.handOver(s);
      let mejor = null;
      for (const who of RIVALES) {
        apuesta.stock(s, who, rand, now);
        const mias = apuestas(s, who);
        if (!mias) continue;
        const suyas = apuesta.offer(s, mias, who, { now }),
          tengo = owned(s.bag),
          nuevas = suyas.filter((d) => !d.play && !tengo.has(d.id)).length,
          promesa = nuevas * mesas[who].media;
        if (!mejor || promesa > mejor.promesa)
          mejor = { who, mias, suyas, promesa };
      }
      if (!mejor) continue;
      const { who, mias, suyas } = mejor,
        mesa = mias.flatMap((d, i) => [d, suyas[i]]),
        { todas } = mesas[who];
      s.active = {
        ...{ real: true, rival: who, table: [] },
        won: todas[Math.floor(rand() * todas.length)].map((l) =>
          l.map((i) => mesa[i]),
        ),
      };
      finish(s, false, now);
    }
    if (CORTES.includes(dia + 1)) fotos.push(foto(s));
  }
  return fotos;
}

// Lo que hay en el álbum: personajes, Malditos y casillas de cada acabado.
function foto(s) {
  const casillas = (f) =>
    new Set(s.bag.filter((d) => finish4(d) === f).map((d) => d.id)).size;
  return {
    personajes: [...owned(s.bag)].filter((id) => eligible.includes(id)).length,
    ...Object.fromEntries(
      Object.entries(FINISH).map(([k, f]) => [k, casillas(f)]),
    ),
  };
}

const media = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length,
  total = {
    holo: eligible.length,
    jumbo: eligible.length,
    metal: eligible.length,
    aqua: sodas.length,
    cursed: dungeon.length,
  },
  pct = (v) => Math.round(100 * v) + "%";

// Lo que sale de un perfil, en un hilo suyo.
function informe(quien) {
  const lineas = [];
  const mesas = {};
  for (const who of RIVALES) {
    const todas = Array.from({ length: PARTIDAS }, (_, k) =>
      partida(quien, who, k),
    );
    mesas[who] = {
      todas,
      // Qué parte de lo que él pone te sueles llevar.
      media:
        media(todas.map(([mias]) => mias.filter((i) => i % 2).length)) /
        apuesta.STAKE,
    };
  }
  lineas.push(
    `\n${quien}: se lleva ` +
      RIVALES.map((w) => `${pct(mesas[w].media)} a ${w}`).join(" · "),
  );
  for (const porDia of POR_DIA) {
    const fotos = Array.from({ length: CUENTAS }, (_, n) =>
        cuenta(quien, porDia, n, mesas),
      ),
      de = (i, k) => media(fotos.map((f) => f[i][k]));
    lineas.push(
      `  ${porDia} al día · personajes de ${eligible.length} a ${CORTES.join(", ")} días: ` +
        CORTES.map((_, i) => Math.round(de(i, "personajes"))).join(" · "),
    );
    for (const [i, dias] of CORTES.entries())
      lineas.push(
        `    día ${dias}: ` +
          Object.entries(total)
            .map(([k, n]) => `${k} ${pct(de(i, k) / n)}`)
            .join(" · "),
      );
  }
  return lineas.join("\n");
}
if (isMainThread) {
  const textos = await Promise.all(
    PERFILES.map(
      (perfil) =>
        new Promise((ok, ko) =>
          new Worker(new URL(import.meta.url), {
            workerData: { perfil },
            argv: process.argv.slice(2),
          })
            .once("message", ok)
            .once("error", ko),
        ),
    ),
  );
  console.log(textos.join("\n"));
} else if (workerData?.perfil)
  parentPort.postMessage(informe(workerData.perfil));
