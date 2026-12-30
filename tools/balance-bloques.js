// Los controles de `npm run balance`, por bloques (ADR 0011); los corre
// balance-partes.js. Cada bloque mide lo suyo con su propio tramo de azar: da
// lo mismo solo, junto a otros o en otro orden, así que el CI los reparte en
// trabajos paralelos. Un control nuevo va en un bloque; un bloque nuevo, en
// una parte de ci-partes.json (test/ci-partes.test.js lo exige).
//
// Un control es { nombre, cifra(d), límite, … }: `cifra` sale de lo medido y
// el límite es `min` (≥), `max` (≤), `sobre` (>) o `bajo` (<). `margen` dice
// qué da el juego hoy (`hoy`) y cuánto se mueve la cifra solo por el azar
// (`error`, una desviación); sin él, el control es exacto: no depende del
// azar o no admite ni un caso. `filo` marca, con su motivo, al que aún no
// guarda 2.33 errores hasta su límite.
//
// Un bloque largo va en `trozos`: cada uno en su hilo, y `mide` recibe el suyo.
import {
  bank,
  banker,
  fairness,
  gates,
  launcherClip,
  onAir,
  players,
  REST,
  skill,
  START,
  tidiness,
} from "./balance.js";
import { PROFILES } from "./campaign.js";
import { TECNICAS } from "./balance-tecnicas.js";
import { duel, GATES, judge } from "./duels.js";
import { against, PULSE, weight } from "./pulse.js";
import { CAMPAIGN, slice } from "./sabados.js";
import { rivals } from "../src/modes/calle/rivals.js";
import { shows } from "../src/modes/canal99/canal.js";

// Partidas o tiros de cada medida.
const MUESTRA = {
    mesa: 200,
    rebe: 800,
    orden: 1000,
    lanzador: 60,
    aire: 240,
    rebote: 200,
    // Mesas en que se separa el temblor de la mano (pulse.js weight).
    temblor: { tables: 160 },
  },
  // Lo que se salta cada muestra en las semillas de pulse.js y sabados.js.
  OTRA = 1000,
  // «hit» cuenta tiros, no partidas: al menos los que hace esa mano en una.
  TIROS = 12,
  // El rebote a ciegas del novato rinde a lo más esto por lo que rinde directo.
  CIEGAS = 1.3,
  // Tiros de rebote que voltean, por lo menos.
  REBOTE = { aprendiz: 0.15, experto: 0.5 },
  // Lo menos que gana quien reta: abajo de eso el rival es un muro.
  PISO = { lola: 0.3, chuy: 0.45 },
  // Lo que gana hoy cada mano contra Rebe, con 4000 partidas.
  REBE = [0.098, 0.283, 0.789];

const pct = (v) => (100 * v).toFixed(0) + "%",
  pct1 = (v) => (100 * v).toFixed(1) + "%",
  share = (d) => d.wins[0] / (d.wins[0] + d.wins[1] + d.wins[2]),
  mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length,
  // Lo que da a la primera el programa más difícil, sin contar a Tito.
  dificil = (d) =>
    Math.min(
      ...Object.entries(d.first)
        .filter(([ep]) => ep !== "tito")
        .map(([, v]) => v),
    ),
  rebote = (who, v) =>
    `${who} rebota ${pct(v.bank)}, voltea ${pct(v.hit)} (${v.pts.toFixed(2)} pts/tiro)`;

// Los controles de duels.js: el límite, lo que da hoy y su muestra son suyos.
const duelo = (id, nombre, detalle = (v) => v.text) => {
  const g = GATES[id],
    n = g.looks[1] * (g.of === "hit" ? TIROS : 1);
  return {
    nombre,
    cifra: (d) => d[id].rate,
    max: g.limit,
    margen: {
      hoy: g.now,
      error: g.error ?? Math.sqrt((g.now * (1 - g.now)) / n),
    },
    detalle: (d) => detalle(d[id]),
  };
};
// El otro lado: lo menos que gana, con la primera muestra.
const piso = (id, nombre) => {
  const g = GATES[id];
  return {
    nombre,
    cifra: (d) => d[id].rate,
    min: PISO[id],
    margen: {
      hoy: g.now,
      error: Math.sqrt((g.now * (1 - g.now)) / g.looks[0]),
    },
    detalle: (d) => d[id].text,
  };
};
// Un bloque de controles de duels.js. juntos: usa todos los núcleos.
const duelos = (...ids) => ({
  duelos: ids,
  juntos: true,
  async mide() {
    const res = await judge(ids.map((id) => GATES[id]));
    return Object.fromEntries(ids.map((id, i) => [id, res[i]]));
  },
});

export const BLOQUES = {
  fisica: {
    // El tramo de siempre: es el primero del arnés.
    azar: START,
    mide: () => ({
      fijos: gates.map(([, fn]) => fn()),
      orden: tidiness(MUESTRA.orden),
      limpio: fairness(),
      hundido: launcherClip(MUESTRA.lanzador),
    }),
    controles: [
      ...gates.map(([nombre], i) => ({
        nombre,
        cifra: (d) => Number(d.fijos[i]),
        min: 1,
      })),
      {
        nombre: "los tazos en el aire casi nunca se atraviesan",
        cifra: (d) => d.orden.clip,
        bajo: 0.05,
        margen: { hoy: 0.042, error: 0.0043 },
        filo: "da 4.2 % y el límite es 5 %: guarda 1.9 errores",
        detalle: (d) => pct1(d.orden.clip) + " de tiros",
      },
      {
        nombre: "los capturados casi nunca caen encimados",
        cifra: (d) => d.orden.stacked,
        bajo: 0.01,
        margen: { hoy: 0.001, error: 0.0004 },
        detalle: (d) => pct1(d.orden.stacked) + " de capturas",
      },
      {
        nombre: "un golpe limpio voltea siempre, también en mesa dispersa",
        cifra: (d) => d.limpio,
        min: 0.98,
        detalle: (d) => pct(d.limpio),
      },
      {
        nombre: "el lanzador rebota, no se mete en la torre",
        cifra: (d) => d.hundido,
        bajo: 0.05,
        margen: { hoy: 0.041, error: 0.0085 },
        filo: "el martillazo y el barrido rozan más al pegar: guarda 1.1 errores",
        detalle: (d) => pct1(d.hundido) + " de tiros",
      },
    ],
  },
  manos: {
    // Los anfitriones de Canal 99 tienen su control en `aire`.
    mide: () =>
      Object.fromEntries(
        Object.keys(players)
          .filter((who) => !who.startsWith("tv:"))
          .map((who) => [who, skill(who)]),
      ),
    controles: [
      {
        nombre: "el experto acierta mucho",
        cifra: (d) => d.experto.rate,
        min: 0.6,
        margen: { hoy: 0.993, error: 0.0092 },
        detalle: (d) => pct(d.experto.rate),
      },
    ],
    notas: (d) =>
      Object.keys(rivals).map(
        (who) =>
          `  ${who}: ${pct(d[who].rate)} por tiro · ${d[who].flips.toFixed(2)} volteos`,
      ),
  },
  // Rivals: each beatable by the player it is meant for, none a wall.
  calle: {
    mide: () => ({
      memo: duel("novato", "memo", MUESTRA.mesa),
      tono: duel("aprendiz", "tono", MUESTRA.mesa),
      pro: duel("experto", "lola"),
    }),
    controles: [
      {
        nombre: "el novato le gana a Memo",
        cifra: (d) => (d.memo.wins[0] - d.memo.wins[1]) / MUESTRA.mesa,
        sobre: 0,
        margen: { hoy: 0.355, error: 0.068 },
        detalle: (d) => pct(share(d.memo)),
      },
      {
        nombre: "el aprendiz pelea con Toño",
        cifra: (d) => share(d.tono),
        min: 0.3,
        margen: { hoy: 0.4, error: 0.034 },
        detalle: (d) => pct(share(d.tono)),
      },
      {
        nombre: "el experto domina a Lola",
        cifra: (d) => share(d.pro),
        min: 0.7,
        margen: { hoy: 0.952, error: 0.041 },
        detalle: (d) => pct(share(d.pro)),
      },
      // The bottom pairing is where matches used to stall for half a minute.
      {
        nombre: "las partidas no se atoran en fallos",
        cifra: (d) => d.memo.dead / MUESTRA.mesa,
        max: 5,
        margen: { hoy: 4.243, error: 0.044 },
        detalle: (d) =>
          (d.memo.dead / MUESTRA.mesa).toFixed(1) +
          " secos seguidos como máximo",
      },
    ],
  },
  // ADR 0009, through the real gesture (pulse.js, its own seeds): one shake
  // that leaves medium force to the hand, and the first shot never repeats.
  pulso: {
    trozos: [
      ["casual", "temblor"],
      ["bueno", "temblor"],
      ["experto", "temblor"],
      ["bueno", "chuy"],
      ["experto", "chuy"],
    ],
    mide: (vuelta, [who, que]) =>
      que === "temblor"
        ? weight(who, MUESTRA.temblor, vuelta * OTRA)
        : against(who, PULSE.games, vuelta * OTRA),
    controles: [
      {
        nombre:
          "a fuerza media manda la mano: el temblor explica menos del 40%",
        cifra: ([casual, bueno, experto]) => Math.max(casual, bueno, experto),
        bajo: PULSE.luck,
        margen: { hoy: 0.296, error: 0.038 },
        detalle: ([casual, bueno, experto]) =>
          `casual ${pct(casual)} · bueno ${pct(bueno)} · experto ${pct(experto)}`,
      },
      {
        nombre: "el experto queda por encima del bueno, por tiro",
        cifra: ([, , , bueno, experto]) => experto.hit - bueno.hit,
        sobre: 0,
        margen: { hoy: 0.122, error: 0.013 },
        detalle: ([, , , bueno, experto]) =>
          pct(bueno.hit) + " < " + pct(experto.hit),
      },
      {
        nombre: "el experto queda por encima del bueno, contra Chuy",
        cifra: ([, , , bueno, experto]) => experto.wins - bueno.wins,
        sobre: 0,
        margen: { hoy: 0.129, error: 0.015 },
        detalle: ([, , , bueno, experto]) =>
          "ganan " + pct(bueno.wins) + " < " + pct(experto.wins),
      },
      {
        nombre: "quien va segundo siempre tira",
        cifra: ([, , , bueno, experto]) => bueno.unthrown + experto.unthrown,
        max: 0,
        detalle: ([, , , bueno, experto]) =>
          bueno.unthrown + experto.unthrown + " partidas sin tirar",
      },
    ],
  },
  // Canal 99: one episode of each, no revancha. Every host was a wall for the
  // aprendiz (Tito won 94%); now each one is a fight.
  // Fase 62: six turns a side, a streak's shots free. Whoever opens must
  // not take the match with the volado.
  aire: {
    trozos: Object.keys(shows),
    mide: (_, ep) => [ep, onAir("aprendiz", "tv:" + ep, MUESTRA.aire)],
    controles: [
      {
        nombre: "Canal 99: el aprendiz le pelea a cada programa",
        cifra: (d) => Math.min(...d.map(([, v]) => v.rate)),
        min: 0.33,
        margen: { hoy: 0.397, error: 0.025 },
        detalle: (d) => d.map(([ep, v]) => ep + " " + pct(v.rate)).join(" · "),
      },
      {
        nombre: "Canal 99: el aprendiz le pelea al programa promedio",
        cifra: (d) => mean(d.map(([, v]) => v.rate)),
        min: 0.45,
        margen: { hoy: 0.669, error: 0.013 },
        detalle: (d) => pct(mean(d.map(([, v]) => v.rate))),
      },
      {
        nombre: "Canal 99: el volado no decide el programa",
        cifra: (d) => mean(d.map(([, v]) => v.opener)),
        max: 0.6,
        margen: { hoy: 0.497, error: 0.009 },
        detalle: (d) =>
          "quien abre gana " +
          pct(mean(d.map(([, v]) => v.opener))) +
          " · se cierra antes del último tiro en " +
          pct(mean(d.map(([, v]) => v.early))),
      },
    ],
  },
  // Fase 65: Rocco's bank shot could not be made (0 flips: the read looked
  // for a tazo under the aim point, on the wall). It must be within a
  // player's reach, pay off with skill and not be the blind default.
  rocco: {
    mide: () => ({
      ...Object.fromEntries(
        Object.keys(banker).map((who) => [who, bank(who, MUESTRA.rebote)]),
      ),
      directo: bank("novato", MUESTRA.rebote, true),
    }),
    controles: [
      ["aprendiz", REBOTE.aprendiz, { hoy: 0.252, error: 0.037 }],
      ["experto", REBOTE.experto, { hoy: 0.901, error: 0.022 }],
    ]
      .map(([who, min, margen]) => ({
        nombre: `Canal 99: el ${who} logra el rebote de Rocco desde la cámara por defecto`,
        cifra: (d) => d[who].hit,
        min,
        margen,
        detalle: (d) => rebote(who, d[who]),
      }))
      .concat({
        nombre: "Canal 99: rebotar a ciegas no le rinde más al novato",
        cifra: (d) => d.novato.pts - CIEGAS * d.directo.pts,
        max: 0.05,
        margen: { hoy: -0.114, error: 0.085 },
        filo: "guarda 1.9 errores: el novato varía mucho de un tiro a otro",
        detalle: (d) =>
          rebote("novato", d.novato) +
          " · directo " +
          d.directo.pts.toFixed(2) +
          " pts/tiro",
      }),
  },
  racha: {
    ...duelos("streak"),
    controles: [
      duelo(
        "streak",
        "Lola no arrasa al novato con rachas",
        (v) => v.text + " con racha ≥3",
      ),
    ],
  },
  recto: {
    ...duelos("blind"),
    controles: [
      duelo(
        "blind",
        "deslizar recto sin mirar pierde con Lola",
        (v) => v.text + " · inclinación en reposo " + REST.toFixed(2),
      ),
    ],
  },
  retas: {
    ...duelos("lola", "chuy", "long", "tap"),
    controles: [
      duelo("tap", "el novato acierta poco", (v) => v.text + " tiros"),
      duelo("long", "las partidas no se alargan (novato–Memo)"),
      // "Pelea": neither side walks it. The top of the range is in GATES.
      duelo("lola", "Lola no es un trámite para el aprendiz"),
      piso("lola", "el aprendiz pelea con Lola"),
      duelo("chuy", "Chuy no es un trámite para el experto"),
      piso("chuy", "el experto pelea con Chuy"),
    ],
  },
  // Fase 66: whole Saturdays on the real physics, each show with its rule,
  // the revancha, the commercials and the prize (sabados.js; the full report
  // is `npm run campaign`).
  sabados: {
    juntos: true,
    mide: (vuelta) => slice({ from: vuelta * OTRA }),
    controles: [
      ...[
        { nombre: "no se atora", min: CAMPAIGN[0] },
        { nombre: "no la tiene regalada", max: CAMPAIGN[1] },
      ].map(({ nombre, ...limite }) => ({
        nombre: `Canal 99: el aprendiz ${nombre} en las programaciones`,
        cifra: (d) => d.aprendiz,
        ...limite,
        margen: { hoy: 0.48, error: 0.024 },
        detalle: (d) =>
          PROFILES.map((who) => who + " " + pct(d[who])).join(" · ") +
          " · meta " +
          CAMPAIGN.map(pct).join("–"),
      })),
      // Fase 69: Tito is the final boss. The aprendiz beat him ~69% at the
      // first try, as much as any other show; now about half, and less than
      // any other.
      {
        nombre: "Canal 99: Tito es el jefe final",
        cifra: (d) => d.first.tito,
        max: 0.6,
        margen: { hoy: 0.459, error: 0.031 },
        detalle: (d) => "el aprendiz le gana a la primera " + pct(d.first.tito),
      },
      {
        nombre: "Canal 99: nadie es más difícil que Tito",
        cifra: (d) => dificil(d) - d.first.tito,
        sobre: 0,
        margen: { hoy: 0.171, error: 0.08 },
        filo: "Tito va 17 puntos abajo del siguiente: guarda 2.1 errores",
        detalle: (d) =>
          pct(d.first.tito) +
          " · el más difícil de los demás " +
          pct(dificil(d)),
      },
      {
        nombre: "Canal 99: más puntería, más programaciones (aprendiz)",
        cifra: (d) => d.aprendiz - d.novato,
        sobre: 0,
        margen: { hoy: 0.433, error: 0.032 },
        detalle: (d) => pct(d.novato) + " < " + pct(d.aprendiz),
      },
      {
        nombre: "Canal 99: más puntería, más programaciones (experto)",
        cifra: (d) => d.experto - d.aprendiz,
        sobre: 0,
        margen: { hoy: 0.49, error: 0.024 },
        detalle: (d) => pct(d.aprendiz) + " < " + pct(d.experto),
      },
      {
        nombre: "Canal 99: el premio sale de lo que jugaste",
        cifra: (d) => d.outside,
        max: 0,
        detalle: (d) =>
          d.prizes + " premios, " + d.outside + " fuera de la programación",
      },
      {
        nombre: "Canal 99: los ocho diseños se alcanzan",
        cifra: (d) => d.eight.reached,
        min: 1,
        detalle: (d) => pct(d.eight.reached) + " de las cuentas",
      },
      {
        nombre: "Canal 99: los ocho diseños no tardan de más",
        cifra: (d) => d.eight.mean,
        max: 30,
        margen: { hoy: 17.771, error: 0.97 },
        detalle: (d) =>
          d.eight.mean.toFixed(1) + " programaciones (aprendiz, media)",
      },
      // The camera refits before every shot (fase 66 asked whether that
      // breaks the muscle memory). Measured: the lip you aim at moves between
      // two shots of yours as much as with a camera that never moves, counted
      // in tazos on screen; holding the frame moves it more. Refitting must
      // stay that way.
      {
        nombre:
          "Canal 99: reencuadrar entre tiros no mueve el blanco más que una cámara fija",
        cifra: (d) => d.cam.fit.tazos / d.cam.fixed.tazos,
        max: 1.15,
        margen: { hoy: 0.993, error: 0.022 },
        detalle: (d) =>
          "el borde se mueve " +
          d.cam.fit.tazos.toFixed(2) +
          " radios de tazo entre tus tiros (cámara fija " +
          d.cam.fixed.tazos.toFixed(2) +
          ", sostener el encuadre " +
          d.cam.held.tazos.toFixed(2) +
          ") · se reencuadra en " +
          pct(d.cam.fit.moved) +
          " de los tiros",
      },
    ],
  },
  // Rebe, between Toño and Chuy: a fight for the aprendiz, no wall for the
  // experto, and the novato still takes one now and then. The last block: the
  // others keep their stretch of the stream.
  rebe: {
    trozos: ["novato", "aprendiz", "experto"],
    mide: (_, who) => share(duel(who, "rebe", MUESTRA.rebe)),
    controles: [
      { nombre: "el novato alguna le gana a Rebe", i: 0, min: 0.05 },
      { nombre: "el aprendiz pelea con Rebe", i: 1, min: 0.24 },
      { nombre: "Rebe no es un trámite para el aprendiz", i: 1, max: 0.33 },
      { nombre: "el experto le puede a Rebe", i: 2, min: 0.75 },
      { nombre: "Rebe no es un trámite para el experto", i: 2, max: 0.83 },
    ].map(({ i, ...control }) => ({
      ...control,
      cifra: (d) => d[i],
      margen: {
        hoy: REBE[i],
        error: Math.sqrt((REBE[i] * (1 - REBE[i])) / MUESTRA.rebe),
      },
      detalle: (d) => pct(d[i]),
    })),
  },
  // Los tres tiros: al final, por la misma razón.
  ...TECNICAS,
};
