// `npm run balance:quick`: the balance harness on a small, seeded sample,
// for your own machine (about a minute): the CI runs the full one, in PRs too
// (ADR 0011). It reuses balance.js and campaign.js as they
// are, with the same seeds, only with fewer games; `npm run balance` stays
// the full run.
//
// Every number it prints is deterministic: two runs over the same code give
// the same output, byte for byte (the time goes to stderr). So it also
// serves as a «did this refactor change behaviour?» check: diff the output
// before and after.
//
// What fails the run: the six physics invariants (they are exact, not
// statistics) and a few checks that hold with a wide margin (✔/✖ below). The tuned thresholds of
// `npm run balance` need its full sample; on this one they would flicker,
// so the statistics are printed, not judged against them.
import {
  gates,
  tidiness,
  fairness,
  skill,
  launcherClip,
  onAir,
  bank,
} from "./balance.js";
import { PROFILES } from "./campaign.js";
import { slice } from "./sabados.js";
import { duel } from "./duels.js";
import { weight, against, opener } from "./pulse.js";
import { shows } from "../src/modes/canal99/canal.js";

const t0 = Date.now();
// Games to watch the launcher bounce: with 6, one shot moved it 3 points.
const CLIP = 12;
// The pulse on a small sample: its limit is the full run's plus the noise.
const PULSE = {
  games: 16,
  sample: { tables: 8, strokes: 6, shakes: 4 },
  luck: 0.5,
};
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "✔" : "✖"} ${name}${detail ? " · " + detail : ""}`);
  if (!ok) failed++;
};
const info = (name, detail) => console.log(`· ${name} · ${detail}`);
const pct = (v) => (100 * v).toFixed(1) + "%";
const share = (d) => d.wins[0] / (d.wins[0] + d.wins[1] + d.wins[2]);

// balance.js shares one seeded random stream across calls: the fixed order
// below is what makes the output repeatable.
for (const [name, fn] of gates) check(name, fn());

const tidy = tidiness(6);
info("tazos en el aire que se atraviesan", pct(tidy.clip) + " de tiros");
info("capturados encimados", pct(tidy.stacked) + " de capturas");
const fair = fairness(6);
check("un golpe limpio voltea siempre", fair >= 0.98, pct(fair));

const s = {
  novato: skill("novato", 8),
  experto: skill("experto", 8),
};
check(
  "el experto acierta más que el novato",
  s.experto.rate > s.novato.rate,
  `novato ${pct(s.novato.rate)} · experto ${pct(s.experto.rate)}`,
);

const memo = duel("novato", "memo", 10),
  lola = duel("aprendiz", "lola", 10),
  champ = duel("experto", "chuy", 10);
info(
  "duelos (gana el primero)",
  `novato–Memo ${pct(share(memo))} · aprendiz–Lola ${pct(share(lola))} · experto–Chuy ${pct(share(champ))}`,
);
info(
  "partidas atoradas (novato–Memo)",
  (memo.dead / 10).toFixed(1) +
    " secos seguidos como máximo · " +
    (memo.shots / 10).toFixed(1) +
    " tiros por partida",
);

const sink = launcherClip(CLIP);
check(
  "el lanzador rebota, no se mete en la torre",
  sink < 0.05,
  pct(sink) + " de tiros",
);

const tv = Object.keys(shows).map((ep) => [
  ep,
  onAir("aprendiz", "tv:" + ep, 6),
]);
info(
  "Canal 99, aprendiz contra cada programa",
  tv.map(([ep, v]) => ep + " " + pct(v.rate)).join(" · "),
);

const banks = {
  aprendiz: bank("aprendiz", 16),
  experto: bank("experto", 16),
};
info(
  "rebote de Rocco",
  Object.entries(banks)
    .map(
      ([who, v]) =>
        `${who} rebota ${pct(v.bank)}, voltea ${pct(v.hit)} (${v.pts.toFixed(2)} pts/tiro)`,
    )
    .join(" · "),
);

// ADR 0009, through the real gesture (pulse.js, its own seeds). The share of
// the shake is held to its full-run limit plus the noise of this sample.
const luck = weight("bueno", PULSE.sample),
  good = against("bueno", PULSE.games),
  best = against("experto", PULSE.games);
check(
  "a fuerza media manda la mano, no el temblor",
  luck < PULSE.luck,
  pct(luck),
);
check(
  "el experto acierta más que el bueno, con el gesto real",
  best.hit > good.hit,
  `bueno ${pct(good.hit)} · experto ${pct(best.hit)}`,
);
check(
  "quien va segundo siempre tira",
  good.unthrown + best.unthrown === 0,
  good.unthrown + best.unthrown + " partidas sin tirar",
);
info("entre dos buenos gana quien abre", pct(opener("bueno", PULSE.games)));

// Campaign slice: worker threads, each job with its own seed, so it does not
// depend on the stream above.
const sat = await slice({ accounts: 4, others: 2, each: 2, frames: 6 });
info(
  "Canal 99, programaciones completas",
  PROFILES.map((w) => w + " " + pct(sat[w])).join(" · "),
);
check(
  "Canal 99: más puntería, más programaciones",
  sat.novato < sat.aprendiz && sat.aprendiz < sat.experto,
);
check(
  "Canal 99: el premio sale de lo que jugaste",
  sat.outside === 0,
  sat.prizes + " premios, " + sat.outside + " fuera de la programación",
);
info(
  "Canal 99: primera vez contra Tito",
  pct(sat.first.tito ?? 0) +
    " · los 8 en " +
    sat.eight.mean.toFixed(1) +
    " programaciones (media)",
);
info(
  "cámara entre tiros",
  `reencuadrar ${sat.cam.fit.tazos.toFixed(2)} · fija ${sat.cam.fixed.tazos.toFixed(2)} · sostener ${sat.cam.held.tazos.toFixed(2)} radios de tazo`,
);

console.error(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exitCode = failed ? 1 : 0;
