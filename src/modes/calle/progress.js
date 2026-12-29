// Lo que una partida de calle cuenta para el progreso (ADR 0005, §3.9, M6):
// los eventos que avisa al bus y cómo los anotan los logros.
import { finish4 } from "../../collection.js";

// La partida terminó. `outcome`: el saldo de una de a devis, "quit" al
// abandonar, o nada (de a mentís se decide por volteos). Ganar cuenta como
// ronda ganada; la reta local (`duo`) no llega aquí (src/mastery.js, settle).
/** @import { ProgressEvent } from "../../contratos.d.ts" */
/** @returns {ProgressEvent[]} */
export function ended(m, outcome) {
  const score = m.won.map((w) => w.length),
    quit = outcome === "quit";
  return [
    {
      type: "match:end",
      mode: "calle",
      won: !quit && (m.real ? outcome > 0 : score[0] > score[1]),
      quit,
      real: !!m.real,
      score,
      skill: m.skill ?? null,
    },
  ];
}

// Los logros de esta sección (src/mastery.js, `quests`), su nombre y sus
// récords en la pantalla de Logros (`label`, `records`: [contador, texto]),
// y cómo anota la partida: récords de tiro y maestrías del lanzador,
// victorias y racha.
export const logros = {
  label: "Calle",
  records: [
    ["wins", "Victorias"],
    ["run", "Mejor racha"],
    ["best", "De un tiro"],
  ],
  quests: ["first", "triple", "five", "clean", "real", "run"],
  match(a, e, s) {
    const add = (key, n = 1) => (a[key] = (a[key] ?? 0) + n);
    const max = (key, n) => (a[key] = Math.max(a[key] ?? 0, n));
    const [mine, theirs] = e.score,
      i = finish4(s.bag.find((d) => d.uid === s.launcher)),
      q = e.skill;
    e.record = (q?.best ?? 0) > (a.best ?? 0) && !e.quit;
    if (!e.quit) {
      max("best", q?.best ?? 0);
      max("best" + i, q?.best ?? 0);
      max("chain" + i, q?.chain ?? 0);
      add("multi" + i, q?.multi ?? 0);
      add("total" + i, mine);
    }
    if (e.won) {
      add("wins");
      add("wins" + i);
      max("run", add("row"));
      if (!theirs) add("clean");
      if (e.real) add("real");
    } else a.row = 0;
  },
};
